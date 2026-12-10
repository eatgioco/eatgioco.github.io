// Cópia Firebase → Supabase (passo 2 da mudança).
//
// · Lê o Firebase SÓ PARA LEITURA (só pedidos GET; ver lerFirebase()).
//   Nunca escreve, altera ou apaga nada no Firebase.
// · Transforma para o esquema novo: euros → cêntimos, datas, ligações.
// · Fotos e PDFs em base64 passam para o Supabase Storage; a tabela guarda o caminho.
// · Pode correr várias vezes: cada registo tem um id fixo derivado da sua chave
//   no Firebase, e uma segunda passagem só actualiza o que mudou.
// · No fim faz a conferência ao cêntimo (vendas, caixa, banco e custos por mês),
//   conta registos por tabela, mede o tamanho e escreve um relatório em
//   supabase/relatorios/ (pasta fora do git).
//
//   node copia-firebase.mjs                        → Firebase verdadeiro → Supabase do .env
//   node copia-firebase.mjs --local --cache DIR    → ensaio: JSON já descarregado → base em memória
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { abrir, aplicarMigracoes } from './lib/db.mjs';
import { lerEnv, exigir, PASTA_RELATORIOS } from './lib/env.mjs';
import * as N from './lib/nomes-en.mjs';

const ARGS = process.argv.slice(2);
const LOCAL = ARGS.includes('--local');
const CACHE = ARGS.includes('--cache') ? ARGS[ARGS.indexOf('--cache') + 1] : null;
const env = lerEnv();
if (!LOCAL) exigir(env, ['SUPABASE_URL', 'SUPABASE_SECRET_KEY', 'SUPABASE_DB_URL', 'FIREBASE_DB_URL']);
const FIREBASE = env.FIREBASE_DB_URL || 'https://gioco-fornecedores-default-rtdb.europe-west1.firebasedatabase.app';

// Os nós de topo do Firebase (a raiz não se pode listar). Se aparecer um nó
// que não está aqui, a cópia avisa no relatório.
const NOS = ['admissoes', 'admissoesTemplate', 'caixaContagens', 'caixaFaturasArquivo', 'caixaMovimentos', 'carrinho',
  'categoriasIngredientes', 'classificacaoDespesas', 'classificacaoMovimentos', 'classificacaoRegras', 'cofreMovimentos',
  'comprasFisicas', 'compromissosFixos', 'config', 'contactos', 'contagens', 'contasBancarias', 'contextoDiario', 'custos',
  'efatura', 'encomendasConfig', 'equipamentos', 'equipamentosEstados', 'eventos', 'faltas', 'faltasMapa', 'faturasArquivo',
  'faturasProcessadas', 'fechados', 'ferias', 'horarioLoja', 'ingredientes', 'lojaChecklistRegistos', 'lojaChecklistTemplates',
  'lojaPedidos', 'lojaTemperaturas', 'lojaTemperaturasFotos', 'lojas', 'mapaProdutosReceitas', 'mrnLocais', 'notificacoes',
  'obrigacoes', 'obrigacoesVistas', 'padroes', 'pagamentosConcluidos', 'paymentRequests', 'pessoas', 'plAjustes',
  'preparacoes', 'projetos', 'receitas', 'recibos', 'reconciliacaoBancaria', 'reconciliacaoDescartes',
  'reconciliacaoResolvidos', 'social', 'suppliers', 'tarefasUi', 'tasks', 'testeLojaApp', 'todayPicks', 'turnos', 'uiState',
  'vendas', 'vendasDiario'];

// ------------------------------------------------------------- Firebase
// A ÚNICA função que fala com o Firebase. Só faz GET.
async function lerFirebase(no) {
  if (CACHE) {
    const f = join(CACHE, `${no}.json`);
    return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null;
  }
  const url = `${FIREBASE}/${encodeURIComponent(no)}.json`;
  for (let tentativa = 1; ; tentativa++) {
    try {
      const r = await fetch(url, { method: 'GET' });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.json();
    } catch (e) {
      if (tentativa >= 3) throw new Error(`Não consegui ler ${no} do Firebase: ${e.message}`);
      await new Promise((ok) => setTimeout(ok, 2000 * tentativa));
    }
  }
}

