// Testes automáticos das regras de acesso do GIOCO OS no Supabase.
//
// Provam três coisas, com duas empresas FALSAS ("Empresa Teste A" e "B"):
//   1. um utilizador de uma empresa não lê nem grava dados de outra;
//   2. ninguém consegue apagar registos;
//   3. cada papel (administrador, dono, gerente, staff) só faz o que lhe é permitido.
//
// Tudo corre dentro de UMA transacção que no fim é desfeita (ROLLBACK):
// as empresas falsas, os utilizadores falsos e os dados de teste nunca
// ficam gravados no Supabase.
//
//   node testes-acesso.mjs           → contra o Supabase do .env
//   node testes-acesso.mjs --local   → contra uma base de ensaio em memória
import { abrir, aplicarMigracoes } from './lib/db.mjs';

const LOCAL = process.argv.includes('--local');
const db = await abrir({ local: LOCAL });
const q = (sql, p) => db.query(sql, p);

let ok = 0, falhas = [];
function verifica(cond, descricao) {
  if (cond) ok++; else falhas.push(descricao);
}

// ------------------------------------------------------------------ util
const uid = () => crypto.randomUUID();
const U = { adminA: uid(), donoA: uid(), gerenteA: uid(), staffA: uid(), adminB: uid(), semEmpresa: uid() };
const E = { A: uid(), B: uid() };
const L = { A: uid(), B: uid() };

async function como(utilizador, fn) {
  await q('savepoint como');
  if (utilizador === 'anon') await q(`set local role anon`);
  else {
    await q(`set local role authenticated`);
    await q(`select set_config('request.jwt.claim.sub', $1, true)`, [U[utilizador]]);
    await q(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify({ sub: U[utilizador], role: 'authenticated' })]);
  }
  try { return await fn(); }
  finally { await q('rollback to savepoint como'); await q('reset role'); }
}
// Corre um SQL e diz se funcionou: { ok, linhas, erro }
async function tenta(sql, p) {
  await q('savepoint t');
  try {
    const r = await q(sql, p);
    await q('release savepoint t');
    return { ok: true, linhas: r.rows ?? [], n: r.rowCount ?? r.affectedRows ?? (r.rows ? r.rows.length : 0) };
  } catch (e) {
    await q('rollback to savepoint t');
    return { ok: false, erro: e.message, linhas: [], n: 0 };
  }
}

// Igual, mas desfaz SEMPRE o que o SQL fez (para testes de apagar).
async function tentaEDesfaz(sql, p) {
  await q('savepoint d');
  try { const r = await q(sql, p); return { ok: true, linhas: r.rows ?? [] }; }
  catch (e) { return { ok: false, erro: e.message, linhas: [] }; }
  finally { await q('rollback to savepoint d'); }
}

