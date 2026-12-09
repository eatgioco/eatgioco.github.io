#!/usr/bin/env python3
"""
gioco-ac-bridge — ponte entre o A/C Giatsu (módulo Midea, LAN) e o Firebase
(ou o Supabase, com GIOCO_DESTINO=supabase — ver destino.py).

Corre no PC do POS da loja (sb154) como tarefa agendada (SYSTEM). Não há
segredos neste ficheiro: token/key/device id/IP do aparelho vêm de um JSON
local (por omissão C:\\gioco\\ac\\ac-sb154-midea.json).

Ciclo:
  - a cada 30 s lê o A/C por LAN (msmart-ng) e faz PATCH em
    lojas/{loja}/ac/estado (só se algo mudou ou se passaram 5 min — heartbeat);
  - a cada 5 s consulta lojas/{loja}/ac/comandos com estado 'pendente'
    (query com o .indexOn de database.rules.json — só descarrega os
    pendentes), executa por ordem de pedidoEm e marca 'executado' / 'falhou'.

Todas as escritas levam ?print=silent e todos os pedidos usam uma única
requests.Session (poupa downloads do RTDB). Os pedidos REST vivem no
destino.py (ao lado deste ficheiro no POS; servicos/comum/ no repo).

Tipos de comando: ligar, desligar, tempAlvo (16–30), modo (cool|heat|fan|dry|
auto), ventilacao (1–100), ventilacaoPreset (silencioso|baixo|medio|alto|max|
auto), eco / turbo / sleep / display (bool).

Variáveis de ambiente (todas opcionais):
  AC_BRIDGE_KEYFILE   caminho do JSON com {device_id, ip, token, key}
  AC_BRIDGE_LOJA      id da loja no Firebase (default sb154)
  AC_BRIDGE_LOG       caminho do log (default C:\\gioco\\ac\\ac_bridge.log)
  FIREBASE_AUTH       token para ?auth= no REST (quando as Rules fecharem)
  FIREBASE_URL        base do RTDB (default o do GIOCO)
  GIOCO_DESTINO       firebase (default) | supabase — ver destino.py
  GIOCO_SUPABASE_ENV  ficheiro com SUPABASE_URL/SUPABASE_SECRET_KEY
                      (default C:\\gioco\\ac\\supabase.env)
"""

import asyncio
import json
import logging
import os
import sys
import time
from datetime import datetime, timedelta, timezone
from logging.handlers import RotatingFileHandler

from msmart.device import AirConditioner as AC

# destino.py: ao lado deste ficheiro no POS; em servicos/comum/ no repo.
_AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.append(os.path.join(_AQUI, "..", "comum"))
import destino  # noqa: E402

# ---------------------------------------------------------------- config

KEYFILE = os.environ.get("AC_BRIDGE_KEYFILE", r"C:\gioco\ac\ac-sb154-midea.json")
LOJA = os.environ.get("AC_BRIDGE_LOJA", "sb154")
LOG_PATH = os.environ.get("AC_BRIDGE_LOG", r"C:\gioco\ac\ac_bridge.log")
SUPABASE_ENV = r"C:\gioco\ac\supabase.env"

INTERVALO_ESTADO = 30        # s entre leituras do A/C
INTERVALO_COMANDOS = 5       # s entre consultas de comandos pendentes
HEARTBEAT = 5 * 60           # s: escreve o estado mesmo sem alterações
COMANDO_VALIDADE = 10 * 60   # s: comandos mais velhos que isto expiram
FALHAS_PARA_ALERTA = 3       # leituras falhadas seguidas até marcar erro
TEMP_MIN, TEMP_MAX = 16, 30
VENT_MIN, VENT_MAX = 1, 100

MODOS = {
    "cool": AC.OperationalMode.COOL,
    "heat": AC.OperationalMode.HEAT,
    "fan": AC.OperationalMode.FAN_ONLY,
    "dry": AC.OperationalMode.DRY,
    "auto": AC.OperationalMode.AUTO,
}
MODOS_INV = {v: k for k, v in MODOS.items()}
MODOS_INV[AC.OperationalMode.SMART_DRY] = "dry"