// --------------------------------------------------------------- ajudas
const NS = 'gioco-os-migracao-firebase';
function idDe(...partes) { // UUID v5 determinístico: a mesma chave dá sempre o mesmo id
  const h = createHash('sha1').update(NS + '\u0000' + partes.join('/')).digest();
  h[6] = (h[6] & 0x0f) | 0x50; h[8] = (h[8] & 0x3f) | 0x80;
  const x = h.subarray(0, 16).toString('hex');
  return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20, 32)}`;
}
const ent = (o) => Object.entries(o && typeof o === 'object' ? o : {});
function cent(v) { // euros → cêntimos inteiros (aceita 4.5, "4.50", "4,50")
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : Number(String(v).replace(/\s|€/g, '').replace(',', '.'));
  if (!Number.isFinite(n)) return null;
  return Math.round(Number((n * 100).toFixed(4)));
}
function ts(v) { // ms, ISO → ISO; inválido → null
  if (v === null || v === undefined || v === '' || v === false) return null;
  const d = typeof v === 'number' ? new Date(v) : new Date(String(v));
  return Number.isNaN(d.getTime()) || d.getFullYear() < 2000 || d.getFullYear() > 2100 ? null : d.toISOString();
}
function dia(v) { // 'AAAA-MM-DD' ou 'DD/MM/AAAA' → 'AAAA-MM-DD'
  if (!v || typeof v !== 'string') return null;
  let m = v.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return null;
}
const hora = (v) => (typeof v === 'string' && /^\d{1,2}:\d{2}$/.test(v) ? v : null);
function sem(o, chaves) { const r = { ...(o || {}) }; for (const c of chaves) delete r[c]; return r; }
const lista = (v) => (Array.isArray(v) ? v.filter((x) => x !== null && x !== undefined) : v && typeof v === 'object' ? Object.values(v) : []);
const anulado = (o, ...camposData) => (o && (o.anulado === true || o.estado === 'anulado' || o.estado === 'anulada')
  ? (camposData.map((c) => ts(o[c])).find(Boolean) || ts(o.anuladoEm) || ts(o.atualizadoEm) || ts(o.criadoEm) || new Date(0).toISOString())
  : null);

// ----------------------------------------------------------- arranque
console.log(`Cópia Firebase → ${LOCAL ? 'base de ensaio local' : 'Supabase'}${CACHE ? ` (a partir de ${CACHE})` : ''}`);
const inicio = Date.now();
const db = await abrir({ local: LOCAL });
if (LOCAL) await aplicarMigracoes(db, { log: () => {} });
await db.query(`select set_config('gioco.skip_audit', 'on', false)`);

const FB = {};
for (const no of NOS) { process.stdout.write(`  a ler ${no}…\r`); FB[no] = await lerFirebase(no); }
console.log(`  Firebase lido (${NOS.length} nós).                    `);

const EMPRESA = idDe('empresas', 'gioco');
const LOJA = idDe('lojas', 'sb154');
const linhas = {}; // English table → [records]
const origem = {}; // English table → nº de registos que vieram do Firebase
// O Firebase é português; a base é inglesa. A tradução faz-se SÓ aqui, com o
// mesmo mapa da migração (lib/nomes-en.mjs): nome da tabela, nomes das colunas
// e os valores do vocabulário (tipos, estados, chaves de configuração).
const RESULTADOS = { ok: 'ok', aviso: 'warning', falhou: 'failed', erro: 'failed', diferenca: 'warning', referencia: 'ok', 'nova referência': 'ok' };
function add(tabela, reg) {
  const col = N.columnMap(tabela);
  const out = {};
  for (const [k, v] of Object.entries(tabela === 'empresas' ? reg : { empresa_id: EMPRESA, ...reg })) {
    if (v === undefined) continue;
    let x = N.ENUMS[`${tabela}.${k}`]?.[v] ?? N.VALUES[`${tabela}.${k}`]?.[v] ?? v;
    if (tabela === 'estado_programas' && k === 'resultado' && x != null) x = RESULTADOS[x] ?? x;
    if (tabela === 'configuracao' && k === 'chave') x = N.SETTINGS_KEYS[x] ?? x;
    out[col(k)] = x;
  }
  (linhas[N.tableEn(tabela)] ||= []).push(out);
}
const ficheiros = []; // { bucket, caminho, dataUrl, tabela, id }
function ficheiro(bucket, tabela, id, dataUrl) {
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:')) return null;
  const mime = (dataUrl.match(/^data:([^;,]+)/) || [])[1] || 'application/octet-stream';
  const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'application/pdf': 'pdf', 'image/webp': 'webp', 'image/heic': 'heic' }[mime] || 'bin';
  const pasta = tabela === 'faturas_sem_ficha' ? 'invoices_without_record' : N.tableEn(tabela);
  const caminho = `${EMPRESA}/${pasta}/${id}.${ext}`;
  ficheiros.push({ bucket: N.BUCKETS[bucket] ?? bucket, caminho, dataUrl, mime, tabela, id });
  return caminho;
}
const existe = (no, chave) => !!(FB[no] && FB[no][chave]);
const ref = (no, chave) => (chave && existe(no, chave) ? idDe(no, chave) : null);

// ============================================================ BASE
const lojaFb = FB.lojas?.sb154 || {};
add('empresas', { id: EMPRESA, nome: 'GIOCO', nif: '518717186' });
add('lojas', { id: LOJA, codigo: 'sb154', nome: lojaFb.nome || 'São Bento 154', morada: lojaFb.morada || null,
  dados: { cameras: lojaFb.cameras || null }, chave_origem: 'lojas/sb154' });
const CONFIG = {
  corte_dia_operacao_h: [5, 'Hora de corte do dia de operação: vendas fechadas antes desta hora contam para o dia anterior.'],
  debitos_fixos_especiais: [{ 'Mensalidade Abanca': { movimentos: 2, descritivos: ['MANUTENÇÃO DE CONTA', 'IMP.SELO'] } },
    'Débitos que chegam ao banco em mais de um movimento.'],
  turnos: [{ first_shift_end_hour: 15 }, 'Corte entre o 1.º e o 2.º turno (hora local).'],
};
for (const [chave, [valor, descricao]] of Object.entries(CONFIG)) add('configuracao', { id: idDe('configuracao', chave), chave, valor, descricao, chave_origem: `(codigo)/${chave}` });
for (const [k, v] of ent(FB.config)) add('configuracao', { id: idDe('config', k), chave: k, valor: v, chave_origem: `config/${k}` });

// ============================================================ PRODUTO
for (const [k, v] of ent(FB.categoriasIngredientes)) add('categorias_ingredientes', { id: idDe('categoriasIngredientes', k), codigo: k, nome: v.label || k, chave_origem: `categoriasIngredientes/${k}` });
for (const [k, v] of ent(FB.ingredientes)) {
  const id = idDe('ingredientes', k);
  add('ingredientes', { id, nome: v.nome || '(sem nome)', categoria_id: ref('categoriasIngredientes', v.categoria), unidade: v.unidade ?? null,
    bucket: v.bucket ?? null, preco_ultima_compra_eur: typeof v.precoUltimaCompra === 'number' ? v.precoUltimaCompra : null,
    data_ultima_compra: dia(v.dataUltimaCompra), fornecedor_nome: v.fornecedor ?? null, arquivado: v.arquivado === true,
    fundido_em: ref('ingredientes', v.fundidoEm), aliases: lista(v.aliases).map(String),
    dados: sem(v, ['nome', 'unidade', 'bucket', 'precoUltimaCompra', 'dataUltimaCompra', 'fornecedor', 'arquivado', 'fundidoEm', 'aliases', 'compra', 'contagem']),
    chave_origem: `ingredientes/${k}` });
  for (const tipo of ['compra', 'contagem']) if (v[tipo] && typeof v[tipo] === 'object') {
    add('ingredientes_formatos', { id: idDe('ingredientes', k, tipo), ingrediente_id: id, tipo, unidade: v[tipo].unidade ?? null,
      fator: Number.isFinite(Number(v[tipo].fator)) ? Number(v[tipo].fator) : null, chave_origem: `ingredientes/${k}/${tipo}` });
  }
}
function componentes(lst, pai, chavePai) {
  lista(lst).forEach((c, i) => add('receitas_componentes', {
    id: idDe(chavePai, 'c', i), ...pai, ordem: i,
    ingrediente_id: ref('ingredientes', c.ingredienteId), preparacao_id: ref('preparacoes', c.preparacaoId),
    quantidade: Number.isFinite(Number(c.qtd)) ? Number(c.qtd) : null, unidade: c.unidade ?? null,
    dados: sem(c, ['ingredienteId', 'preparacaoId', 'qtd', 'unidade']), chave_origem: `${chavePai}/${i}` }));
}
for (const [k, v] of ent(FB.preparacoes)) {
  const id = idDe('preparacoes', k);
  add('preparacoes', { id, codigo: v.codigo ?? null, nome: v.nome || '(sem nome)', categoria: v.categoria ?? null,
    rendimento_qtd: v.rendimento?.qtd ?? null, rendimento_unidade: v.rendimento?.unidade ?? null, custo_manual: v.custoManual === true,
    custo_manual_por_unidade: typeof v.custoManualPorUnidade === 'number' ? v.custoManualPorUnidade : null, arquivado: v.arquivado === true,
    dados: sem(v, ['codigo', 'nome', 'categoria', 'rendimento', 'custoManual', 'custoManualPorUnidade', 'arquivado', 'ingredientes']),
    criado_em: ts(v.criadoEm), chave_origem: `preparacoes/${k}` });
  componentes(v.ingredientes, { preparacao_pai_id: id }, `preparacoes/${k}/ingredientes`);
}
for (const [k, v] of ent(FB.receitas)) {
  const id = idDe('receitas', k);
  add('receitas', { id, nome: v.nome || '(sem nome)', categoria: v.categoria ?? null, pvp_cent: cent(v.pvp),
    dados: sem(v, ['nome', 'categoria', 'pvp', 'componentes']), chave_origem: `receitas/${k}` });
  componentes(v.componentes, { receita_id: id }, `receitas/${k}/componentes`);
}
for (const [k, v] of ent(FB.mapaProdutosReceitas)) add('mapa_produtos_receitas', { id: idDe('mapaProdutosReceitas', k), produto_codigo: k,
  receita_id: ref('receitas', v.receitaId), ingrediente_id: ref('ingredientes', v.ingredienteId), preparacao_id: ref('preparacoes', v.preparacaoId),
  qtd_base: Number.isFinite(Number(v.qtdBase)) ? Number(v.qtdBase) : null, ignorado: v.ignorado === true,
  dados: sem(v, ['receitaId', 'ingredienteId', 'preparacaoId', 'qtdBase', 'ignorado']), chave_origem: `mapaProdutosReceitas/${k}` });
for (const [d, v] of ent(FB.contagens)) {
  const id = idDe('contagens', d);
  add('contagens_stock', { id, loja_id: LOJA, data: dia(d), estado: v.estado === 'fechada' ? 'fechada' : 'rascunho', fechada_em: ts(v.fechadaEm),
    criado_em: ts(v.criadaEm), chave_origem: `contagens/${d}` });
  for (const [ing, it] of ent(v.itens)) add('contagens_stock_linhas', { id: idDe('contagens', d, ing), loja_id: LOJA, contagem_id: id,
    ingrediente_id: ref('ingredientes', ing), qtd_contada: it.qtdContada ?? null, unidade_contagem: it.unidadeContagem ?? null,
    qtd_base: it.qtdBase ?? null, unidade_base: it.unidadeBase ?? null, registado_em: ts(it.registadoEm), chave_origem: `contagens/${d}/itens/${ing}` });
}
for (const [k, v] of ent(FB.faltas)) add('faltas', { id: idDe('faltas', k), loja_id: LOJA, tipo: v.tipo ?? null, ref: v.refId ?? null, nome: v.nome ?? null,
  estado: v.estado ?? null, resolvido: v.resolvido === true, resolvido_em: ts(v.resolvidoEm), anulado_em: anulado(v),
  dados: sem(v, ['tipo', 'refId', 'nome', 'estado', 'resolvido', 'resolvidoEm', 'anulado', 'anuladoEm']), criado_em: ts(v.registadoEm), chave_origem: `faltas/${k}` });
for (const [ing, prods] of ent(FB.faltasMapa)) for (const [p, on] of ent(prods)) if (on) add('faltas_mapa', { id: idDe('faltasMapa', ing, p), loja_id: LOJA,
  ingrediente_id: ref('ingredientes', ing), produto_codigo: p, chave_origem: `faltasMapa/${ing}/${p}` });

// ======================================================= FORNECEDORES
const fornPorNome = {};
for (const [k, v] of ent(FB.suppliers)) {
  const id = idDe('suppliers', k);
  fornPorNome[String(v.nome || '').trim().toLowerCase()] = id;
  const cats = Array.isArray(v.categoria) ? v.categoria : v.categoria ? [v.categoria] : [];
  add('fornecedores', { id, codigo: k.startsWith('-') ? null : k, nome: v.nome || '(sem nome)', nif: v.nif || null, iban: v.iban || null, banco: v.banco || null,
    categorias: cats.map(String), aliases: lista(v.aliases).map(String), favorito: v.favorito === true,
    dados: sem(v, ['nome', 'nif', 'iban', 'banco', 'categoria', 'aliases', 'favorito']), chave_origem: `suppliers/${k}` });
}
for (const [g, itens] of ent(FB.contactos)) for (const [k, v] of ent(itens)) add('contactos', { id: idDe('contactos', g, k), grupo: g, nome: v.nome || '(sem nome)',
  categoria: v.categoria ?? null, telefone: v.telefone ?? null, email: v.email ?? null, ordem: v.ordem ?? null,
  dados: sem(v, ['nome', 'categoria', 'telefone', 'email', 'ordem']), chave_origem: `contactos/${g}/${k}` });
for (const [k, v] of ent(FB.faturasProcessadas)) {
  const id = idDe('faturasProcessadas', k);
  add('faturas', { id, fornecedor_id: ref('suppliers', v.fornecedorIdEncontrado), fornecedor_texto: v.fornecedorTexto ?? null, nif: v.nifTexto ?? null,
    data_documento: dia(v.data), prazo_pagamento: dia(v.prazoPagamento), referencia: v.referencia ?? null, montante_cent: cent(v.montante),
    ficheiro: ficheiro('faturas', 'faturas', id, FB.faturasArquivo?.[k]),
    dados: sem(v, ['fornecedorTexto', 'nifTexto', 'data', 'prazoPagamento', 'referencia', 'montante']), criado_em: ts(v.criadoEm),
    chave_origem: `faturasProcessadas/${k}` });
}
const arquivosSoltos = Object.keys(FB.faturasArquivo || {}).filter((k) => !existe('faturasProcessadas', k));
for (const k of arquivosSoltos) { // ficheiro sem a ficha: guarda-se na mesma, nada se perde
  ficheiro('faturas', 'faturas_sem_ficha', idDe('faturasArquivo', k), FB.faturasArquivo[k]);
}
for (const [k, v] of ent(FB.paymentRequests)) {
  const id = idDe('paymentRequests', k);
  const ls = lista(v.lines);
  add('pedidos_pagamento', { id, numero_referencia: v.numeroReferencia ?? null, data_pedido: dia(v.date),
    estado: ['pendente', 'concluido', 'anulado'].includes(v.status) ? v.status : 'pendente', origem: v.origem ?? null,
    pedido_por: ref('pessoas', v.criadoPorId), total_cent: ls.reduce((s, l) => s + (cent(l.montante) || 0), 0),
    anulado_em: v.status === 'anulado' ? (ts(v.anuladoEm) || ts(dia(v.date))) : null,
    dados: sem(v, ['numeroReferencia', 'date', 'status', 'origem', 'lines']), chave_origem: `paymentRequests/${k}` });
  ls.forEach((l, i) => add('pedidos_pagamento_linhas', { id: idDe('paymentRequests', k, 'l', i), pedido_id: id, linha: i,
    fornecedor_id: fornPorNome[String(l.fornecedor || '').trim().toLowerCase()] || null, descricao: l.fornecedor ?? null,
    montante_cent: cent(l.montante), prazo: dia(l.prazo), referencia: l.referencia || null, iban: l.iban || null,
    dados: sem(l, ['fornecedor', 'montante', 'prazo', 'referencia', 'iban']), chave_origem: `paymentRequests/${k}/lines/${i}` }));
}
for (const [k, v] of ent(FB.compromissosFixos)) add('compromissos_fixos', { id: idDe('compromissosFixos', k), codigo: k, nome: v.nome || k,
  valor_cent: cent(v.valor), valor_diario_cent: cent(v.valorDiario), dia: v.dia != null ? String(v.dia) : null, periodicidade: v.periodicidade ?? null,
  meses: lista(v.meses).map(Number).filter(Number.isFinite), inicio: dia(v.inicio), metodo_pagamento: v.metodoPagamento ?? null,
  valor_variavel: v.valorVariavel === true, ativo: v.ativo !== false, pessoa_id: ref('pessoas', v.pessoaId),
  dados: sem(v, ['nome', 'valor', 'valorDiario', 'dia', 'periodicidade', 'meses', 'inicio', 'metodoPagamento', 'valorVariavel', 'ativo', 'pessoaId']),
  chave_origem: `compromissosFixos/${k}` });
for (const [k, v] of ent(FB.pagamentosConcluidos)) {
  const i = k.lastIndexOf('_');
  let comp = k.slice(0, i); const periodo = k.slice(i + 1);
  let parte = null; if (comp.endsWith('~cartao')) { parte = 'cartao'; comp = comp.slice(0, -7); }
  add('pagamentos_concluidos', { id: idDe('pagamentosConcluidos', k), compromisso_id: ref('compromissosFixos', comp), periodo, parte,
    concluido_em: ts(v === true ? null : v.concluidoEm), automatico: v?.auto === true,
    anulado_em: v?.anulado === true ? (ts(v.anuladoEm) || new Date(0).toISOString()) : null,
    dados: typeof v === 'object' ? sem(v, ['concluidoEm', 'auto', 'anulado', 'anuladoEm']) : { valor: v }, chave_origem: `pagamentosConcluidos/${k}` });
}
for (const [k, v] of ent(FB.carrinho)) add('encomendas_rascunho', { id: idDe('carrinho', k), ingrediente_id: ref('ingredientes', k), dados: v, chave_origem: `carrinho/${k}` });
if (FB.encomendasConfig) add('encomendas_config', { id: idDe('encomendasConfig'), horizonte_dias: FB.encomendasConfig.horizonteDias ?? null,
  margem_pct: FB.encomendasConfig.margemPct ?? null, chave_origem: 'encomendasConfig' });
for (const [k, v] of ent(FB.comprasFisicas)) add('compras_supermercado', { id: idDe('comprasFisicas', k), loja_id: LOJA, nome: v.nome || '(sem nome)',
  loja_compra: v.loja ?? null, categoria: v.categoria ?? null, comprado: v.comprado === true, anulado_em: anulado(v),
  dados: sem(v, ['nome', 'loja', 'categoria', 'comprado']), criado_em: ts(v.adicionadoEm), chave_origem: `comprasFisicas/${k}` });

// ================================================================ BANCO
const NOMES_CONTA = { abanca: 'ABANCA', revolut: 'Revolut' };
for (const [c, v] of ent(FB.contasBancarias)) {
  const conta = idDe('contasBancarias', c);
  add('contas_bancarias', { id: conta, codigo: c, nome: NOMES_CONTA[c] || c, moeda: v.saldo?.currency || 'EUR', chave_origem: `contasBancarias/${c}` });
  for (const [k, m] of ent(v.movimentos)) {
    const bruto = v.movimentosBrutos?.[k];
    add('banco_movimentos', { id: idDe('banco', c, k), conta_id: conta, referencia: k, data_movimento: dia(m.booking_date),
      data_valor: dia(bruto?.resposta?.value_date), indicador: m.credit_debit_indicator === 'CRDT' ? 'CRDT' : 'DBIT',
      valor_cent: Math.abs(cent(m.amount) ?? 0), descritivo: m.remittance_information ?? null, saldo_apos_cent: cent(m.balance_after_transaction),
      estado_banco: bruto?.resposta?.status ?? null, resposta: bruto ?? null, resumo: m, chave_origem: `contasBancarias/${c}/movimentos/${k}` });
  }
  // movimentos que só existam na versão bruta (hoje: nenhum) também entram
  for (const [k, b] of ent(v.movimentosBrutos)) if (!v.movimentos?.[k]) {
    const r = b.resposta || {};
    add('banco_movimentos', { id: idDe('banco', c, k), conta_id: conta, referencia: k, data_movimento: dia(r.booking_date), data_valor: dia(r.value_date),
      indicador: r.credit_debit_indicator === 'CRDT' ? 'CRDT' : 'DBIT', valor_cent: Math.abs(cent(r.transaction_amount?.amount) ?? 0),
      descritivo: lista(r.remittance_information).join(' '), saldo_apos_cent: cent(r.balance_after_transaction?.amount), estado_banco: r.status ?? null,
      resposta: b, resumo: {}, chave_origem: `contasBancarias/${c}/movimentosBrutos/${k}` });
  }
  if (v.saldo) add('banco_saldos', { id: idDe('saldo', c, dia(v.saldo.atualizadoEm) || 'x'), conta_id: conta, data: dia(v.saldo.atualizadoEm),
    saldo_cent: cent(v.saldo.amount), atualizado_em_banco: ts(v.saldo.atualizadoEm), resposta: v.saldo, chave_origem: `contasBancarias/${c}/saldo@${dia(v.saldo.atualizadoEm)}` });
  if (v._estado) add('estado_programas', { id: idDe('estado', 'eb_sync', c), programa: `eb_sync_${c}`, ultima_execucao: ts(v._estado.ultimaExecucao),
    ultimo_ok: ts(v._estado.ultimaSyncOk), resultado: v._estado.integridade?.resultado ?? null, detalhe: v._estado.ultimoErro || null,
    chave_expira_em: ts(v._estado.sessaoValidaAte), dados: v._estado, chave_origem: `contasBancarias/${c}/_estado` });
}
for (const [k, v] of ent(FB.efatura?.faturas)) add('efatura_documentos', { id: idDe('efatura', k), chave: k, nif_emitente: v.TaxRegistrationNumber ?? null,
  nome_emitente: v.TaxRegistrationName ?? null, data_documento: dia(v.InvoiceDate), tipo_documento: v.InvoiceType ?? null, numero: v.InvoiceNo ?? null,
  total_cent: cent(v.GrossTotal), resposta: v, chave_origem: `efatura/faturas/${k}` });
if (FB.efatura?._estado) add('estado_programas', { id: idDe('estado', 'efatura'), programa: 'efatura', ultima_execucao: ts(FB.efatura._estado.ultimaExecucao),
  ultimo_ok: ts(FB.efatura._estado.ultimaSyncOk), dados: FB.efatura._estado, chave_origem: 'efatura/_estado' });

// ================================================================ CUSTOS
for (const [k, v] of ent(FB.classificacaoDespesas)) add('despesas', { id: idDe('classificacaoDespesas', k), codigo: k, nome: v.nome || k, criado_em: ts(v.criadoEm), chave_origem: `classificacaoDespesas/${k}` });
for (const [k, v] of ent(FB.classificacaoRegras)) add('regras_classificacao', { id: idDe('classificacaoRegras', k), padrao: v.padrao || '', rubrica: v.rubrica ?? null,
  despesa: v.despesa ?? null, origem_exemplo: v.origemExemplo ?? null, dados: sem(v, ['padrao', 'rubrica', 'despesa', 'origemExemplo', 'criadoEm']),
  criado_em: ts(v.criadoEm), chave_origem: `classificacaoRegras/${k}` });
const movId = (chave) => { const [c, ...r] = String(chave).split('~'); const ref2 = r.join('~'); return FB.contasBancarias?.[c]?.movimentos?.[ref2] ? idDe('banco', c, ref2) : null; };
for (const [k, v] of ent(FB.classificacaoMovimentos)) add('classificacao_movimentos', { id: idDe('classificacaoMovimentos', k), movimento_id: movId(k), movimento_chave: k,
  rubrica: v.rubrica ?? null, despesa: v.despesa ?? null, regra_id: ref('classificacaoRegras', v.regraId), dados: sem(v, ['rubrica', 'despesa', 'regraId', 'criadoEm']),
  criado_em: ts(v.criadoEm), chave_origem: `classificacaoMovimentos/${k}` });
for (const [mes, regs] of ent(FB.custos)) for (const [k, v] of ent(regs)) {
  if (k.startsWith('_')) { add('custos_resumos', { id: idDe('custos', mes, k), mes, dados: v, chave_origem: `custos/${mes}/${k}` }); continue; }
  add('custos', { id: idDe('custos', mes, k), mes, registo: v.id || k, origem: v.origem ?? null, data_documento: dia(v.data), valor_cent: cent(v.valor),
    rubrica: v.rubrica ?? null, despesa: v.despesa ?? null, estado_pagamento: v.pagamento?.estado ?? null, estado_validacao: v.validacao?.estado ?? null,
    valor_fonte: v.valorFonte ?? null, anulado_em: anulado(v), criado_em: ts(v.criadoEm),
    dados: sem(v, ['id', 'mesCompetencia', 'origem', 'data', 'valor', 'rubrica', 'despesa', 'valorFonte', 'anulado', 'anuladoEm', 'criadoEm']),
    chave_origem: `custos/${mes}/${k}` });
}
for (const [mes, v] of ent(FB.plAjustes)) for (const [item, e] of ent(v.exclusoes)) add('ajustes_resultados', { id: idDe('plAjustes', mes, item), mes, item,
  tipo: 'exclusao', motivo: e.motivo ?? null, dados: e, criado_em: ts(e.excluidoEm), chave_origem: `plAjustes/${mes}/exclusoes/${item}` });
for (const [k, v] of ent(FB.reconciliacaoBancaria)) {
  const chaves = [v.movimentoKey, ...lista(v.movimentoKeys)].filter(Boolean);
  add('reconciliacao_bancaria', { id: idDe('reconciliacaoBancaria', k), chave: k, conta: v.conta ?? null,
    ligado: v.ligado !== false && !!v.movimentoKey, valor_cent: cent(v.valor ?? v.valorMovimento), data_movimento: dia(v.dataMovimento),
    movimentos: [...new Set(chaves.map((m) => (v.conta && FB.contasBancarias?.[v.conta]?.movimentos?.[m] ? idDe('banco', v.conta, m) : null)).filter(Boolean))],
    dados: v, criado_em: ts(v.em), chave_origem: `reconciliacaoBancaria/${k}` });
}
for (const [k, v] of ent(FB.reconciliacaoDescartes)) add('reconciliacao_descartes', { id: idDe('reconciliacaoDescartes', k), chave: k, motivo: v.motivo ?? null,
  autor: v.autor ?? null, anulado_em: anulado(v), dados: v, criado_em: ts(v.criadoEm), chave_origem: `reconciliacaoDescartes/${k}` });
for (const [k, v] of ent(FB.reconciliacaoResolvidos)) add('reconciliacao_resolvidos', { id: idDe('reconciliacaoResolvidos', k), chave: k, razao: v.razao ?? null,
  autor: v.autor ?? null, anulado_em: anulado(v), dados: v, criado_em: ts(v.criadoEm), chave_origem: `reconciliacaoResolvidos/${k}` });

// ================================================================= CAIXA
for (const [k, v] of ent(FB.caixaMovimentos)) {
  const id = idDe('caixaMovimentos', k);
  add('caixa_movimentos', { id, loja_id: LOJA, data_hora: ts(v.dataHora), tipo: v.tipo === 'entrada' ? 'entrada' : 'saida', valor_cent: cent(v.valor) ?? 0,
    motivo: v.motivo ?? null, estado: v.estado ?? null, valor_devolvido_cent: cent(v.valorDevolvido), pessoa_id: ref('pessoas', v.pessoaId),
    pessoa_nome: v.pessoa ?? null, transferencia_id: v.transferenciaId ?? null, ficheiro_fatura: ficheiro('caixa', 'caixa_movimentos', id, FB.caixaFaturasArquivo?.[k]),
    anulado_em: anulado(v), dados: sem(v, ['dataHora', 'tipo', 'valor', 'motivo', 'estado', 'valorDevolvido', 'pessoaId', 'pessoa', 'transferenciaId']),
    criado_em: ts(v.dataHora), chave_origem: `caixaMovimentos/${k}` });
}
for (const [k, v] of ent(FB.caixaContagens)) add('caixa_contagens', { id: idDe('caixaContagens', k), loja_id: LOJA, data_hora: ts(v.dataHora), total_cent: cent(v.total) ?? 0,
  esperado_cent: cent(v.esperado), diferenca_cent: cent(v.diferenca), motivo_diferenca: v.motivoDiferenca ?? null, denominacoes: v.denominacoes || {},
  pessoa_id: ref('pessoas', v.pessoaId), pessoa_nome: v.pessoa ?? null, dados: sem(v, ['dataHora', 'total', 'esperado', 'diferenca', 'motivoDiferenca', 'denominacoes', 'pessoaId', 'pessoa']),
  criado_em: ts(v.dataHora), chave_origem: `caixaContagens/${k}` });
for (const [k, v] of ent(FB.cofreMovimentos)) add('cofre_movimentos', { id: idDe('cofreMovimentos', k), loja_id: LOJA, data_hora: ts(v.dataHora),
  tipo: v.tipo === 'entrada' ? 'entrada' : 'saida', valor_cent: cent(v.valor) ?? 0, motivo: v.motivo ?? null, pessoa_id: ref('pessoas', v.pessoaId),
  pessoa_nome: v.pessoa ?? null, transferencia_id: v.transferenciaId ?? null, anulado_em: anulado(v),
  dados: sem(v, ['dataHora', 'tipo', 'valor', 'motivo', 'pessoaId', 'pessoa', 'transferenciaId']), criado_em: ts(v.dataHora), chave_origem: `cofreMovimentos/${k}` });

// ================================================================ EQUIPA
const SENSIVEIS = ['nif', 'vencimentoBase', 'salario', 'valorHora', 'tipoContrato', 'categoria', 'categorias'];
for (const [k, v] of ent(FB.pessoas)) {
  const id = idDe('pessoas', k);
  add('pessoas', { id, nome: v.nome || '(sem nome)', funcao: v.funcao ?? null, ativo: v.ativo !== false, data_admissao: dia(v.dataAdmissao), cor: v.cor ?? null,
    dados: sem(v, ['nome', 'funcao', 'ativo', 'dataAdmissao', 'cor', ...SENSIVEIS]), chave_origem: `pessoas/${k}` });
  add('pessoas_sensivel', { id: idDe('pessoas', k, 'sensivel'), pessoa_id: id, nif: v.nif || null, vencimento_base_cent: cent(v.vencimentoBase),
    salario_cent: cent(v.salario), valor_hora_cent: cent(v.valorHora), tipo_contrato: v.tipoContrato ?? null, categoria: v.categoria ?? null,
    dados: { categorias: v.categorias ?? null }, chave_origem: `pessoas/${k}#sensivel` });
}
for (const [k, v] of ent(FB.turnos)) add('turnos', { id: idDe('turnos', k), loja_id: LOJA, data: dia(v.data || k), turno: v.turno || k.split('_')[1] || '?',
  pessoas: lista(v.pessoas).map((p) => ({ ...p, pessoa_id: ref('pessoas', p.pessoaId) })), chave_origem: `turnos/${k}` });
