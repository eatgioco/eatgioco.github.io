/*
  gioco-faturas-proxy — Cloudflare Worker (Dez/2026)

  Proxy FECHADO entre o browser (gioco-faturas.js) e o Azure Document Intelligence.
  A chave do Azure vive SÓ no secret AZURE_KEY deste Worker — nunca no repo (que é
  público), nunca no browser. O browser chama este Worker; o Worker junta o header
  Ocp-Apim-Subscription-Key e reencaminha.

  Só dois pedidos passam, exactamente os que o gioco-faturas.js faz:
    POST /documentintelligence/documentModels/prebuilt-invoice:analyze?api-version=2024-11-30
    GET  /documentintelligence/documentModels/prebuilt-invoice/analyzeResults/{id}?api-version=2024-11-30
  Tudo o resto → 404. Não é um proxy aberto: o modelo, a versão da API e o formato
  do id estão fixos.

  O header Operation-Location que o Azure devolve no 202 é REESCRITO para apontar
  para este Worker — o browser nunca vê o endpoint do Azure.

  CORS: só https://eatgioco.github.io, https://os.eatgioco.com, o projeto gioco-os da
  Cloudflare Pages (*.gioco-os.pages.dev) e localhost/127.0.0.1 (qualquer porta, para
  testes). Pedido sem Origin ou com outra Origin → 403.
  LIMITE ASSUMIDO: o Origin é um header que o browser põe mas que um script fora do
  browser pode falsificar. O CORS impede outros SITES de usar o Worker; não é
  autenticação. A protecção real contra abuso é a chave não estar exposta + os
  limites de cima (só prebuilt-invoice, corpo ≤ 6 MB).

  Deploy (a partir desta pasta):  npx wrangler deploy
  Trocar a chave:                 npx wrangler secret put AZURE_KEY
*/

const AZURE_ENDPOINT = 'https://gioco-faturas.cognitiveservices.azure.com';
const MODELO = 'prebuilt-invoice';
const API_VERSION = '2024-11-30';
const MAX_CORPO_BYTES = 6 * 1024 * 1024; // o cliente limita o base64 a 4 MB

const CAMINHO_ANALISE = '/documentintelligence/documentModels/' + MODELO + ':analyze';
const RE_RESULTADO = new RegExp('^/documentintelligence/documentModels/' + MODELO +
  '/analyzeResults/([A-Za-z0-9-]{1,100})$');

function origemPermitida(origin) {
  if (!origin) return false;
  if (origin === 'https://eatgioco.github.io') return true;
  if (origin === 'https://os.eatgioco.com') return true;
  // Projeto gioco-os da Cloudflare Pages: o endereço dele e os ensaios dos ramos (um só nível).
  if (/^https:\/\/([a-z0-9-]+\.)?gioco-os\.pages\.dev$/.test(origin)) return true;
  return /^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/.test(origin);
}

function cabecalhosCors(origin) {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Expose-Headers': 'Operation-Location, Retry-After',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin'
  };
}

function resposta(status, corpo, extra) {
  return new Response(corpo, {
    status: status,
    headers: Object.assign({ 'Content-Type': 'application/json' }, extra || {})
  });
}

function erro(status, msg, extra) {
  return resposta(status, JSON.stringify({ error: { code: 'proxy', message: msg } }), extra);
}

// Passa ao browser só o que ele usa: corpo, status, Content-Type, Retry-After e o
// Operation-Location reescrito. Nenhum outro header do Azure atravessa.
function devolver(azResp, cors, proxyOrigem) {
  const h = Object.assign({}, cors);
  const ct = azResp.headers.get('Content-Type');
  if (ct) h['Content-Type'] = ct;
  const ra = azResp.headers.get('Retry-After');
  if (ra) h['Retry-After'] = ra;
  const ol = azResp.headers.get('Operation-Location');
  if (ol) {
    let u;
    try { u = new URL(ol); } catch (e) { u = null; }
    if (!u || u.origin !== AZURE_ENDPOINT || !RE_RESULTADO.test(u.pathname)) {
      return erro(502, 'Operation-Location inesperado do Azure.', cors);
    }
    h['Operation-Location'] = proxyOrigem + u.pathname + '?api-version=' + API_VERSION;
  }
  return new Response(azResp.body, { status: azResp.status, headers: h });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin');
    if (!origemPermitida(origin)) return erro(403, 'Origem não autorizada.');
    const cors = cabecalhosCors(origin);

    const url = new URL(request.url);
    const apiOk = url.searchParams.get('api-version') === API_VERSION &&
      [...url.searchParams.keys()].length === 1;
    const ehAnalise = url.pathname === CAMINHO_ANALISE;
    const ehResultado = RE_RESULTADO.test(url.pathname);

    if (request.method === 'OPTIONS') {
      if (!ehAnalise && !ehResultado) return erro(404, 'Caminho não suportado.', cors);
      return new Response(null, { status: 204, headers: cors });
    }
    if (!env.AZURE_KEY) return erro(500, 'Secret AZURE_KEY em falta no Worker.', cors);

    if (ehAnalise && request.method === 'POST' && apiOk) {
      const len = Number(request.headers.get('Content-Length') || 0);
      if (len > MAX_CORPO_BYTES) return erro(413, 'Ficheiro demasiado grande.', cors);
      const corpo = await request.arrayBuffer();
      if (corpo.byteLength > MAX_CORPO_BYTES) return erro(413, 'Ficheiro demasiado grande.', cors);
      const az = await fetch(AZURE_ENDPOINT + CAMINHO_ANALISE + '?api-version=' + API_VERSION, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Ocp-Apim-Subscription-Key': env.AZURE_KEY },
        body: corpo
      });
      return devolver(az, cors, url.origin);
    }

    if (ehResultado && request.method === 'GET' && apiOk) {
      const az = await fetch(AZURE_ENDPOINT + url.pathname + '?api-version=' + API_VERSION, {
        headers: { 'Ocp-Apim-Subscription-Key': env.AZURE_KEY }
      });
      return devolver(az, cors, url.origin);
    }

    return erro(404, 'Caminho não suportado.', cors);
  }
};
