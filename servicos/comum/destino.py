"""
destino.py — para onde as pontes da loja (A/C e Sonos) lêem e escrevem.

Um só ficheiro, partilhado pelo ac_bridge.py e pelo sonos_bridge.py. No repo
vive em servicos/comum/; no POS é COPIADO para a pasta de cada serviço
(C:\\gioco\\ac\\ e C:\\gioco\\sonos\\), ao lado do script.

Interruptor: GIOCO_TARGET = firebase (omissão / vazio) | supabase.
Lido primeiro da variável de ambiente e, se faltar, do ficheiro supabase.env
do serviço (linha GIOCO_TARGET=...). Com firebase o comportamento é
exactamente o de antes — as chamadas REST foram movidas para aqui, não
reescritas.

As pontes só falam com o destino por "partes" do nó do dispositivo
(lojas/{loja}/{ac|sonos}/...): 'estado', 'favoritos', 'fila', 'unidades',
'config/predefinicoes', 'diario/AAAA-MM-DD'.

  ler(parte)                 → valor do nó (ou None)
  escrever(parte, valor)     → set do nó (None apaga, como no RTDB)
  atualizar(parte, dados)    → PATCH raso (folhas directas; None apaga a folha)
  comandos_pendentes()       → [(id, {tipo, valor, pedidoEm})] por pedidoEm
  marcar_comando(id, estado, erro=None)
  reportar(ok, detalhe)      → job_status (só Supabase; ritmo do heartbeat)

Supabase (PostgREST, chave secreta = papel service_role; sem DELETE). Nomes
da base em inglês (ver supabase/GLOSSARIO.md):
  device_commands  — uma linha por comando (status pending | done | failed).
  device_states    — uma linha por parte, com os MESMOS id e source_key
    que a cópia do Firebase (supabase/ferramentas/copia-firebase.mjs):
      'diario/D'  → id idDe('lojas/{loja}', disp, 'diario', D), data = o nó;
      resto       → id idDe('lojas/{loja}', disp, 1.º segmento),
                    data = {value: <nó>} (o que vem depois do 1.º segmento
                    fica dentro do value: config/predefinicoes →
                    data.value.predefinicoes).
    Os ids derivam dos caminhos do Firebase ('empresas', 'lojas/…'): são
    sementes fixas, não nomes de tabelas, e não mudam.
    Escrita parcial = ler a linha, juntar, gravar a linha inteira (upsert pelo
    id). Só a ponte escreve estas linhas, por isso não há corridas.
  job_status       — 'ponte_ac' / 'ponte_sonos' (result ok | warning).

Config do Supabase (nunca no repo): SUPABASE_URL e SUPABASE_SECRET_KEY, da
variável de ambiente ou do ficheiro supabase.env do serviço (linhas
NOME=valor; # comenta). Caminho do ficheiro: GIOCO_SUPABASE_ENV, ou o
indicado pela ponte.
"""

import hashlib
import json
import os
import time
from datetime import datetime, timezone

import requests

NS = "gioco-os-migracao-firebase"
EMPRESA_CODIGO = "gioco"
HEARTBEAT_PROGRAMA = 5 * 60   # s: ritmo do job_status (o heartbeat das pontes)
INDICE_RETENTAR = 10 * 60     # s: sem índice no RTDB, volta a tentar a query filtrada
_JSON = {"Content-Type": "application/json; charset=utf-8"}
# As pontes marcam os comandos em português (é o que o Firebase e a página
# usam); no Supabase o estado é guardado em inglês.
ESTADO_COMANDO = {"executado": "done", "falhou": "failed", "expirado": "expired"}


def id_de(*partes) -> str:
    """UUID v5 determinístico — cópia exacta do idDe() do copia-firebase.mjs."""
    h = bytearray(hashlib.sha1((NS + "\u0000" + "/".join(partes)).encode("utf-8")).digest())
    h[6] = (h[6] & 0x0F) | 0x50
    h[8] = (h[8] & 0x3F) | 0x80
    x = bytes(h[:16]).hex()
    return f"{x[0:8]}-{x[8:12]}-{x[12:16]}-{x[16:20]}-{x[20:32]}"


def _agora_iso() -> str:
    return datetime.now(timezone.utc).astimezone().isoformat(timespec="seconds")