for (const [k, v] of ent(FB.padroes)) add('padroes_turno', { id: idDe('padroes', k), loja_id: LOJA, pessoa_id: ref('pessoas', k), semana: v, chave_origem: `padroes/${k}` });
for (const [p, fs] of ent(FB.ferias)) for (const [k, v] of ent(fs)) add('ferias', { id: idDe('ferias', p, k), pessoa_id: ref('pessoas', p), inicio: dia(v.inicio),
  fim: dia(v.fim), notas: v.notas || null, chave_origem: `ferias/${p}/${k}` });
for (const [d, v] of ent(FB.fechados)) add('dias_fechados', { id: idDe('fechados', d), loja_id: LOJA, data: dia(d), dia_todo: v.diaTodo === true,
  turnos: v.turnos || {}, motivo: v.motivo || null, chave_origem: `fechados/${d}` });
const hl = FB.horarioLoja || {};
if (hl.atual) add('horario_semana', { id: idDe('horarioLoja', 'atual'), loja_id: LOJA, tipo: 'atual', grelha: hl.atual.grid ?? null, fechado: hl.atual.fechado ?? null,
  dados: sem(hl.atual, ['grid', 'fechado']), chave_origem: 'horarioLoja/atual' });
if (hl.aprovado) add('horario_semana', { id: idDe('horarioLoja', 'aprovado'), loja_id: LOJA, tipo: 'aprovado', grelha: hl.aprovado.grid ?? null,
  fechado: hl.aprovado.fechado ?? null, dados: sem(hl.aprovado, ['grid', 'fechado']), chave_origem: 'horarioLoja/aprovado' });
