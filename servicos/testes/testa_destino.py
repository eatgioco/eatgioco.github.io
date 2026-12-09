"""
Testes do destino.py (sem rede: o HTTP é imitado em memória).

  python servicos/testes/testa_destino.py

Só precisa do `requests` (o mesmo das pontes). Nunca toca no Firebase nem no
Supabase. Os ids de referência foram calculados com o idDe() do
supabase/ferramentas/copia-firebase.mjs (node), não com o código testado.
"""

import json
import logging
import os
import sys
import tempfile
import unittest
from urllib.parse import parse_qs, urlparse

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "comum"))
import destino  # noqa: E402

LOG = logging.getLogger("teste")
LOG.addHandler(logging.NullHandler())

# idDe(...) do copia-firebase.mjs, calculado em node.
IDS_JS = [
    (["empresas", "gioco"], "a89e1739-d98d-55d6-83e1-2703f6d59299"),
    (["lojas", "sb154"], "02f7feec-b35c-5d9d-abbe-fcb4daba6465"),
    (["lojas/sb154", "ac", "estado"], "c5698159-68b0-583a-ad0b-5a9e9ad11add"),
    (["lojas/sb154", "sonos", "favoritos"], "ccaefbbf-824e-595a-9d97-f56ac3c808ec"),
    (["lojas/sb154", "sonos", "diario", "2026-10-01"], "8587ee14-98b2-5687-b476-2b5fbedbb66b"),
    (["lojas/sb154", "sonos", "config"], "592486f3-1266-5db8-b68e-4fd2172a7bd2"),
    (["ação", "ç€ü"], "70210f4f-b359-5a39-802b-8b536911460e"),
    ([], "feee4a3d-6daa-5d2c-b119-6632bd46aaaa"),
]


class Resp:
    def __init__(self, status, corpo=None):
        self.status_code = status
        self.content = b"" if corpo is None else json.dumps(corpo).encode()
        self.text = self.content.decode()

    def json(self):
        return json.loads(self.content)

    def raise_for_status(self):
        if self.status_code >= 400:
            import requests
            raise requests.HTTPError(str(self.status_code), response=self)


# ------------------------------------------------------------------ PostgREST imitado

class PostgrestFalso:
    """Só o que o destino usa: GET com eq./is.null, POST upsert, PATCH por id."""

    def __init__(self):
        self.tabelas = {"dispositivos_estado": {}, "dispositivos_comandos": {}, "estado_programas": {}}
        self.pedidos = []
        self.headers = {}

    def request(self, metodo, url, params=None, headers=None, timeout=None, data=None):
        tabela = url.rsplit("/", 1)[-1]
        corpo = json.loads(data) if data else None
        self.pedidos.append((metodo, tabela, dict(params or {}), corpo, dict(headers or {})))
        t = self.tabelas[tabela]
        filtros = {k: v for k, v in (params or {}).items() if k not in ("select", "order", "on_conflict")}

        def casa(linha):
            for k, v in filtros.items():
                if v == "is.null":
                    if linha.get(k) is not None:
                        return False
                elif v.startswith("eq."):
                    if str(linha.get(k)) != v[3:]:
                        return False
            return True

        if metodo == "GET":
            linhas = [l for l in t.values() if casa(l)]
            linhas.sort(key=lambda l: str(l.get("pedido_em") or ""))
            cols = (params or {}).get("select")
            if cols:
                linhas = [{c: l.get(c) for c in cols.split(",")} for l in linhas]
            return Resp(200, linhas)
        if metodo == "POST":
            assert "resolution=merge-duplicates" in headers["Prefer"]
            chave = params["on_conflict"].split(",")
            for linha in corpo:
                k = tuple(linha[c] for c in chave)
                t.setdefault(k, {}).update(linha)
            return Resp(201)
        if metodo == "PATCH":
            for l in t.values():
                if casa(l):
                    l.update(corpo)
            return Resp(204)
        raise AssertionError(metodo)