# Presets de ventilação ↔ enum da biblioteca (valores 20/40/60/80/100/102).
PRESETS = {
    "silencioso": AC.FanSpeed.SILENT,
    "baixo": AC.FanSpeed.LOW,
    "medio": AC.FanSpeed.MEDIUM,
    "alto": AC.FanSpeed.HIGH,
    "max": AC.FanSpeed.MAX,
    "auto": AC.FanSpeed.AUTO,
}
PRESETS_INV = {int(v): k for k, v in PRESETS.items()}

FLAGS_BOOL = ("eco", "turbo", "sleep")   # propriedades com setter directo

ESTADO = "estado"   # parte do nó lojas/{loja}/ac

# ---------------------------------------------------------------- log

log = logging.getLogger("ac-bridge")
log.setLevel(logging.INFO)
_fmt = logging.Formatter("%(asctime)s %(levelname)s %(message)s")
os.makedirs(os.path.dirname(LOG_PATH), exist_ok=True)
_fh = RotatingFileHandler(LOG_PATH, maxBytes=5 * 1024 * 1024, backupCount=2, encoding="utf-8")
_fh.setFormatter(_fmt)
log.addHandler(_fh)
_sh = logging.StreamHandler(sys.stdout)
_sh.setFormatter(_fmt)
log.addHandler(_sh)
# O msmart faz log do payload em DEBUG; mantê-lo em WARNING evita fugas.
logging.getLogger("msmart").setLevel(logging.WARNING)


def agora_iso() -> str:
    return datetime.now(timezone.utc).astimezone().isoformat(timespec="seconds")


def parse_iso(s):
    try:
        d = datetime.fromisoformat(str(s).replace("Z", "+00:00"))
        if d.tzinfo is None:
            d = d.replace(tzinfo=timezone.utc)
        return d
    except Exception:
        return None


def como_bool(v):
    if isinstance(v, bool):
        return v
    if isinstance(v, (int, float)) and v in (0, 1):
        return bool(v)
    if isinstance(v, str) and v.lower() in ("true", "false"):
        return v.lower() == "true"
    raise ValueError(f"valor booleano inválido: {v!r}")


# ---------------------------------------------------------------- destino

# Firebase (omissão) ou Supabase, conforme GIOCO_DESTINO. Os pedidos REST
# correm todos no thread do loop asyncio, numa só requests.Session.
DEST = destino.abrir("ac", LOJA, log, SUPABASE_ENV, "ponte_ac")


# ---------------------------------------------------------------- A/C

def carregar_chave():
    with open(KEYFILE, encoding="utf-8") as f:
        d = json.load(f)
    for k in ("device_id", "ip", "token", "key"):
        if k not in d:
            raise SystemExit(f"ficheiro de chave sem campo '{k}'")
    return d


async def ligar_ac(chave) -> AC:
    dev = AC(ip=chave["ip"], device_id=int(chave["device_id"]), port=int(chave.get("port", 6444)))
    # Ligações longas ao módulo Midea morrem em silêncio; renovar a cada 4 min.
    try:
        dev.set_max_connection_lifetime(240)
    except Exception:
        pass
    await dev.authenticate(chave["token"], chave["key"])
    try:
        await dev.get_capabilities()
        log.info("capacidades: eco=%s turbo=%s display=%s humidade=%s ventCustom=%s modos=%s",
                 dev.supports_eco, dev.supports_turbo, dev.supports_display_control,
                 dev.supports_humidity, dev.supports_custom_fan_speed,
                 [MODOS_INV.get(m, str(m)) for m in dev.supported_operation_modes])
    except Exception as e:
        log.warning("capabilities falharam (%s) — a continuar sem elas", e)
    return dev