for (const [k, v] of ent(hl.versoes)) add('horario_semana', { id: idDe('horarioLoja', 'versoes', k), loja_id: LOJA, tipo: 'versao', nome: v.nome ?? null,
  grelha: v.grid ?? null, fechado: v.fechado ?? null, totais: v.totais ?? null, anulado_em: ts(v.apagadaEm), criado_em: ts(v.criadoEm),
  dados: sem(v, ['nome', 'grid', 'fechado', 'totais', 'apagadaEm', 'criadoEm']), chave_origem: `horarioLoja/versoes/${k}` });
if (FB.admissoesTemplate) add('admissoes_modelo', { id: idDe('admissoesTemplate'), itens: lista(FB.admissoesTemplate.itens), chave_origem: 'admissoesTemplate' });
for (const [k, v] of ent(FB.admissoes)) add('admissoes', { id: idDe('admissoes', k), pessoa_id: ref('pessoas', v.pessoaId), data_inicio: dia(v.dataInicio),
  concluida_em: ts(v.concluidaEm), itens: v.itens || {}, anulado_em: anulado(v), dados: sem(v, ['pessoaId', 'dataInicio', 'concluidaEm', 'itens']),
  criado_em: ts(v.criadoEm), chave_origem: `admissoes/${k}` });
for (const [p, meses] of ent(FB.recibos)) for (const [mes, v] of ent(meses)) add('recibos_vencimento', { id: idDe('recibos', p, mes), pessoa_id: ref('pessoas', p),
  mes, sujeito_cent: cent(v.totais?.sujeito), nao_sujeito_cent: cent(v.totais?.naoSujeito), liquido_cent: cent(v.totais?.liquido), dados: v, chave_origem: `recibos/${p}/${mes}` });