def supabase_falso():
    s = destino.Supabase("sonos", "sb154", LOG, "https://x.supabase.co", "chave-falsa", "ponte_sonos")
    s.sessao = PostgrestFalso()
    return s


def linha_estado(s, rid):
    return s.sessao.tabelas["dispositivos_estado"][(rid,)]


class TestaIdDe(unittest.TestCase):
    def test_paridade_com_js(self):
        for partes, esperado in IDS_JS:
            self.assertEqual(destino.id_de(*partes), esperado, partes)


class TestaSupabase(unittest.TestCase):
    def test_estado_merge_sem_perder_chaves(self):
        s = supabase_falso()
        rid = destino.id_de("lojas/sb154", "sonos", "estado")
        s.sessao.tabelas["dispositivos_estado"][(rid,)] = {
            "id": rid, "dados": {"valor": {"volume": 20, "tocaDesde": "x", "erro": "antigo"}}}
        s.atualizar("estado", {"volume": 30, "erro": None, "faixa": {"titulo": "T", "album": None}})
        l = linha_estado(s, rid)
        self.assertEqual(l["dados"], {"valor": {"volume": 30, "tocaDesde": "x", "faixa": {"titulo": "T"}}})
        self.assertEqual(l["chave_origem"], "lojas/sb154/sonos/estado")
        self.assertEqual(l["parte"], "estado")
        self.assertEqual(l["empresa_id"], "a89e1739-d98d-55d6-83e1-2703f6d59299")
        self.assertEqual(l["loja_id"], "02f7feec-b35c-5d9d-abbe-fcb4daba6465")
        self.assertEqual(len(s.sessao.tabelas["dispositivos_estado"]), 1)
        self.assertEqual(s.ler("estado")["volume"], 30)

    def test_put_e_null(self):
        s = supabase_falso()
        s.escrever("fila", [{"titulo": "a", "posicao": 1}])
        rid = destino.id_de("lojas/sb154", "sonos", "fila")
        self.assertEqual(linha_estado(s, rid)["dados"], {"valor": [{"titulo": "a", "posicao": 1}]})
        s.escrever("fila", None)
        self.assertIsNone(s.ler("fila"))
        self.assertEqual(len(s.sessao.tabelas["dispositivos_estado"]), 1)

    def test_config_aninhado(self):
        s = supabase_falso()
        rid = destino.id_de("lojas/sb154", "sonos", "config")
        s.sessao.tabelas["dispositivos_estado"][(rid,)] = {"id": rid, "dados": {"valor": {"outra": 1}}}
        self.assertIsNone(s.ler("config/predefinicoes"))
        s.escrever("config/predefinicoes", {"abertura": 25})
        self.assertEqual(linha_estado(s, rid)["dados"], {"valor": {"outra": 1, "predefinicoes": {"abertura": 25}}})
        self.assertEqual(linha_estado(s, rid)["parte"], "config")
        self.assertEqual(s.ler("config/predefinicoes"), {"abertura": 25})

    def test_diario_sem_embrulho(self):
        s = supabase_falso()
        s.atualizar("diario/2026-10-01", {"minutosATocar": 5.0, "volumeMedio": None})
        s.atualizar("diario/2026-10-01", {"nrPausas": 2})
        rid = destino.id_de("lojas/sb154", "sonos", "diario", "2026-10-01")
        self.assertEqual(rid, "8587ee14-98b2-5687-b476-2b5fbedbb66b")
        l = linha_estado(s, rid)
        self.assertEqual(l["dados"], {"minutosATocar": 5.0, "nrPausas": 2})
        self.assertEqual(l["parte"], "diario/2026-10-01")
        self.assertEqual(l["chave_origem"], "lojas/sb154/sonos/diario/2026-10-01")

    def test_comandos(self):
        s = supabase_falso()
        t = s.sessao.tabelas["dispositivos_comandos"]
        base = {"dispositivo": "sonos", "loja_id": s.loja_id, "anulado_em": None}
        t[("a",)] = dict(base, id="a", tipo="volume", valor=30, pedido_em="2026-12-09T10:00:02+00:00", estado="pendente")
        t[("b",)] = dict(base, id="b", tipo="play", valor=None, pedido_em="2026-12-09T10:00:01+00:00", estado="pendente")
        t[("c",)] = dict(base, id="c", tipo="pause", pedido_em="2026-12-09T10:00:00+00:00", estado="executado")
        t[("d",)] = dict(base, id="d", tipo="pause", pedido_em="2026-12-09T10:00:00+00:00", estado="pendente",
                         anulado_em="2026-12-09T11:00:00+00:00")
        t[("e",)] = dict(base, id="e", dispositivo="ac", tipo="ligar", pedido_em="2026-12-09T10:00:00+00:00",
                         estado="pendente")
        p = s.comandos_pendentes()
        self.assertEqual([i for i, _ in p], ["b", "a"])
        self.assertEqual(p[1][1], {"tipo": "volume", "valor": 30, "pedidoEm": "2026-12-09T10:00:02+00:00"})
        s.marcar_comando("a", "falhou", "expirado")
        s.marcar_comando("b", "executado")
        self.assertEqual((t[("a",)]["estado"], t[("a",)]["erro"]), ("falhou", "expirado"))
        self.assertEqual(t[("b",)]["estado"], "executado")
        self.assertNotIn("erro", t[("b",)])
        self.assertTrue(t[("b",)]["executado_em"])
        self.assertEqual(s.comandos_tratados, 2)
        patches = [x for x in s.sessao.pedidos if x[0] == "PATCH"]
        self.assertEqual(len(patches), 2)   # uma escrita por comando

    def test_reportar_ritmo(self):
        s = supabase_falso()
        s.reportar(True, "ok")
        s.reportar(True, "ok")            # dentro dos 5 min: não escreve
        n = len(s.sessao.pedidos)
        s.reportar(False, "sem ligação")  # mudou: escreve já
        self.assertEqual(n, 1)
        self.assertEqual(len(s.sessao.pedidos), 2)
        linha = s.sessao.tabelas["estado_programas"][(s.empresa_id, "ponte_sonos")]
        self.assertEqual(linha["resultado"], "aviso")
        self.assertIn("ultimo_ok", linha)   # ficou da escrita ok (merge)
        s.ultimo_reporte -= destino.HEARTBEAT_PROGRAMA + 1
        s.reportar(False, "sem ligação")
        self.assertEqual(len(s.sessao.pedidos), 3)