// ------------------------------------------------------------ preparação
if (LOCAL) { await aplicarMigracoes(db, { log: () => {} }); }
await q('begin');
try {
  await q(`select set_config('gioco.sem_auditoria', 'off', true)`);
  for (const [k, id] of Object.entries(U)) await q('insert into auth.users (id, email) values ($1, $2)', [id, `${k}@teste.invalid`]);
  await q(`insert into empresas (id, nome) values ($1, 'Empresa Teste A'), ($2, 'Empresa Teste B')`, [E.A, E.B]);
  await q(`insert into lojas (id, empresa_id, codigo, nome) values ($1, $2, 'ta1', 'Loja A'), ($3, $4, 'tb1', 'Loja B')`, [L.A, E.A, L.B, E.B]);
  const membros = [['adminA', 'A', 'administrador'], ['donoA', 'A', 'dono'], ['gerenteA', 'A', 'gerente'], ['staffA', 'A', 'staff'], ['adminB', 'B', 'administrador']];
  for (const [u, e, papel] of membros) {
    await q('insert into membros (empresa_id, user_id, nome, papel) values ($1, $2, $3, $4)', [E[e], U[u], u, papel]);
  }

  // Um registo em CADA tabela, para cada empresa (preenchido automaticamente).
  const tabelas = (await q(`select tabela, area, com_loja from gioco.tabelas
                            where tabela not in ('empresas', 'lojas', 'membros') order by tabela`)).rows;
  const cols = (await q(`select table_name, column_name, data_type, udt_name, is_nullable, column_default
                         from information_schema.columns where table_schema = 'public'`)).rows;
  const fks = (await q(`select tc.table_name, kcu.column_name, ccu.table_name as ref
                        from information_schema.table_constraints tc
                        join information_schema.key_column_usage kcu on kcu.constraint_name = tc.constraint_name and kcu.table_schema = 'public'
                        join information_schema.constraint_column_usage ccu on ccu.constraint_name = tc.constraint_name and ccu.table_schema = 'public'
                        where tc.constraint_type = 'FOREIGN KEY' and tc.table_schema = 'public'`)).rows;
  const VALORES = {
    'pedidos_pagamento.estado': 'pendente', 'caixa_movimentos.tipo': 'entrada', 'cofre_movimentos.tipo': 'entrada',
    'banco_movimentos.indicador': 'CRDT', 'ingredientes_formatos.tipo': 'compra', 'contagens_stock.estado': 'rascunho',
    'permissoes.nivel': 'ler', 'permissoes.area': 'zz_teste', 'permissoes.papel': 'staff',
  };
  const semeado = { A: {}, B: {} };
  const porFazer = [...tabelas];
  for (let volta = 0; volta < 6 && porFazer.length; volta++) {
    for (const t of [...porFazer]) {
      const fkT = fks.filter((f) => f.table_name === t.tabela && f.column_name !== 'empresa_id' && f.column_name !== 'loja_id');
      // receitas_componentes: só um dos pais
      const ignorar = t.tabela === 'receitas_componentes' ? ['preparacao_pai_id'] : t.tabela === 'permissoes' ? ['membro_id'] : [];
      if (fkT.some((f) => !ignorar.includes(f.column_name) && !semeado.A[f.ref] && f.ref !== t.tabela)) continue;
      let ok2 = true;
      for (const e of ['A', 'B']) {
        const id = uid();
        const valores = { id, empresa_id: E[e] };
        if (t.com_loja) valores.loja_id = L[e];
        for (const c of cols.filter((c) => c.table_name === t.tabela)) {
          if (c.column_name in valores || ignorar.includes(c.column_name)) continue;
          const fk = fkT.find((f) => f.column_name === c.column_name);
          if (fk && fk.ref !== t.tabela) { valores[c.column_name] = semeado[e][fk.ref]; continue; }
          const k = `${t.tabela}.${c.column_name}`;
          if ((c.is_nullable === 'YES' || c.column_default != null) && !(k in VALORES)) continue;
          valores[c.column_name] = k in VALORES ? VALORES[k]
            : c.data_type === 'date' ? '2026-12-01'
            : ['bigint', 'integer', 'numeric', 'double precision'].includes(c.data_type) ? 100
            : c.data_type === 'boolean' ? false
            : c.data_type === 'jsonb' ? '{}'
            : c.data_type === 'uuid' ? uid()
            : c.data_type === 'ARRAY' ? '{}'
            : 'teste';
        }
        const nomes = Object.keys(valores);
        const r = await tenta(`insert into ${t.tabela} (${nomes.join(',')}) values (${nomes.map((_, i) => `$${i + 1}`).join(',')})`, Object.values(valores));
        if (!r.ok) { ok2 = false; falhas.push(`(preparação) não consegui criar registo de teste em ${t.tabela}: ${r.erro}`); break; }
        semeado[e][t.tabela] = id;
      }
      porFazer.splice(porFazer.indexOf(t), 1);
      if (!ok2) continue;
    }
  }
  for (const t of porFazer) falhas.push(`(preparação) dependências por resolver em ${t.tabela}`);
  // Tabelas que só se tocam por funções (nem o administrador as lê pela API).
  const SO_FUNCOES = ['loja_pins'];
  const comDados = tabelas.filter((t) => semeado.A[t.tabela] && !SO_FUNCOES.includes(t.tabela));

  // ================================================================ 1
  // Empresa A não lê nem grava dados da empresa B
  for (const t of comDados) {
    await como('adminA', async () => {
      const r = await tenta(`select empresa_id from ${t.tabela}`);
      verifica(r.ok && r.linhas.length >= 1 && r.linhas.every((l) => l.empresa_id === E.A),
        `[isolamento] administrador da A lê ${t.tabela} e só vê linhas da A`);
      const outra = await tenta(`select id from ${t.tabela} where id = $1`, [semeado.B[t.tabela]]);
      verifica(outra.ok && outra.linhas.length === 0, `[isolamento] administrador da A NÃO vê o registo da B em ${t.tabela}`);
      const upd = await tenta(`update ${t.tabela} set atualizado_em = now() where id = $1 returning id`, [semeado.B[t.tabela]]);
      verifica(!upd.ok || upd.linhas.length === 0, `[isolamento] administrador da A NÃO altera o registo da B em ${t.tabela}`);
      // tentar mudar um registo da A para a empresa B
      const mudar = await tenta(`update ${t.tabela} set empresa_id = $1 where id = $2 returning id`, [E.B, semeado.A[t.tabela]]);
      verifica(!mudar.ok, `[isolamento] não se passa um registo de ${t.tabela} da A para a B`);
    });
  }
  // gravar na B estando na A (tabelas representativas)
  const insB = {
    caixa_movimentos: [`insert into caixa_movimentos (empresa_id, loja_id, tipo, valor_cent) values ($1, $2, 'entrada', 100)`, [E.B, L.B]],
    pessoas: [`insert into pessoas (empresa_id, nome) values ($1, 'intruso')`, [E.B]],
    fornecedores: [`insert into fornecedores (empresa_id, nome) values ($1, 'intruso')`, [E.B]],
    pessoal_tarefas: [`insert into pessoal_tarefas (empresa_id, texto) values ($1, 'intruso')`, [E.B]],
    membros: [`insert into membros (empresa_id, user_id, nome, papel) values ($1, $2, 'intruso', 'administrador')`, [E.B, U.adminA]],
  };
  for (const [tab, [sql, p]] of Object.entries(insB)) {
    await como('adminA', async () => {
      verifica(!(await tenta(sql, p)).ok, `[isolamento] administrador da A NÃO grava em ${tab} da empresa B`);
    });
  }
  // a loja de um registo tem de ser da mesma empresa
  await como('adminA', async () => {
    const r = await tenta(`insert into caixa_movimentos (empresa_id, loja_id, tipo, valor_cent) values ($1, $2, 'entrada', 100)`, [E.A, L.B]);
    verifica(!r.ok, '[isolamento] não se grava um registo da A numa loja da B');
  });
  // a empresa B não aparece à A; quem não pertence a empresa nenhuma não vê nada; anónimo não vê nada
  await como('adminA', async () => {
    const r = await tenta('select id from empresas');
    verifica(r.ok && r.linhas.length === 1 && r.linhas[0].id === E.A, '[isolamento] a A só vê a sua empresa na lista de empresas');
    const a = await tenta('select empresa_id from auditoria');
    verifica(a.ok && a.linhas.every((l) => l.empresa_id === E.A), '[isolamento] a auditoria da A não mostra a da B');
  });
  for (const t of comDados) {
    await como('semEmpresa', async () => {
      const r = await tenta(`select id from ${t.tabela}`);
      verifica(r.ok && r.linhas.length === 0, `[isolamento] utilizador sem empresa não vê nada em ${t.tabela}`);
    });
    await como('anon', async () => {
      const r = await tenta(`select id from ${t.tabela}`);
      verifica(!r.ok || r.linhas.length === 0, `[isolamento] visitante sem sessão não vê nada em ${t.tabela}`);
    });
  }
  // ficheiros
  await como('staffA', async () => {
    verifica((await tenta(`insert into storage.objects (bucket_id, name) values ('caixa', $1)`, [`${E.A}/caixa_movimentos/x.jpg`])).ok,
      '[ficheiros] staff da A guarda a foto de um talão na pasta da A');
    verifica(!(await tenta(`insert into storage.objects (bucket_id, name) values ('caixa', $1)`, [`${E.B}/caixa_movimentos/x.jpg`])).ok,
      '[ficheiros] staff da A NÃO guarda ficheiros na pasta da B');
    verifica(!(await tenta(`insert into storage.objects (bucket_id, name) values ('faturas', $1)`, [`${E.A}/faturas/x.pdf`])).ok,
      '[ficheiros] staff da A NÃO guarda faturas de fornecedores (área só de leitura para staff)');
  });
  await q(`insert into storage.objects (bucket_id, name) values ('faturas', $1), ('faturas', $2)`, [`${E.A}/faturas/a.pdf`, `${E.B}/faturas/b.pdf`]);
  await como('adminA', async () => {
    const r = await tenta(`select name from storage.objects where bucket_id = 'faturas'`);
    verifica(r.ok && r.linhas.length === 1 && r.linhas[0].name.startsWith(E.A), '[ficheiros] administrador da A só vê as faturas da A');
    const d = await tenta(`delete from storage.objects where bucket_id = 'faturas' returning id`);
    verifica(!d.ok || d.linhas.length === 0, '[ficheiros] ninguém apaga ficheiros');
  });

  // ================================================================ 2
  // Ninguém consegue apagar
  for (const t of [...comDados.map((t) => t.tabela), 'empresas', 'lojas', 'membros']) {
    for (const u of ['adminA', 'donoA', 'gerenteA', 'staffA']) {
      await como(u, async () => {
        const r = await tenta(`delete from ${t} returning id`);
        verifica(!r.ok || r.linhas.length === 0, `[apagar] ${u} não apaga nada em ${t}`);
      });
    }
    // nem com a chave mestra (service role / postgres)
    const r = await tentaEDesfaz(`delete from ${t} where ${t === 'empresas' ? 'id' : 'empresa_id'} = $1`, [E.A]);
    verifica(!r.ok, `[apagar] nem a chave de administração do Supabase apaga em ${t}`);
    const tr = await tentaEDesfaz(`truncate ${t} cascade`);
    verifica(!tr.ok, `[apagar] nem a chave de administração esvazia ${t} (truncate)`);
  }
  verifica(!(await tentaEDesfaz('delete from auditoria')).ok, '[apagar] a auditoria não se apaga');
  verifica(!(await tentaEDesfaz(`update auditoria set acao = 'INSERT'`)).ok, '[apagar] a auditoria não se altera');
  // anular funciona e fica registado quem anulou
  await como('gerenteA', async () => {
    const r = await tenta(`update caixa_movimentos set anulado_em = now() where id = $1 returning anulado_por`, [semeado.A.caixa_movimentos]);
    verifica(r.ok && r.linhas[0]?.anulado_por === U.gerenteA, '[apagar] anular um movimento de caixa grava quem anulou');
  });

  // ================================================================ PINs da loja
  {
    const pA = semeado.A.pessoas;
    await como('adminA', async () => {
      verifica(!(await tenta('select pin_hash from loja_pins')).ok, '[pins] nem o administrador lê os hashes dos PINs');
      verifica(!(await tenta(`select definir_pin_loja($1, '111111')`, [pA])).ok, '[pins] um PIN fraco (seis iguais) é recusado');
      verifica((await tenta(`select definir_pin_loja($1, '482915')`, [pA])).ok, '[pins] o administrador define um PIN');
      const h = await q(`select pin_hash from loja_pins where pessoa_id = $1 and anulado_em is null`, [pA]).catch(() => ({ rows: [] }));
      verifica(h.rows.length === 0, '[pins] mesmo depois de definir, o hash não se lê');
    });
    await q(`select set_config('request.jwt.claim.sub', $1, true)`, [U.adminA]);
    await q(`set local role authenticated`);
    await q(`select definir_pin_loja($1, '482915')`, [pA]);
    await q('reset role');
    const guardado = (await q(`select pin_hash from loja_pins where pessoa_id = $1 and anulado_em is null`, [pA])).rows;
    verifica(guardado.length === 1 && guardado[0].pin_hash.startsWith('$2') && !guardado[0].pin_hash.includes('482915'), '[pins] o PIN fica guardado em bcrypt, nunca em texto');
    await como('staffA', async () => {
      verifica((await q(`select verificar_pin_loja($1, '482915') as v`, [pA])).rows[0].v === true, '[pins] o staff confirma o PIN certo');
      verifica((await q(`select verificar_pin_loja($1, '482916') as v`, [pA])).rows[0].v === false, '[pins] um PIN errado não entra');
      verifica(!(await tenta(`select definir_pin_loja($1, '739201')`, [pA])).ok, '[pins] o staff não define PINs');
    });
    await como('adminB', async () => {
      verifica((await q(`select verificar_pin_loja($1, '482915') as v`, [pA])).rows[0].v === false, '[pins] outra empresa não confirma PINs da A');
    });
    await como('anon', async () => {
      verifica(!(await tenta(`select verificar_pin_loja($1, '482915')`, [pA])).ok, '[pins] sem sessão não se pergunta por PINs');
    });
  }

  // ================================================================ programas de fora (service_role)
  {
    const g = (await q(`select table_name, string_agg(privilege_type, ',' order by privilege_type) p
                        from information_schema.role_table_grants where grantee = 'service_role' and table_schema = 'public'
                        group by 1`)).rows;
    const porT = Object.fromEntries(g.map((r) => [r.table_name, r.p.split(',')]));
    for (const t of tabelas.map((t) => t.tabela).concat(['empresas', 'lojas', 'membros'])) {
      const p = porT[t] || [];
      verifica(p.includes('SELECT') && p.includes('INSERT') && p.includes('UPDATE'), `[programas] a chave secreta lê e grava em ${t}`);
      verifica(!p.includes('DELETE') && !p.includes('TRUNCATE'), `[programas] a chave secreta não apaga em ${t}`);
    }
  }

  // ================================================================ 3
  // Cada papel só faz o que lhe é permitido
  const nivelPadrao = async (papel, area) => (await q('select gioco.permissao_padrao($1, $2) as n', [papel, area])).rows[0].n;
  for (const t of comDados) {
    for (const [u, papel] of [['donoA', 'dono'], ['gerenteA', 'gerente'], ['staffA', 'staff']]) {
      const nivel = await nivelPadrao(papel, t.area);
      await como(u, async () => {
        const r = await tenta(`select id from ${t.tabela} where id = $1`, [semeado.A[t.tabela]]);
        const le = r.ok && r.linhas.length === 1;
        verifica(le === (nivel !== ''), `[papéis] ${papel} ${nivel ? 'lê' : 'NÃO lê'} ${t.tabela} (área ${t.area})`);
        const w = await tenta(`update ${t.tabela} set atualizado_em = now() where id = $1 returning id`, [semeado.A[t.tabela]]);
        const escreve = w.ok && w.linhas.length === 1;
        verifica(escreve === (nivel === 'escrever'), `[papéis] ${papel} ${nivel === 'escrever' ? 'altera' : 'NÃO altera'} ${t.tabela} (área ${t.area})`);
      });
    }
    await como('adminA', async () => {
      const w = await tenta(`update ${t.tabela} set atualizado_em = now() where id = $1 returning id`, [semeado.A[t.tabela]]);
      verifica(w.ok && w.linhas.length === 1, `[papéis] administrador altera ${t.tabela}`);
    });
  }
  // casos concretos, em linguagem do dia a dia
  const casos = [
    ['staffA', `insert into caixa_movimentos (empresa_id, loja_id, tipo, valor_cent, motivo) values ('${E.A}', '${L.A}', 'saida', 450, 'Compra')`, true, 'staff regista uma saída de caixa'],
    ['staffA', `insert into temperaturas (empresa_id, loja_id, temperatura) values ('${E.A}', '${L.A}', 3.2)`, true, 'staff regista uma temperatura'],
    ['staffA', `select * from banco_movimentos`, 'vazio', 'staff NÃO vê movimentos do banco'],
    ['staffA', `select * from recibos_vencimento`, 'vazio', 'staff NÃO vê recibos de vencimento'],
    ['staffA', `select * from pessoas_sensivel`, 'vazio', 'staff NÃO vê NIF nem vencimentos'],
    ['staffA', `update membros set papel = 'administrador' where user_id = '${U.staffA}' returning id`, 'vazio', 'staff NÃO se promove a administrador'],
    ['gerenteA', `select * from custos`, 'vazio', 'gerente NÃO vê custos'],
    ['gerenteA', `insert into turnos (empresa_id, loja_id, data, turno) values ('${E.A}', '${L.A}', '2026-12-10', 't1')`, true, 'gerente altera a escala'],
    ['gerenteA', `insert into vendas_documentos (empresa_id, loja_id, numero, dia_operacao, total_cent) values ('${E.A}', '${L.A}', 'FS X/1', '2026-12-01', 100)`, false, 'gerente NÃO grava vendas (só lê)'],
    ['donoA', `select * from pessoal_obrigacoes`, 'vazio', 'dono NÃO vê as páginas pessoais do administrador'],
    ['donoA', `update membros set papel = 'administrador' where user_id = '${U.donoA}' returning id`, 'vazio', 'dono NÃO muda papéis (só o administrador)'],
    ['donoA', `select * from auditoria`, 'le', 'dono consulta a auditoria'],
    ['staffA', `select * from auditoria`, 'vazio', 'staff NÃO vê a auditoria'],
    ['adminA', `insert into membros (empresa_id, user_id, nome, papel) values ('${E.A}', '${U.semEmpresa}', 'novo', 'staff')`, true, 'administrador cria contas'],
    ['donoA', `insert into membros (empresa_id, user_id, nome, papel) values ('${E.A}', '${U.semEmpresa}', 'novo', 'staff')`, false, 'dono NÃO cria contas'],
  ];
  for (const [u, sql, esperado, desc] of casos) {
    await como(u, async () => {
      const r = await tenta(sql);
      const passou = esperado === true ? r.ok : esperado === false ? !r.ok : esperado === 'vazio' ? (!r.ok || r.linhas.length === 0) : (r.ok && r.linhas.length > 0);
      verifica(passou, `[papéis] ${desc}`);
    });
  }
  // ajuste por pessoa: o administrador dá ao staff leitura do banco
  await como('staffA', async () => verifica((await tenta('select id from banco_movimentos')).linhas.length === 0, '[papéis] antes do ajuste, staff não vê o banco'));
  const mStaff = (await q('select id from membros where user_id = $1', [U.staffA])).rows[0].id;
  await como('adminA', async () => {
    const r = await tenta(`insert into permissoes (empresa_id, membro_id, area, nivel) values ($1, $2, 'banco', 'ler')`, [E.A, mStaff]);
    verifica(r.ok, '[papéis] administrador ajusta as permissões de uma pessoa');
  });
  await q(`insert into permissoes (empresa_id, membro_id, area, nivel) values ($1, $2, 'banco', 'ler')`, [E.A, mStaff]);
  await como('staffA', async () => {
    verifica((await tenta('select id from banco_movimentos')).linhas.length === 1, '[papéis] depois do ajuste, staff lê o banco');
    verifica(!(await tenta(`update banco_movimentos set atualizado_em = now() where id = $1 returning id`, [semeado.A.banco_movimentos])).linhas.length, '[papéis] …mas continua sem o poder alterar');
  });
  // membro desativado perde o acesso
  await q('update membros set ativo = false where user_id = $1', [U.gerenteA]);
  await como('gerenteA', async () => verifica((await tenta('select id from turnos')).linhas.length === 0, '[papéis] conta desativada deixa de ver tudo'));

  // ================================================== rasto e auditoria
  await como('staffA', async () => {
    const r = await tenta(`insert into caixa_movimentos (empresa_id, loja_id, tipo, valor_cent, criado_por, criado_em) values ($1, $2, 'entrada', 1, $3, '2000-01-01') returning id, criado_por, criado_em`, [E.A, L.A, U.adminA]);
    verifica(r.ok && r.linhas[0].criado_por === U.staffA && new Date(r.linhas[0].criado_em).getFullYear() > 2020,
      '[rasto] criado_por e criado_em são sempre os verdadeiros (não se forjam)');
  });
  await como('donoA', async () => {
    await tenta(`update caixa_movimentos set motivo = 'alterado' where id = $1`, [semeado.A.caixa_movimentos]);
  });
  await q(`update caixa_movimentos set motivo = 'alterado2' where id = $1`, [semeado.A.caixa_movimentos]);
  const aud = await q(`select acao, antes ->> 'motivo' as antes, depois ->> 'motivo' as depois from auditoria where registo_id = $1 order by id`, [semeado.A.caixa_movimentos]);
  verifica(aud.rows.some((a) => a.acao === 'UPDATE' && a.antes !== 'alterado2' && a.depois === 'alterado2'),
    '[auditoria] cada alteração fica com o antes e o depois');
} finally {
  await q('rollback');
  await db.close();
}

const total = ok + falhas.length;
console.log(`\nTestes de acesso (${LOCAL ? 'base de ensaio local' : 'Supabase'}): ${ok} de ${total} passaram.`);
if (falhas.length) {
  console.log('\nFALHARAM:');
  for (const f of falhas) console.log('  ✗ ' + f);
  process.exit(1);
}
console.log('Tudo certo. Nada ficou gravado (os dados de teste foram desfeitos).');