// ================================================================== LOJA
for (const [k, v] of ent(FB.equipamentos)) add('equipamentos', { id: idDe('equipamentos', k), loja_id: LOJA, codigo: k, nome: v.nome || k, zona: v.zona ?? null,
  tipo: v.tipo ?? null, estado: v.estado ?? null, regista_temperatura: v.registaTemperatura === true, limite_min: v.limiteMin ?? null,
  limite_max: v.limiteMax ?? v.limite ?? null, ordem: v.ordem ?? null, ativo: v.ativo !== false,
  dados: sem(v, ['nome', 'zona', 'tipo', 'estado', 'registaTemperatura', 'limiteMin', 'limiteMax', 'ordem', 'ativo']), chave_origem: `equipamentos/${k}` });
for (const [eq, es] of ent(FB.equipamentosEstados)) for (const [k, v] of ent(es)) add('equipamentos_estados', { id: idDe('equipamentosEstados', eq, k), loja_id: LOJA,
  equipamento_id: ref('equipamentos', eq), de: v.de ?? null, para: v.para ?? null, quando: ts(v.quando), quem: v.quem ?? null, nota: v.nota ?? null,
  chave_origem: `equipamentosEstados/${eq}/${k}` });
for (const [k, v] of ent(FB.lojaTemperaturas)) {
  const id = idDe('lojaTemperaturas', k);
  add('temperaturas', { id, loja_id: LOJA, data_hora: ts(v.dataHora), equipamento_id: ref('equipamentos', v.equipamento), temperatura: v.temperatura ?? null,
    pessoa_id: ref('pessoas', v.pessoaId), pessoa_nome: v.pessoa ?? null, foto: ficheiro('loja', 'temperaturas', id, FB.lojaTemperaturasFotos?.[k]),
    dados: sem(v, ['dataHora', 'temperatura', 'pessoaId', 'pessoa']), criado_em: ts(v.dataHora), chave_origem: `lojaTemperaturas/${k}` });
}
for (const [k, v] of ent(FB.lojaChecklistTemplates)) add('checklists_modelo', { id: idDe('lojaChecklistTemplates', k), loja_id: LOJA, tipo: k, itens: lista(v),
  chave_origem: `lojaChecklistTemplates/${k}` });
for (const [k, v] of ent(FB.lojaChecklistRegistos)) add('checklists_registos', { id: idDe('lojaChecklistRegistos', k), loja_id: LOJA, data: dia(v.data || v.dataHora),
  tipo: v.tipo ?? null, dados: v, chave_origem: `lojaChecklistRegistos/${k}` });
for (const [k, v] of ent(FB.lojaPedidos)) add('pedidos_loja', { id: idDe('lojaPedidos', k), loja_id: LOJA, data_hora: ts(v.dataHora), descricao: v.descricao ?? null,
  categoria: v.categoria ?? null, prioridade: v.prioridade ?? null, zona: v.zona ?? null, estado: v.estado ?? null, pessoa_id: ref('pessoas', v.pessoaId),
  pessoa_nome: v.pessoa ?? null, evento_id: ref('eventos', v.eventoId),
  dados: sem(v, ['dataHora', 'descricao', 'categoria', 'prioridade', 'zona', 'estado', 'pessoaId', 'pessoa']), criado_em: ts(v.dataHora), chave_origem: `lojaPedidos/${k}` });
for (const [k, v] of ent(FB.notificacoes)) add('notificacoes', { id: idDe('notificacoes', k), tipo: v.tipo ?? null, titulo: v.titulo ?? null, descricao: v.descricao ?? null,
  link: v.link ?? null, lida: v.lida === true, dados: sem(v, ['tipo', 'titulo', 'descricao', 'link', 'lida', 'criadoEm']), criado_em: ts(v.criadoEm), chave_origem: `notificacoes/${k}` });
for (const [k, v] of ent(FB.eventos)) add('eventos', { id: idDe('eventos', k), titulo: v.titulo || '(sem título)', data: dia(v.data) || '1970-01-01',
  dia_inteiro: v.diaInteiro === true, hora_inicio: hora(v.horaInicio), hora_fim: hora(v.horaFim), categoria: v.categoria ?? null, notas: v.notas ?? null,
  comunicado: v.comunicado ?? null, origem: v.origem ?? null, anulado_em: anulado(v), criado_em: ts(v.criadoEm),
  dados: sem(v, ['titulo', 'data', 'diaInteiro', 'horaInicio', 'horaFim', 'categoria', 'notas', 'comunicado', 'origem', 'anulado', 'anuladoEm', 'criadoEm']),
  chave_origem: `eventos/${k}` });
for (const disp of ['ac', 'sonos']) {
  const d = lojaFb[disp] || {};
  for (const [k, v] of ent(d.comandos)) add('dispositivos_comandos', { id: idDe('lojas/sb154', disp, 'comandos', k), loja_id: LOJA, dispositivo: disp,
    tipo: v.tipo ?? null, valor: v.valor === undefined ? null : v.valor, pedido_em: ts(v.pedidoEm), estado: v.estado ?? null, executado_em: ts(v.executadoEm),
    erro: v.erro ?? null, dados: sem(v, ['tipo', 'valor', 'pedidoEm', 'estado', 'executadoEm', 'erro']), criado_em: ts(v.pedidoEm),
    chave_origem: `lojas/sb154/${disp}/comandos/${k}` });
  for (const [parte, v] of ent(d)) {
    if (parte === 'comandos') continue;
    if (parte === 'diario') { for (const [dd, x] of ent(v)) add('dispositivos_estado', { id: idDe('lojas/sb154', disp, 'diario', dd), loja_id: LOJA, dispositivo: disp, parte: `diario/${dd}`, dados: x, chave_origem: `lojas/sb154/${disp}/diario/${dd}` }); continue; }
    add('dispositivos_estado', { id: idDe('lojas/sb154', disp, parte), loja_id: LOJA, dispositivo: disp, parte, dados: { value: v }, chave_origem: `lojas/sb154/${disp}/${parte}` });
  }
}
const tla = FB.testeLojaApp || {};
// PINs: o Firebase só tem SHA-256("pessoa:PIN"), que para 6 dígitos se adivinha em
// segundos. No Supabase vão para loja_pins em bcrypt (feito na base, abaixo) e o
// SHA-256 nunca fica guardado em tabela nenhuma.
const pinsFb = ent(tla.pins).filter(([, v]) => v && /^[0-9a-f]{64}$/.test(v.hash || ''))
  .map(([k, v]) => ({ id: idDe('testeLojaApp', 'pins', k), pessoa: ref('pessoas', k), sha: v.hash, definido_em: ts(v.criadoEm), chave_origem: `testeLojaApp/pins/${k}` }));
for (const [k, v] of ent(tla.equipamentos)) add('loja_app_teste', { id: idDe('testeLojaApp', 'equipamentos', k), loja_id: LOJA, tipo: 'equipamento', dados: v, chave_origem: `testeLojaApp/equipamentos/${k}` });
for (const [d, grupos] of ent(tla.registos)) for (const [g, itens] of ent(grupos)) for (const [k, v] of ent(itens)) {
  const id = idDe('testeLojaApp', 'registos', d, g, k);
  add('loja_app_teste', { id, loja_id: LOJA, tipo: g, dia: dia(d), dados: v, ficheiro: ficheiro('loja', 'loja_app_teste', id, tla.fotos?.[k]),
    chave_origem: `testeLojaApp/registos/${d}/${g}/${k}` });
}
for (const [k, v] of ent(tla.fotos)) { // fotos sem registo correspondente
  const temRegisto = ent(tla.registos).some(([, gs]) => ent(gs).some(([, its]) => its && its[k]));
  if (!temRegisto) { const id = idDe('testeLojaApp', 'fotos', k); add('loja_app_teste', { id, loja_id: LOJA, tipo: 'foto', dados: {}, ficheiro: ficheiro('loja', 'loja_app_teste', id, v), chave_origem: `testeLojaApp/fotos/${k}` }); }
}

// ================================================================= MARCA
const soc = FB.social || {}; const ig = soc.instagram || {};
if (ig.perfil) add('social_perfil', { id: idDe('social', 'instagram', 'perfil'), dados: ig.perfil, chave_origem: 'social/instagram/perfil' });
for (const [d, v] of ent(ig.diario)) add('social_metricas_diarias', { id: idDe('social', 'instagram', 'diario', d), dia: dia(d), dados: v, chave_origem: `social/instagram/diario/${d}` });
for (const [k, v] of ent(ig.posts)) add('social_posts', { id: idDe('social', 'instagram', 'posts', k), post_id: k, data_hora: ts(v.dataHora), dados: v, chave_origem: `social/instagram/posts/${k}` });
if (ig.meta) add('estado_programas', { id: idDe('estado', 'ig_sync'), programa: 'ig_sync', ultima_execucao: ts(ig.meta.ultimaSync), resultado: ig.meta.estado ?? null,
  detalhe: ig.meta.erro || null, dados: ig.meta, chave_origem: 'social/instagram/meta' });