def ler_env_ficheiro(caminho) -> dict:
    env = {}
    if caminho and os.path.isfile(caminho):
        with open(caminho, encoding="utf-8-sig") as f:
            for linha in f:
                linha = linha.strip()
                if not linha or linha.startswith("#") or "=" not in linha:
                    continue
                k, v = linha.split("=", 1)
                env[k.strip()] = v.strip().strip('"').strip("'")
    return env


def abrir(dispositivo, loja, log, ficheiro_supabase=None, programa=None):
    """Escolhe o destino pelo interruptor GIOCO_TARGET."""
    caminho = os.environ.get("GIOCO_SUPABASE_ENV") or ficheiro_supabase
    ficheiro = ler_env_ficheiro(caminho)

    def cfg(nome, omissao=""):
        return (os.environ.get(nome) or ficheiro.get(nome) or omissao).strip()

    if cfg("GIOCO_DESTINO"):
        raise SystemExit("GIOCO_DESTINO mudou de nome para GIOCO_TARGET (mesmos valores: firebase | supabase)")
    qual = cfg("GIOCO_TARGET", "firebase").lower()
    if qual in ("", "firebase"):
        return Firebase(dispositivo, loja, log)
    if qual == "supabase":
        url, chave = cfg("SUPABASE_URL"), cfg("SUPABASE_SECRET_KEY")
        if not url or not chave:
            raise SystemExit(f"GIOCO_TARGET=supabase mas faltam SUPABASE_URL/SUPABASE_SECRET_KEY "
                             f"(ambiente ou {caminho})")
        return Supabase(dispositivo, loja, log, url, chave, programa or f"ponte_{dispositivo}")
    raise SystemExit(f"GIOCO_TARGET inválido: {qual!r} (firebase | supabase)")


# ====================================================================== Firebase

class Firebase:
    """O REST do RTDB, tal e qual as pontes o faziam."""

    nome = "firebase"

    def __init__(self, dispositivo, loja, log):
        self.log = log
        self.url = os.environ.get(
            "FIREBASE_URL",
            "https://gioco-fornecedores-default-rtdb.europe-west1.firebasedatabase.app",
        ).rstrip("/")
        self.auth = os.environ.get("FIREBASE_AUTH", "").strip()
        self.base = f"lojas/{loja}/{dispositivo}"
        self.comandos_path = f"{self.base}/comandos"
        # Uma só sessão HTTP para todos os pedidos: reaproveita a ligação TLS em
        # vez de abrir uma nova a cada 5 s. Os pedidos correm todos no thread do
        # loop asyncio, por isso não há acesso concorrente.
        self.sessao = requests.Session()
        self.indice_ok = True
        self.indice_falhou_em = 0.0   # time.monotonic() do último 400

    def descricao(self) -> str:
        return f"Firebase (auth REST {'sim' if self.auth else 'não'})"

    # ---- REST ----------------------------------------------------------

    def _url(self, path: str, **params) -> str:
        if self.auth:
            params["auth"] = self.auth
        q = "&".join(f"{k}={v}" for k, v in params.items())
        return f"{self.url}/{path}.json" + (f"?{q}" if q else "")

    def _get(self, path: str, **params):
        r = self.sessao.get(self._url(path, **params), timeout=10)
        r.raise_for_status()
        return r.json()

    def _put(self, path: str, valor):
        """Escreve UM nó nosso (set). print=silent: o RTDB responde 204 sem
        ecoar o valor escrito (não o usamos)."""
        r = self.sessao.put(self._url(path, print="silent"),
                            data=json.dumps(valor, ensure_ascii=False).encode("utf-8"),
                            headers=_JSON, timeout=10)
        r.raise_for_status()

    def _patch_folhas(self, path: str, dados: dict):
        """PATCH raso (só chaves de primeiro nível, sem '/') num nó nosso."""
        assert all("/" not in k for k in dados), "PATCH só com folhas directas"
        r = self.sessao.patch(self._url(path, print="silent"),
                              data=json.dumps(dados, ensure_ascii=False).encode("utf-8"),
                              headers=_JSON, timeout=10)
        r.raise_for_status()

    # ---- interface ------------------------------------------------------

    def ler(self, parte):
        return self._get(f"{self.base}/{parte}")

    def escrever(self, parte, valor):
        self._put(f"{self.base}/{parte}", valor)

    def atualizar(self, parte, dados: dict):
        self._patch_folhas(f"{self.base}/{parte}", dados)

    def comandos_pendentes(self) -> list:
        """[(id, comando)] ordenados por pedidoEm. Caminho normal: a query com o
        índice (database.rules.json), que só descarrega os pendentes. Plano B,
        se o índice faltar (400): lê os últimos 50 e filtra aqui — muito mais
        downloads, por isso avisa no log a cada vez e volta a tentar o índice
        a cada INDICE_RETENTAR."""
        dados = None
        if not self.indice_ok and time.monotonic() - self.indice_falhou_em > INDICE_RETENTAR:
            self.indice_ok = True
        if self.indice_ok:
            try:
                dados = self._get(self.comandos_path, orderBy='"estado"', equalTo='"pendente"')
            except requests.HTTPError as e:
                if e.response is not None and e.response.status_code == 400:
                    self.log.warning("sem índice .indexOn em %s — a filtrar localmente (plano B; "
                                     "publicar database.rules.json)", self.comandos_path)
                    self.indice_ok = False
                    self.indice_falhou_em = time.monotonic()
                else:
                    raise
        if dados is None:
            self.log.warning("plano B: comandos lidos sem índice (últimos 50) em %s", self.comandos_path)
            dados = self._get(self.comandos_path, orderBy='"$key"', limitToLast=50) or {}
            dados = {k: v for k, v in dados.items() if isinstance(v, dict) and v.get("estado") == "pendente"}
        itens = [(k, v) for k, v in (dados or {}).items() if isinstance(v, dict)]
        itens.sort(key=lambda kv: str(kv[1].get("pedidoEm", "")))
        return itens

    def marcar_comando(self, cid: str, estado: str, erro: str = None):
        # Folha a folha; 'estado' por último para a página só reagir quando
        # o resto já lá está.
        self._put(f"{self.comandos_path}/{cid}/executadoEm", _agora_iso())
        if erro:
            self._put(f"{self.comandos_path}/{cid}/erro", erro)
        self._put(f"{self.comandos_path}/{cid}/estado", estado)

    def reportar(self, ok: bool, detalhe: str = None):
        pass   # o Firebase não tem job_status