# ------------------------------------------------------------------ Firebase (URLs iguais às de antes)

class SessaoFb:
    def __init__(self, respostas=None):
        self.chamadas = []
        self.respostas = list(respostas or [])

    def _r(self, metodo, url, data=None):
        self.chamadas.append((metodo, url, None if data is None else json.loads(data)))
        return self.respostas.pop(0) if self.respostas else Resp(200, {})

    def get(self, url, timeout=None):
        return self._r("GET", url)

    def put(self, url, data=None, headers=None, timeout=None):
        return self._r("PUT", url, data)

    def patch(self, url, data=None, headers=None, timeout=None):
        return self._r("PATCH", url, data)


class TestaFirebase(unittest.TestCase):
    def setUp(self):
        os.environ.pop("FIREBASE_AUTH", None)
        os.environ.pop("FIREBASE_URL", None)
        self.fb = destino.Firebase("ac", "sb154", LOG)
        self.base = "https://gioco-fornecedores-default-rtdb.europe-west1.firebasedatabase.app/lojas/sb154/ac"

    def test_escritas(self):
        self.fb.sessao = SessaoFb()
        self.fb.atualizar("estado", {"ligado": True, "erro": None})
        self.fb.escrever("config/predefinicoes", {"a": 1})
        self.fb.marcar_comando("-K1", "falhou", "expirado")
        c = self.fb.sessao.chamadas
        self.assertEqual(c[0], ("PATCH", f"{self.base}/estado.json?print=silent", {"ligado": True, "erro": None}))
        self.assertEqual(c[1], ("PUT", f"{self.base}/config/predefinicoes.json?print=silent", {"a": 1}))
        self.assertEqual([x[1] for x in c[2:]], [f"{self.base}/comandos/-K1/executadoEm.json?print=silent",
                                                 f"{self.base}/comandos/-K1/erro.json?print=silent",
                                                 f"{self.base}/comandos/-K1/estado.json?print=silent"])

    def test_pendentes_e_plano_b(self):
        self.fb.sessao = SessaoFb([Resp(200, {"x": {"pedidoEm": "2", "estado": "pendente"},
                                              "y": {"pedidoEm": "1", "estado": "pendente"}})])
        self.assertEqual([k for k, _ in self.fb.comandos_pendentes()], ["y", "x"])
        self.assertEqual(self.fb.sessao.chamadas[0][1],
                         f'{self.base}/comandos.json?orderBy="estado"&equalTo="pendente"')
        self.fb.sessao = SessaoFb([Resp(400, {"error": "Index not defined"}),
                                   Resp(200, {"x": {"estado": "executado"}, "y": {"estado": "pendente"}})])
        self.assertEqual([k for k, _ in self.fb.comandos_pendentes()], ["y"])
        self.assertEqual(self.fb.sessao.chamadas[1][1],
                         f'{self.base}/comandos.json?orderBy="$key"&limitToLast=50')
        self.assertFalse(self.fb.indice_ok)

    def test_auth(self):
        os.environ["FIREBASE_AUTH"] = "tok"
        try:
            fb = destino.Firebase("sonos", "sb154", LOG)
            fb.sessao = SessaoFb()
            fb.ler("estado")
            q = parse_qs(urlparse(fb.sessao.chamadas[0][1]).query)
            self.assertEqual(q["auth"], ["tok"])
        finally:
            os.environ.pop("FIREBASE_AUTH", None)