for (const [k, v] of ent(soc.calendario)) add('social_calendario', { id: idDe('social', 'calendario', k), data: dia(v.data), hora: v.hora ?? null, estado: v.estado ?? null,
  dados: v, criado_em: ts(v.criadoEm), chave_origem: `social/calendario/${k}` });
for (const [k, v] of ent(soc.config?.pilares)) add('social_config', { id: idDe('social', 'config', 'pilares', k), tipo: 'pilar', anulado_em: v.ativo === false ? ts(v.atualizadoEm) : null, dados: v, chave_origem: `social/config/pilares/${k}` });
for (const [d, slots] of ent(soc.config?.grelha)) for (const [k, v] of ent(slots)) add('social_config', { id: idDe('social', 'config', 'grelha', d, k), tipo: 'slot', dados: { diaSemana: d, ...v }, chave_origem: `social/config/grelha/${d}/${k}` });
for (const [k, v] of ent(soc.config?.migracoes)) add('social_config', { id: idDe('social', 'config', 'migracoes', k), tipo: 'migracao', dados: { nome: k, ...v }, chave_origem: `social/config/migracoes/${k}` });

// =============================================================== PESSOAL
for (const [k, v] of ent(FB.projetos)) add('pessoal_projetos', { id: idDe('projetos', k), nome: v.nome || '(sem nome)', estado: v.estado ?? null, prazo: dia(v.prazo),
  ordem: v.ordem ?? null, ultimo_avanco_em: ts(v.ultimoAvancoEm), contexto: v.contexto ?? null, anulado_em: anulado(v), criado_em: ts(v.criadoEm),
  dados: sem(v, ['nome', 'estado', 'prazo', 'ordem', 'ultimoAvancoEm', 'contexto', 'anulado', 'anuladoEm', 'criadoEm']), chave_origem: `projetos/${k}` });
for (const [k, v] of ent(FB.obrigacoes)) add('pessoal_obrigacoes', { id: idDe('obrigacoes', k), titulo: v.titulo || '(sem título)', projeto_id: ref('projetos', v.projetoId),
  ordem: v.ordem ?? null, duracao_prevista: v.duracaoPrevista ?? null, prazo: dia(v.prazo), estado: v.estado ?? null, concluida_em: ts(v.concluidaEm),
  local: v.local ?? null, depende_de: lista(v.dependeDe).map((d) => ref('obrigacoes', d)).filter(Boolean), origem: v.origem ?? null,
  anulado_em: anulado(v), criado_em: ts(v.criadoEm),
  dados: sem(v, ['titulo', 'projetoId', 'ordem', 'duracaoPrevista', 'prazo', 'estado', 'concluidaEm', 'local', 'dependeDe', 'origem', 'anulado', 'anuladoEm', 'criadoEm']),
  chave_origem: `obrigacoes/${k}` });
for (const [k, v] of ent(FB.mrnLocais)) add('pessoal_locais', { id: idDe('mrnLocais', k), nome: v.nome || k, lat: v.lat ?? null, lng: v.lng ?? null, raio: v.raio ?? null,
  local: v.local ?? null, anulado_em: anulado(v), criado_em: ts(v.criadoEm), chave_origem: `mrnLocais/${k}` });
for (const [k, v] of ent(FB.obrigacoesVistas)) add('pessoal_vistas', { id: idDe('obrigacoesVistas', k), vista: k, dados: v, chave_origem: `obrigacoesVistas/${k}` });
for (const [k, v] of ent(FB.tasks)) add('pessoal_tarefas', { id: idDe('tasks', k), texto: v.texto || '', concluida: v.concluida === true, concluida_em: ts(v.completedAt),
  dados: sem(v, ['texto', 'concluida', 'completedAt', 'createdAt']), criado_em: ts(v.createdAt), chave_origem: `tasks/${k}` });
for (const [k, v] of ent(FB.todayPicks)) add('pessoal_picks', { id: idDe('todayPicks', k), tipo: 'pick', dados: { chave: k, ...v }, chave_origem: `todayPicks/${k}` });
for (const [k, v] of ent(FB.tarefasUi?.snoozed)) add('pessoal_picks', { id: idDe('tarefasUi', 'snoozed', k), tipo: 'adiado', dados: { chave: k, ...v }, chave_origem: `tarefasUi/snoozed/${k}` });
for (const [k, v] of ent(FB.uiState)) add('pessoal_picks', { id: idDe('uiState', k), tipo: 'ui', dados: { chave: k, valor: v }, chave_origem: `uiState/${k}` });

// ================================================================ VENDAS
for (const [k, v] of ent(FB.vendas?.catalogo)) add('produtos', { id: idDe('vendas/catalogo', k), codigo: k, descricao: v.desc ?? null, categoria: v.categoria ?? null,
  subcategoria: v.subcategoria ?? null, receita_id: ref('receitas', v.receitaId), dados: sem(v, ['desc', 'categoria', 'subcategoria']), chave_origem: `vendas/catalogo/${k}` });
const importacoes = {};
for (const [mes, dias] of ent(FB.vendasDiario)) for (const [d, v] of ent(dias)) {
  const r = v.resumo || {};
  const imp = r.ficheiro ? (importacoes[r.ficheiro] ||= { id: idDe('saft', r.ficheiro), ficheiro: r.ficheiro, importado_em: ts(r.importadoEm), dias: [], docs: 0, total: 0 }) : null;
  if (imp) { imp.dias.push(d); imp.docs += Object.keys(v.documentos || {}).length; imp.total += Object.values(v.documentos || {}).reduce((s, x) => s + (cent(x) || 0), 0); }
  add('vendas_dias', { id: idDe('vendasDiario', mes, d), loja_id: LOJA, dia_operacao: dia(d), total_cent: cent(r.bruto) ?? 0, liquido_cent: cent(r.liquido),
    documentos: r.docs ?? null, ficheiro: r.ficheiro ?? null, importado_em: ts(r.importadoEm), resumo: sem(v, ['documentos']), chave_origem: `vendasDiario/${mes}/${d}` });
  for (const [nk, valor] of ent(v.documentos)) {
    const i = nk.lastIndexOf('_'); const numero = i > 0 ? `${nk.slice(0, i)}/${nk.slice(i + 1)}` : nk;
    add('vendas_documentos', { id: idDe('vendas_documentos', numero), loja_id: LOJA, numero, tipo_documento: numero.split(' ')[0] || null, dia_operacao: dia(d),
      total_cent: cent(valor) ?? 0, saft_importacao_id: imp?.id ?? null, dados: { chave_firebase: nk }, chave_origem: `vendasDiario/${mes}/${d}/documentos/${nk}` });
  }
}
for (const imp of Object.values(importacoes)) {
  const ds = imp.dias.sort();
  add('saft_importacoes', { id: imp.id, loja_id: LOJA, ficheiro: imp.ficheiro, origem: 'firebase', importado_em: imp.importado_em, dia_inicio: ds[0], dia_fim: ds.at(-1),
    documentos: imp.docs, total_cent: imp.total, dados: { nota: 'Reconstruída na cópia do Firebase: dias cujo último ficheiro importado foi este.' }, chave_origem: `saft/${imp.ficheiro}` });
}
for (const [d, v] of ent(FB.contextoDiario)) add('contexto_diario', { id: idDe('contextoDiario', d), loja_id: LOJA, dia: dia(d), dados: v, chave_origem: `contextoDiario/${d}` });

// Documentos repetidos (o mesmo talão em dois dias) — contam-se para o relatório.
const docsVistos = {}; const docsRepetidos = [];
for (const r of linhas.sales_documents || []) { if (docsVistos[r.id]) docsRepetidos.push(`${r.number} (${docsVistos[r.id]} e ${r.business_day})`); docsVistos[r.id] = r.business_day; }

// ============================================================ ficheiros
const ficheirosResultado = { enviados: 0, jaExistiam: 0, falhados: [], bytes: 0 };
if (!LOCAL) {
  console.log(`  a enviar ${ficheiros.length} ficheiros para o Storage…`);
  const enviar = async (f) => {
    const [, b64] = f.dataUrl.split(',', 2);
    const corpo = Buffer.from(b64, 'base64');
    for (let t = 1; ; t++) {
      const r = await fetch(`${env.SUPABASE_URL}/storage/v1/object/${f.bucket}/${f.caminho}`, {
        method: 'POST', body: corpo,
        headers: { apikey: env.SUPABASE_SECRET_KEY, Authorization: `Bearer ${env.SUPABASE_SECRET_KEY}`, 'Content-Type': f.mime, 'x-upsert': 'false' },
      });
      if (r.ok) { ficheirosResultado.enviados++; ficheirosResultado.bytes += corpo.length; return; }
      const txt = await r.text();
      if (r.status === 409 || /already exists|Duplicate/i.test(txt)) { ficheirosResultado.jaExistiam++; return; }
      if (t >= 3) { ficheirosResultado.falhados.push(`${f.caminho}: HTTP ${r.status} ${txt.slice(0, 120)}`); return; }
      await new Promise((ok) => setTimeout(ok, 1500 * t));
    }
  };
  const fila = [...ficheiros];
  await Promise.all(Array.from({ length: 4 }, async () => { while (fila.length) await enviar(fila.shift()); }));
}