def estado_do_ac(dev: AC) -> dict:
    modo = MODOS_INV.get(dev.operational_mode, str(dev.operational_mode).lower())
    fan = dev.fan_speed
    try:
        fan = int(fan)
    except Exception:
        fan = None
    estado = {
        "ligado": bool(dev.power_state),
        "modo": modo,
        "tempAlvo": dev.target_temperature,
        "tempAmbiente": dev.indoor_temperature,
        "tempExterior": dev.outdoor_temperature,
        "ventilacao": fan,
        "ventilacaoPreset": PRESETS_INV.get(fan, "custom") if fan is not None else "custom",
        "eco": bool(dev.eco),
        "turbo": bool(dev.turbo),
        "sleep": bool(dev.sleep),
        "alertaFiltro": bool(dev.filter_alert) if dev.filter_alert is not None else False,
        "codigoErro": dev.error_code if dev.error_code else 0,
        "fonte": LOJA,
    }
    # O Giatsu reporta display_on mas não anuncia controlo do display, e o
    # toggle não tem efeito (testado 2026-09-02). Só se publica o campo quando
    # o aparelho diz que o controla — a página esconde o toggle sem o campo.
    if dev.display_on is not None and dev.supports_display_control:
        estado["display"] = bool(dev.display_on)
    if dev.supports_humidity and dev.indoor_humidity is not None:
        estado["humidade"] = dev.indoor_humidity
    return estado