class TestaInterruptor(unittest.TestCase):
    def setUp(self):
        for k in ("GIOCO_DESTINO", "GIOCO_SUPABASE_ENV", "SUPABASE_URL", "SUPABASE_SECRET_KEY"):
            os.environ.pop(k, None)

    def test_omissao_firebase(self):
        self.assertIsInstance(destino.abrir("ac", "sb154", LOG, "/nao/existe"), destino.Firebase)

    def test_ficheiro(self):
        with tempfile.NamedTemporaryFile("w", suffix=".env", delete=False, encoding="utf-8") as f:
            f.write("# comentário\nGIOCO_DESTINO=supabase\nSUPABASE_URL=https://x.supabase.co/\n"
                    "SUPABASE_SECRET_KEY='abc'\n")
        try:
            d = destino.abrir("ac", "sb154", LOG, f.name)
            self.assertIsInstance(d, destino.Supabase)
            self.assertEqual(d.rest, "https://x.supabase.co/rest/v1")
            self.assertEqual(d.sessao.headers["apikey"], "abc")
            self.assertEqual(d.programa, "ponte_ac")
            os.environ["GIOCO_DESTINO"] = "firebase"     # a variável manda sobre o ficheiro
            self.assertIsInstance(destino.abrir("ac", "sb154", LOG, f.name), destino.Firebase)
        finally:
            os.unlink(f.name)

    def test_supabase_sem_chave_e_invalido(self):
        os.environ["GIOCO_DESTINO"] = "supabase"
        with self.assertRaises(SystemExit):
            destino.abrir("ac", "sb154", LOG, "/nao/existe")
        os.environ["GIOCO_DESTINO"] = "outro"
        with self.assertRaises(SystemExit):
            destino.abrir("ac", "sb154", LOG, "/nao/existe")
        os.environ.pop("GIOCO_DESTINO")


if __name__ == "__main__":
    unittest.main(verbosity=2)