// ======================================================= gravar no Supabase
const ORDEM = ['empresas', 'lojas', 'configuracao', 'estado_programas', 'pessoas', 'pessoas_sensivel', 'categorias_ingredientes', 'ingredientes',
  'ingredientes_formatos', 'preparacoes', 'receitas', 'receitas_componentes', 'mapa_produtos_receitas', 'contagens_stock', 'contagens_stock_linhas',
  'faltas', 'faltas_mapa', 'fornecedores', 'contactos', 'faturas', 'pedidos_pagamento', 'pedidos_pagamento_linhas', 'compromissos_fixos',
  'pagamentos_concluidos', 'encomendas_rascunho', 'encomendas_config', 'compras_supermercado', 'contas_bancarias', 'banco_movimentos', 'banco_saldos',
  'efatura_documentos', 'despesas', 'regras_classificacao', 'classificacao_movimentos', 'custos', 'custos_resumos', 'ajustes_resultados',
  'reconciliacao_bancaria', 'reconciliacao_descartes', 'reconciliacao_resolvidos', 'caixa_movimentos', 'caixa_contagens', 'cofre_movimentos',
  'turnos', 'padroes_turno', 'ferias', 'dias_fechados', 'horario_semana', 'admissoes_modelo', 'admissoes', 'recibos_vencimento', 'equipamentos',
  'equipamentos_estados', 'temperaturas', 'checklists_modelo', 'checklists_registos', 'eventos', 'pedidos_loja', 'notificacoes',
  'dispositivos_comandos', 'dispositivos_estado', 'loja_app_teste', 'social_perfil', 'social_metricas_diarias', 'social_posts', 'social_calendario',
  'social_config', 'pessoal_projetos', 'pessoal_obrigacoes', 'pessoal_locais', 'pessoal_vistas', 'pessoal_tarefas', 'pessoal_picks', 'produtos',
  'saft_importacoes', 'vendas_dias', 'vendas_documentos', 'contexto_diario'].map(N.tableEn);
for (const t of Object.keys(linhas)) if (!ORDEM.includes(t)) throw new Error(`Tabela sem ordem de gravação: ${t}`);

const tipos = {};
for (const r of (await db.query(`select table_name, column_name, data_type from information_schema.columns where table_schema = 'public'`)).rows) (tipos[r.table_name] ||= {})[r.column_name] = r.data_type;

const gravacao = {};
await db.query('begin');
try {
  for (const t of ORDEM) {
    const regs = linhas[t] || [];
    origem[t] = regs.length;
    if (!regs.length) continue;
    // o mesmo id duas vezes (ex.: talão repetido): fica o último
    const porId = new Map(regs.map((r) => [r.id, r]));
    const unicos = [...porId.values()];
    const cols = [...new Set(unicos.flatMap((r) => Object.keys(r)))].filter((c) => tipos[t]?.[c]);
    let alterados = 0;
    for (let i = 0; i < unicos.length; i += 200) {
      const lote = unicos.slice(i, i + 200);
      const params = []; const valores = [];
      for (const r of lote) {
        valores.push(`(${cols.map((c) => {
          let v = r[c] === undefined ? null : r[c];
          if (tipos[t][c] === 'jsonb' && v !== null) v = JSON.stringify(v);
          if (c === 'created_at' && v === null) return 'default';
          params.push(v); return `$${params.length}`;
        }).join(',')})`);
      }
      const atualizar = cols.filter((c) => c !== 'id' && c !== 'created_at');
      const sql = `insert into public.${t} as x (${cols.join(',')}) values ${valores.join(',')}
        on conflict (id) do update set ${atualizar.map((c) => `${c} = excluded.${c}`).join(', ')}
        where (${atualizar.map((c) => `x.${c}`).join(',')}) is distinct from (${atualizar.map((c) => `excluded.${c}`).join(',')})
        returning id`;
      const r = await db.query(sql, params);
      alterados += r.rows.length;
    }
    gravacao[t] = { unicos: unicos.length, alterados };
    process.stdout.write(`  ${t}: ${unicos.length} registos (${alterados} novos ou alterados)                 \n`);
  }
  // PINs da loja em bcrypt. Um PIN que já lá está e continua certo não se refaz
  // (o bcrypt tem sal aleatório: refazer dava sempre "alterado").
  let pinsAlterados = 0;
  for (const p of pinsFb) {
    if (!p.pessoa) continue;
    const r = await db.query(`insert into public.store_pins as x (id, company_id, person_id, pin_hash, set_at, source_key)
      values ($1, $2, $3, extensions.crypt($4, extensions.gen_salt('bf', 10)), $5, $6)
      on conflict (id) do update set pin_hash = excluded.pin_hash, set_at = excluded.set_at, voided_at = null
      where extensions.crypt($4, x.pin_hash) <> x.pin_hash or x.voided_at is not null returning id`,
      [p.id, EMPRESA, p.pessoa, p.sha, p.definido_em, p.chave_origem]);
    pinsAlterados += r.rows.length;
  }
  // Os PINs que a primeira cópia (passo 2) pôs em loja_app_teste com o SHA-256:
  // limpa-se o hash e anula-se o registo (apagar está proibido). Sem auditoria
  // nesta limpeza, para o SHA-256 não ficar copiado no "antes" da auditoria.
  const limpos = await db.query(`update public.store_app_test set data = '{}'::jsonb, voided_at = coalesce(voided_at, now())
    where company_id = $1 and type = 'pin' and data <> '{}'::jsonb returning id`, [EMPRESA]);
  gravacao.store_pins = { unicos: pinsFb.length, alterados: pinsAlterados, limpos_em_loja_app_teste: limpos.rows.length };
  process.stdout.write(`  store_pins: ${pinsFb.length} PINs em bcrypt (${pinsAlterados} novos ou alterados; ${limpos.rows.length} cópias antigas limpas)\n`);

  // um único registo na auditoria a resumir a importação
  await db.query(`select set_config('gioco.skip_audit', 'off', false)`);
  await db.query(`insert into audit_log (company_id, table_name, action, new_values) values ($1, 'firebase_import', 'INSERT', $2)`,
    [EMPRESA, JSON.stringify({ at: new Date().toISOString(), records: gravacao })]);
  await db.query('commit');
} catch (e) {
  await db.query('rollback');
  throw e;
}

// ===================================================== contagem e conferência
const contagem = [];
for (const t of ORDEM) {
  const ids = [...new Set((linhas[t] || []).map((r) => r.id))];
  if (!ids.length && !origem[t]) continue;
  const r = await db.query(`select count(*)::int as n from public.${t} where id = any($1::uuid[])`, [ids]);
  contagem.push({ tabela: t, firebase: origem[t] || 0, unicos: ids.length, supabase: r.rows[0].n });
}