class Bridge:
    def __init__(self, chave):
        self.chave = chave
        self.dev = None
        self.ultimo_estado = None
        self.ultima_escrita = None   # datetime
        self.falhas = 0
        self.erro_publicado = False
        self.ler_ja = asyncio.Event()

    # ---- estado ---------------------------------------------------------

    async def garantir_dev(self):
        if self.dev is None or not self.dev.online:
            if self.dev is not None:
                log.info("A/C offline — a reautenticar")
            self.dev = await ligar_ac(self.chave)

    async def ler_estado(self, forcar_escrita=False):
        try:
            await self.garantir_dev()
            await self.dev.refresh()
            if not self.dev.online:
                raise ConnectionError("dispositivo não respondeu ao refresh")
            estado = estado_do_ac(self.dev)
        except Exception as e:
            self.falhas += 1
            log.warning("leitura do A/C falhou (%d seguidas): %s", self.falhas, e)
            self.dev = None
            if self.falhas >= FALHAS_PARA_ALERTA and not self.erro_publicado:
                try:
                    DEST.atualizar(ESTADO, {"erro": "sem ligação ao A/C", "atualizadoEm": agora_iso()})
                    self.erro_publicado = True
                    self.ultima_escrita = datetime.now(timezone.utc)
                except Exception as e2:
                    log.error("não consegui publicar o erro no destino: %s", e2)
            DEST.reportar(False, "sem ligação ao A/C")
            return

        self.falhas = 0
        agora = datetime.now(timezone.utc)
        mudou = estado != self.ultimo_estado
        heartbeat = (self.ultima_escrita is None or
                     (agora - self.ultima_escrita).total_seconds() > HEARTBEAT)
        if mudou or heartbeat or forcar_escrita or self.erro_publicado:
            dados = dict(estado)
            dados["atualizadoEm"] = agora_iso()
            dados["erro"] = None            # limpa um erro anterior
            try:
                DEST.atualizar(ESTADO, dados)
                self.ultimo_estado = estado
                self.ultima_escrita = agora
                self.erro_publicado = False
                if mudou:
                    log.info("estado: %s", json.dumps(estado, ensure_ascii=False))
            except Exception as e:
                log.error("PATCH do estado falhou: %s", e)
        DEST.reportar(True, "A/C a responder")

    # ---- comandos -------------------------------------------------------

    def comandos_pendentes(self) -> list:
        """[(id, comando)] ordenados por pedidoEm (o plano B sem índice do
        Firebase vive no destino.py)."""
        return DEST.comandos_pendentes()

    def marcar(self, cid: str, estado: str, erro: str = None):
        DEST.marcar_comando(cid, estado, erro)

    async def aplicar(self, tipo: str, valor):
        """Traduz um comando validado em alterações no dispositivo e envia-as.
        Levanta ValueError para valor inválido; qualquer outra excepção é
        tratada como falha de ligação."""
        dev = self.dev
        if tipo == "ligar":
            dev.power_state = True
        elif tipo == "desligar":
            dev.power_state = False
        elif tipo == "tempAlvo":
            t = float(valor)
            if not (TEMP_MIN <= t <= TEMP_MAX):
                raise ValueError(f"tempAlvo fora de {TEMP_MIN}–{TEMP_MAX}")
            dev.target_temperature = t
        elif tipo == "modo":
            if valor not in MODOS:
                raise ValueError(f"modo inválido: {valor}")
            dev.operational_mode = MODOS[valor]
            dev.power_state = True
        elif tipo == "ventilacao":
            try:
                v = int(valor)
            except (TypeError, ValueError):
                raise ValueError(f"ventilacao inválida: {valor!r}")
            if not (VENT_MIN <= v <= VENT_MAX):
                raise ValueError(f"ventilacao fora de {VENT_MIN}–{VENT_MAX}")
            dev.fan_speed = v
        elif tipo == "ventilacaoPreset":
            if valor not in PRESETS:
                raise ValueError(f"ventilacaoPreset inválido: {valor}")
            dev.fan_speed = PRESETS[valor]
        elif tipo in FLAGS_BOOL:
            setattr(dev, tipo, como_bool(valor))
        elif tipo == "display":
            # Não há setter: a biblioteca só alterna. Só se mexe se o estado
            # actual for diferente do pedido (toggle_display já faz refresh).
            querido = como_bool(valor)
            if not dev.supports_display_control:
                raise ValueError("o aparelho não suporta controlo do display")
            if dev.display_on is not None and dev.display_on != querido:
                await dev.toggle_display()
            return
        else:
            raise ValueError(f"tipo desconhecido: {tipo}")
        await dev.apply()

    async def executar(self, cid: str, cmd: dict):
        tipo = cmd.get("tipo")
        valor = cmd.get("valor")
        pedido = parse_iso(cmd.get("pedidoEm"))
        if pedido is None or datetime.now(timezone.utc) - pedido > timedelta(seconds=COMANDO_VALIDADE):
            log.info("comando %s expirado (%s)", cid, cmd.get("pedidoEm"))
            self.marcar(cid, "falhou", "expirado")
            return

        try:
            await self.garantir_dev()
            await self.dev.refresh()          # apply() envia o estado completo
            await self.aplicar(tipo, valor)
            log.info("comando %s executado: %s=%s", cid, tipo, valor)
            self.marcar(cid, "executado")
        except Exception as e:
            log.warning("comando %s falhou: %s", cid, e)
            if isinstance(e, (ValueError, TypeError)):
                msg = str(e)
            else:
                msg = "sem ligação ao A/C"
                self.dev = None
            try:
                self.marcar(cid, "falhou", msg)
            except Exception as e2:
                log.error("não consegui marcar o comando %s: %s", cid, e2)
        finally:
            self.ler_ja.set()

    # ---- loops ----------------------------------------------------------

    async def loop_estado(self):
        while True:
            forcar = self.ler_ja.is_set()
            self.ler_ja.clear()
            await self.ler_estado(forcar_escrita=forcar)
            try:
                await asyncio.wait_for(self.ler_ja.wait(), timeout=INTERVALO_ESTADO)
            except asyncio.TimeoutError:
                pass

    async def loop_comandos(self):
        while True:
            try:
                for cid, cmd in self.comandos_pendentes():
                    await self.executar(cid, cmd)
            except Exception as e:
                log.error("consulta de comandos falhou: %s", e)
            await asyncio.sleep(INTERVALO_COMANDOS)

    async def run(self):
        log.info("gioco-ac-bridge a arrancar — loja %s, A/C %s (id %s), destino %s",
                 LOJA, self.chave["ip"], self.chave["device_id"], DEST.descricao())
        await asyncio.gather(self.loop_estado(), self.loop_comandos())


def main():
    chave = carregar_chave()
    while True:
        try:
            asyncio.run(Bridge(chave).run())
        except KeyboardInterrupt:
            return
        except Exception as e:
            log.error("loop principal caiu (%s) — a reiniciar em 10 s", e)
            time.sleep(10)


if __name__ == "__main__":
    main()