# ====================================================================== Supabase

def _sem_nulos(v):
    """Como o RTDB: uma chave a null não existe."""
    if isinstance(v, dict):
        return {k: _sem_nulos(x) for k, x in v.items() if x is not None}
    if isinstance(v, list):
        return [_sem_nulos(x) for x in v]
    return v


class Supabase:
    nome = "supabase"

    def __init__(self, dispositivo, loja, log, url, chave, programa):
        self.log = log
        self.disp = dispositivo
        self.loja = loja
        self.rest = url.rstrip("/") + "/rest/v1"
        self.programa = programa
        self.company_id = id_de("empresas", EMPRESA_CODIGO)
        self.store_id = id_de("lojas", loja)
        self.sessao = requests.Session()
        self.sessao.headers.update({"apikey": chave, "Authorization": f"Bearer {chave}"})
        self.comandos_tratados = 0
        self.ultimo_reporte = None     # time.monotonic()
        self.ultimo_resultado = None

    def descricao(self) -> str:
        return f"Supabase ({self.rest.split('//')[-1].split('/')[0]})"

    # ---- REST ----------------------------------------------------------

    def _pedido(self, metodo, tabela, params=None, corpo=None, prefer=None):
        h = dict(_JSON)
        if prefer:
            h["Prefer"] = prefer
        r = self.sessao.request(metodo, f"{self.rest}/{tabela}", params=params, headers=h, timeout=10,
                                data=None if corpo is None else json.dumps(corpo, ensure_ascii=False).encode("utf-8"))
        if r.status_code >= 400:
            # A mensagem do PostgREST diz o que falhou (nunca contém a chave).
            raise requests.HTTPError(f"{r.status_code} {metodo} {tabela}: {r.text[:300]}", response=r)
        return r.json() if r.content and metodo == "GET" else None

    # ---- partes → linhas ----------------------------------------------

    def _linha(self, parte: str):
        """(id, parte da linha, caminho dentro do nó, embrulhado em {valor})."""
        seg = [s for s in parte.split("/") if s]
        if seg[0] == "diario" and len(seg) >= 2:
            return id_de(f"lojas/{self.loja}", self.disp, "diario", seg[1]), f"diario/{seg[1]}", seg[2:], False
        return id_de(f"lojas/{self.loja}", self.disp, seg[0]), seg[0], seg[1:], True

    def _ler_raiz(self, rid, embrulhado):
        linhas = self._pedido("GET", "device_states", {"id": f"eq.{rid}", "select": "data"})
        if not linhas:
            return None
        dados = linhas[0].get("data") or {}
        return dados.get("value") if embrulhado else dados

    def _gravar_raiz(self, rid, parte_linha, embrulhado, raiz):
        raiz = _sem_nulos(raiz)
        dados = {"value": raiz} if embrulhado else (raiz if raiz is not None else {})
        self._pedido("POST", "device_states", {"on_conflict": "id"}, [{
            "id": rid, "company_id": self.company_id, "store_id": self.store_id,
            "device": self.disp, "part": parte_linha, "data": dados,
            "source_key": f"lojas/{self.loja}/{self.disp}/{parte_linha}",
        }], prefer="resolution=merge-duplicates,return=minimal")

    # ---- interface ------------------------------------------------------

    def ler(self, parte):
        rid, _, sub, emb = self._linha(parte)
        v = self._ler_raiz(rid, emb)
        for s in sub:
            v = v.get(s) if isinstance(v, dict) else None
        return v

    def escrever(self, parte, valor):
        rid, pl, sub, emb = self._linha(parte)
        if not sub:
            self._gravar_raiz(rid, pl, emb, valor)
            return
        raiz = self._ler_raiz(rid, emb)
        raiz = raiz if isinstance(raiz, dict) else {}
        no = raiz
        for s in sub[:-1]:
            if not isinstance(no.get(s), dict):
                no[s] = {}
            no = no[s]
        no[sub[-1]] = valor
        self._gravar_raiz(rid, pl, emb, raiz)

    def atualizar(self, parte, dados: dict):
        """PATCH raso: lê o nó, troca só as folhas dadas (None apaga), grava."""
        assert all("/" not in k for k in dados), "PATCH só com folhas directas"
        atual = self.ler(parte)
        atual = dict(atual) if isinstance(atual, dict) else {}
        for k, v in dados.items():
            if v is None:
                atual.pop(k, None)
            else:
                atual[k] = v
        self.escrever(parte, atual)

    def comandos_pendentes(self) -> list:
        linhas = self._pedido("GET", "device_commands", {
            "device": f"eq.{self.disp}", "store_id": f"eq.{self.store_id}",
            "status": "eq.pending", "voided_at": "is.null",
            "order": "requested_at.asc.nullsfirst", "select": "id,type,value,requested_at",
        }) or []
        # As pontes trabalham com o formato do Firebase ({tipo, valor, pedidoEm}).
        return [(l["id"], {"tipo": l.get("type"), "valor": l.get("value"), "pedidoEm": l.get("requested_at")})
                for l in linhas]

    def marcar_comando(self, cid: str, estado: str, erro: str = None):
        # Uma só escrita na linha: executado_em, erro e estado mudam juntos,
        # por isso a página nunca vê o estado antes do resto.
        corpo = {"executed_at": _agora_iso(), "status": ESTADO_COMANDO.get(estado, estado)}
        if erro:
            corpo["error"] = erro
        self._pedido("PATCH", "device_commands", {"id": f"eq.{cid}"}, corpo,
                     prefer="return=minimal")
        self.comandos_tratados += 1

    def reportar(self, ok: bool, detalhe: str = None):
        """job_status ao ritmo do heartbeat (ou logo, se o resultado
        mudou). Nunca deita a ponte abaixo."""
        resultado = "ok" if ok else "warning"
        agora = time.monotonic()
        if (self.ultimo_reporte is not None and resultado == self.ultimo_resultado
                and agora - self.ultimo_reporte < HEARTBEAT_PROGRAMA):
            return
        corpo = {"company_id": self.company_id, "job": self.programa,
                 "last_run_at": _agora_iso(), "result": resultado, "detail": detalhe,
                 "data": {"commands_handled": self.comandos_tratados}}
        if ok:
            corpo["last_ok_at"] = corpo["last_run_at"]
        try:
            self._pedido("POST", "job_status", {"on_conflict": "company_id,job"}, [corpo],
                         prefer="resolution=merge-duplicates,return=minimal")
            self.ultimo_reporte = agora
            self.ultimo_resultado = resultado
        except Exception as e:
            self.log.warning("job_status falhou: %s", e)