const eur = (c) => (c == null ? '—' : (c / 100).toLocaleString('pt-PT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €');
const mesLisboa = (iso) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Lisbon', year: 'numeric', month: '2-digit' }).format(new Date(iso)).slice(0, 7);
const conferencia = []; // { area, mes, item, firebase, supabase }
const somar = (obj, mes, item, v) => { const k = `${mes}|${item}`; obj[k] = (obj[k] || 0) + v; };

// Vendas: o total do mês que o Firebase guarda (vendas/{mês}/resumo.bruto) e a soma dos talões
const fbV = {}; for (const [mes, v] of ent(FB.vendas)) if (mes !== 'catalogo' && v?.resumo) somar(fbV, mes, 'total do mês', cent(v.resumo.bruto) || 0);
const fbVdoc = {}; for (const [mes, dias] of ent(FB.vendasDiario)) for (const [, v] of ent(dias)) for (const [, x] of ent(v.documentos)) somar(fbVdoc, mes, 'soma dos talões', cent(x) || 0);
const sbV = {}; for (const r of (await db.query('select month, total_cents from sales_by_month where company_id = $1', [EMPRESA])).rows) { somar(sbV, r.month, 'total do mês', Number(r.total_cents)); somar(sbV, r.month, 'soma dos talões', Number(r.total_cents)); }
for (const k of new Set([...Object.keys(fbV), ...Object.keys(fbVdoc), ...Object.keys(sbV)])) {
  const [mes, item] = k.split('|');
  conferencia.push({ area: 'Vendas', mes, item, firebase: (item === 'total do mês' ? fbV : fbVdoc)[k] ?? null, supabase: sbV[k] ?? null });
}
// Caixa (e cofre)
const fbC = {};
for (const [, v] of ent(FB.caixaMovimentos)) if (ts(v.dataHora) && v.anulado !== true) somar(fbC, mesLisboa(v.dataHora), `caixa ${v.tipo === 'entrada' ? 'entradas' : 'saídas'}`, cent(v.valor) || 0);
for (const [, v] of ent(FB.cofreMovimentos)) if (ts(v.dataHora) && v.anulado !== true) somar(fbC, mesLisboa(v.dataHora), `cofre ${v.tipo === 'entrada' ? 'entradas' : 'saídas'}`, cent(v.valor) || 0);
const sbC = {};
for (const r of (await db.query('select month, in_cents, out_cents from cash_by_month where company_id = $1', [EMPRESA])).rows) { somar(sbC, r.month, 'caixa entradas', Number(r.in_cents)); somar(sbC, r.month, 'caixa saídas', Number(r.out_cents)); }
for (const r of (await db.query(`select to_char(occurred_at at time zone 'Europe/Lisbon', 'YYYY-MM') as mes, type as tipo, sum(amount_cents)::bigint as s from safe_transactions where company_id = $1 and voided_at is null and occurred_at is not null group by 1, 2`, [EMPRESA])).rows)
  somar(sbC, r.mes, `cofre ${r.tipo === 'in' ? 'entradas' : 'saídas'}`, Number(r.s));
for (const k of new Set([...Object.keys(fbC), ...Object.keys(sbC)])) { const [mes, item] = k.split('|'); conferencia.push({ area: 'Caixa', mes, item, firebase: fbC[k] ?? null, supabase: sbC[k] ?? null }); }
// Banco
const fbB = {};
for (const [c, v] of ent(FB.contasBancarias)) for (const [, m] of ent(v.movimentos)) if (dia(m.booking_date)) somar(fbB, m.booking_date.slice(0, 7), `${NOMES_CONTA[c] || c} ${m.credit_debit_indicator === 'CRDT' ? 'créditos' : 'débitos'}`, Math.abs(cent(m.amount) || 0));
const sbB = {};
for (const r of (await db.query('select account_code, month, credits_cents, debits_cents from bank_by_month where company_id = $1', [EMPRESA])).rows) {
  somar(sbB, r.month, `${NOMES_CONTA[r.account_code] || r.account_code} créditos`, Number(r.credits_cents)); somar(sbB, r.month, `${NOMES_CONTA[r.account_code] || r.account_code} débitos`, Number(r.debits_cents));
}
for (const k of new Set([...Object.keys(fbB), ...Object.keys(sbB)])) { const [mes, item] = k.split('|'); if ((fbB[k] || 0) === 0 && (sbB[k] || 0) === 0) continue; conferencia.push({ area: 'Banco', mes, item, firebase: fbB[k] ?? null, supabase: sbB[k] ?? null }); }
// Custos
const fbK = {};
for (const [mes, regs] of ent(FB.custos)) for (const [k, v] of ent(regs)) if (!k.startsWith('_') && v.anulado !== true) somar(fbK, mes, v.rubrica || 'uncategorized', cent(v.valor) || 0);
const sbK = {};
for (const r of (await db.query('select month, pnl_category, total_cents from costs_by_month where company_id = $1', [EMPRESA])).rows) somar(sbK, r.month, r.pnl_category, Number(r.total_cents));
for (const k of new Set([...Object.keys(fbK), ...Object.keys(sbK)])) { const [mes, item] = k.split('|'); conferencia.push({ area: 'Custos', mes, item, firebase: fbK[k] ?? null, supabase: sbK[k] ?? null }); }
conferencia.sort((a, b) => a.area.localeCompare(b.area) || a.mes.localeCompare(b.mes) || a.item.localeCompare(b.item));
const naoBate = conferencia.filter((c) => (c.firebase ?? 0) !== (c.supabase ?? 0));

// ================================================================ tamanho
const tam = {};
tam.base = Number((await db.query('select pg_database_size(current_database()) as b')).rows[0].b);
tam.tabelas = (await db.query(`select relname as tabela, pg_total_relation_size(c.oid)::bigint as b from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r' order by 2 desc limit 8`)).rows;
if (!LOCAL) {
  const r = await db.query(`select bucket_id, count(*)::int as n, coalesce(sum((metadata ->> 'size')::bigint), 0)::bigint as b from storage.objects group by 1`);
  tam.ficheiros = r.rows; tam.ficheirosTotal = r.rows.reduce((s, x) => s + Number(x.b), 0);
} else { tam.ficheiros = []; tam.ficheirosTotal = ficheiros.reduce((s, f) => s + Math.floor(f.dataUrl.length * 3 / 4), 0); }
await db.close();

// =============================================================== relatório
// Limites do plano grátis do Supabase. Conferidos em supabase.com/pricing a
// 09/12/2026 (ver o relatório ao Manel); se mudarem, actualizar aqui.
const LIMITES = { base: 500 * 1024 * 1024, ficheiros: 1024 * 1024 * 1024, ficheiroMax: 50 * 1024 * 1024 };
const mb = (b) => (b / 1024 / 1024).toLocaleString('pt-PT', { maximumFractionDigits: 1 }) + ' MB';
const pct = (a, b) => ((100 * a) / b).toLocaleString('pt-PT', { maximumFractionDigits: 1 }) + ' %';
const maiorFicheiro = Math.max(0, ...ficheiros.map((f) => Math.floor(f.dataUrl.length * 3 / 4)));
const quando = new Date();
const nosLidos = NOS.filter((n) => FB[n] !== null && FB[n] !== undefined);
const L2 = [];
L2.push(`# Cópia Firebase → Supabase — relatório`, '', `Data: ${quando.toLocaleString('pt-PT', { timeZone: 'Europe/Lisbon' })} · destino: ${LOCAL ? 'base de ensaio local' : 'Supabase'} · duração: ${Math.round((Date.now() - inicio) / 1000)} s`, '');
L2.push(`## Conferência ao cêntimo`, '', naoBate.length ? `**NÃO BATE em ${naoBate.length} de ${conferencia.length} linhas.**` : `**Bate tudo: ${conferencia.length} de ${conferencia.length} linhas iguais ao cêntimo.**`, '');
L2.push('| Área | Mês | O quê | Firebase | Supabase | Diferença |', '|---|---|---|---:|---:|---:|');
for (const c of conferencia) L2.push(`| ${c.area} | ${c.mes} | ${c.item} | ${eur(c.firebase)} | ${eur(c.supabase)} | ${(c.firebase ?? 0) === (c.supabase ?? 0) ? '✓' : '**' + eur((c.supabase ?? 0) - (c.firebase ?? 0)) + '**'} |`);
L2.push('', `## Registos por tabela`, '', '| Tabela | No Firebase | Únicos | No Supabase |', '|---|---:|---:|---:|');
for (const c of contagem) L2.push(`| ${c.tabela} | ${c.firebase} | ${c.unicos} | ${c.supabase}${c.supabase === c.unicos ? '' : ' ✗'} |`);
L2.push('', `Talões que aparecem em mais de um dia no Firebase: ${docsRepetidos.length ? docsRepetidos.join('; ') : 'nenhum'}.`);
L2.push('', `## Ficheiros`, '', `${ficheiros.length} ficheiros (faturas, talões da caixa, fotos de temperaturas, app de teste).`,
  LOCAL ? 'Ensaio local: não enviados.' : `Enviados agora: ${ficheirosResultado.enviados} · já lá estavam: ${ficheirosResultado.jaExistiam} · falharam: ${ficheirosResultado.falhados.length}`,
  ...ficheirosResultado.falhados.map((f) => `- ${f}`), `Ficheiros de faturas sem ficha de fatura no Firebase (guardados na mesma): ${arquivosSoltos.length}.`);
L2.push('', `## Tamanho face ao plano grátis`, '', '| | Usado | Limite grátis | % |', '|---|---:|---:|---:|',
  `| Base de dados | ${mb(tam.base)} | ${mb(LIMITES.base)} | ${pct(tam.base, LIMITES.base)} |`,
  `| Ficheiros (Storage) | ${mb(tam.ficheirosTotal)} | ${mb(LIMITES.ficheiros)} | ${pct(tam.ficheirosTotal, LIMITES.ficheiros)} |`,
  `| Maior ficheiro | ${mb(maiorFicheiro)} | ${mb(LIMITES.ficheiroMax)} | ${pct(maiorFicheiro, LIMITES.ficheiroMax)} |`, '',
  'Tabelas maiores: ' + tam.tabelas.map((t) => `${t.tabela} ${mb(Number(t.b))}`).join(' · '));
const naoTratados = nosLidos.filter((n) => !['admissoes', 'admissoesTemplate', 'caixaContagens', 'caixaFaturasArquivo', 'caixaMovimentos', 'carrinho', 'categoriasIngredientes', 'classificacaoDespesas', 'classificacaoMovimentos', 'classificacaoRegras', 'cofreMovimentos', 'comprasFisicas', 'compromissosFixos', 'config', 'contactos', 'contagens', 'contasBancarias', 'contextoDiario', 'custos', 'efatura', 'encomendasConfig', 'equipamentos', 'equipamentosEstados', 'eventos', 'faltas', 'faltasMapa', 'faturasArquivo', 'faturasProcessadas', 'fechados', 'ferias', 'horarioLoja', 'ingredientes', 'lojaChecklistRegistos', 'lojaChecklistTemplates', 'lojaPedidos', 'lojaTemperaturas', 'lojaTemperaturasFotos', 'lojas', 'mapaProdutosReceitas', 'mrnLocais', 'notificacoes', 'obrigacoes', 'obrigacoesVistas', 'padroes', 'pagamentosConcluidos', 'paymentRequests', 'pessoas', 'plAjustes', 'preparacoes', 'projetos', 'receitas', 'recibos', 'reconciliacaoBancaria', 'reconciliacaoDescartes', 'reconciliacaoResolvidos', 'social', 'suppliers', 'tarefasUi', 'tasks', 'testeLojaApp', 'todayPicks', 'turnos', 'uiState', 'vendas', 'vendasDiario'].includes(n));
L2.push('', `## Nós do Firebase`, '', `Lidos ${nosLidos.length} nós com dados. Sem tratamento: ${naoTratados.length ? naoTratados.join(', ') : 'nenhum'}.`);

mkdirSync(PASTA_RELATORIOS, { recursive: true });
const ficheiroRel = join(PASTA_RELATORIOS, `copia-${quando.toISOString().slice(0, 19).replace(/[:T]/g, '-')}${LOCAL ? '-ensaio' : ''}.md`);
writeFileSync(ficheiroRel, L2.join('\n') + '\n');
console.log(`\nConferência: ${naoBate.length ? `NÃO BATE em ${naoBate.length} de ${conferencia.length} linhas` : `bate tudo (${conferencia.length} linhas)`}.`);
console.log(`Registos: ${contagem.filter((c) => c.supabase !== c.unicos).length ? 'HÁ TABELAS COM FALTAS' : 'todos passaram'} (${contagem.reduce((s, c) => s + c.supabase, 0)} no Supabase).`);
console.log(`Tamanho: base ${mb(tam.base)} de ${mb(LIMITES.base)}; ficheiros ${mb(tam.ficheirosTotal)} de ${mb(LIMITES.ficheiros)}.`);
console.log(`Relatório: ${ficheiroRel}`);
if (naoBate.length || ficheirosResultado.falhados.length) process.exitCode = 1;
