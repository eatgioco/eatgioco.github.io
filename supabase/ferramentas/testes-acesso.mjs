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
  await q(`select set_config('gioco.skip_audit', 'off', true)`);
  for (const [k, id] of Object.entries(U)) await q('insert into auth.users (id, email) values ($1, $2)', [id, `${k}@teste.invalid`]);
  await q(`insert into companies (id, name) values ($1, 'Empresa Teste A'), ($2, 'Empresa Teste B')`, [E.A, E.B]);
  await q(`insert into stores (id, company_id, code, name) values ($1, $2, 'ta1', 'Loja A'), ($3, $4, 'tb1', 'Loja B')`, [L.A, E.A, L.B, E.B]);
  const membros = [['adminA', 'A', 'admin'], ['donoA', 'A', 'owner'], ['gerenteA', 'A', 'manager'], ['staffA', 'A', 'staff'], ['adminB', 'B', 'admin']];
  for (const [u, e, papel] of membros) {
    await q('insert into members (company_id, user_id, name, role, all_stores, can_grant_admin, personal_pages) values ($1, $2, $3, $4, true, $5, $5)', [E[e], U[u], u, papel, papel === 'admin']);
  }

  // Um registo em CADA tabela, para cada empresa (preenchido automaticamente).
  const tabelas = (await q(`select table_name as tabela, area, has_store as com_loja from gioco.tables
                            where table_name not in ('companies', 'stores', 'members') order by table_name`)).rows;
  const cols = (await q(`select table_name, column_name, data_type, udt_name, is_nullable, column_default
                         from information_schema.columns where table_schema = 'public'`)).rows;
  const fks = (await q(`select tc.table_name, kcu.column_name, ccu.table_name as ref
                        from information_schema.table_constraints tc
                        join information_schema.key_column_usage kcu on kcu.constraint_name = tc.constraint_name and kcu.table_schema = 'public'
                        join information_schema.constraint_column_usage ccu on ccu.constraint_name = tc.constraint_name and ccu.table_schema = 'public'
                        where tc.constraint_type = 'FOREIGN KEY' and tc.table_schema = 'public'`)).rows;
  const VALORES = {
    'payment_requests.status': 'pending', 'cash_transactions.type': 'in', 'safe_transactions.type': 'in',
    'bank_transactions.credit_debit': 'CRDT', 'ingredient_units.type': 'purchase', 'stock_counts.status': 'draft',
    'permissions.level': 'read', 'permissions.area': 'zz_test', 'permissions.role': 'staff', 'job_status.result': 'ok',
  };
  const semeado = { A: {}, B: {} };
  semeado.A.members = (await q('select id from members where user_id = $1', [U.staffA])).rows[0].id;
  semeado.B.members = (await q('select id from members where user_id = $1', [U.adminB])).rows[0].id;
  const porFazer = [...tabelas];
  for (let volta = 0; volta < 6 && porFazer.length; volta++) {
    for (const t of [...porFazer]) {
      const fkT = fks.filter((f) => f.table_name === t.tabela && f.column_name !== 'company_id' && f.column_name !== 'store_id');
      // receitas_componentes: só um dos pais
      const ignorar = t.tabela === 'recipe_components' ? ['parent_preparation_id'] : t.tabela === 'permissions' ? ['member_id', 'role_id'] : [];
      if (fkT.some((f) => !ignorar.includes(f.column_name) && !semeado.A[f.ref] && f.ref !== t.tabela)) continue;
      let ok2 = true;
      for (const e of ['A', 'B']) {
        const id = uid();
        const valores = { id, company_id: E[e] };
        if (t.com_loja) valores.store_id = L[e];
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
  const SO_FUNCOES = ['store_pins'];
  // Só se alteram pelas funções (save_role, save_access…).
  const SO_LEITURA = ['permissions', 'roles', 'member_stores'];
  const comDados = tabelas.filter((t) => semeado.A[t.tabela] && !SO_FUNCOES.includes(t.tabela));

  // ================================================================ 1
  // Empresa A não lê nem grava dados da empresa B
  for (const t of comDados) {
    await como('adminA', async () => {
      const r = await tenta(`select company_id from ${t.tabela}`);
      verifica(r.ok && r.linhas.length >= 1 && r.linhas.every((l) => l.company_id === E.A),
        `[isolamento] administrador da A lê ${t.tabela} e só vê linhas da A`);
      const outra = await tenta(`select id from ${t.tabela} where id = $1`, [semeado.B[t.tabela]]);
      verifica(outra.ok && outra.linhas.length === 0, `[isolamento] administrador da A NÃO vê o registo da B em ${t.tabela}`);
      const upd = await tenta(`update ${t.tabela} set updated_at = now() where id = $1 returning id`, [semeado.B[t.tabela]]);
      verifica(!upd.ok || upd.linhas.length === 0, `[isolamento] administrador da A NÃO altera o registo da B em ${t.tabela}`);
      // tentar mudar um registo da A para a empresa B
      const mudar = await tenta(`update ${t.tabela} set company_id = $1 where id = $2 returning id`, [E.B, semeado.A[t.tabela]]);
      verifica(!mudar.ok, `[isolamento] não se passa um registo de ${t.tabela} da A para a B`);
    });
  }
  // gravar na B estando na A (tabelas representativas)
  const insB = {
    cash_transactions: [`insert into cash_transactions (company_id, store_id, type, amount_cents) values ($1, $2, 'in', 100)`, [E.B, L.B]],
    people: [`insert into people (company_id, name) values ($1, 'intruso')`, [E.B]],
    suppliers: [`insert into suppliers (company_id, name) values ($1, 'intruso')`, [E.B]],
    personal_todos: [`insert into personal_todos (company_id, text) values ($1, 'intruso')`, [E.B]],
    members: [`insert into members (company_id, user_id, name, role) values ($1, $2, 'intruso', 'admin')`, [E.B, U.adminA]],
  };
  for (const [tab, [sql, p]] of Object.entries(insB)) {
    await como('adminA', async () => {
      verifica(!(await tenta(sql, p)).ok, `[isolamento] administrador da A NÃO grava em ${tab} da empresa B`);
    });
  }
  // a loja de um registo tem de ser da mesma empresa
  await como('adminA', async () => {
    const r = await tenta(`insert into cash_transactions (company_id, store_id, type, amount_cents) values ($1, $2, 'in', 100)`, [E.A, L.B]);
    verifica(!r.ok, '[isolamento] não se grava um registo da A numa loja da B');
  });
  // a empresa B não aparece à A; quem não pertence a empresa nenhuma não vê nada; anónimo não vê nada
  await como('adminA', async () => {
    const r = await tenta('select id from companies');
    verifica(r.ok && r.linhas.length === 1 && r.linhas[0].id === E.A, '[isolamento] a A só vê a sua empresa na lista de empresas');
    const a = await tenta('select company_id from audit_log');
    verifica(a.ok && a.linhas.every((l) => l.company_id === E.A), '[isolamento] a auditoria da A não mostra a da B');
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
    verifica((await tenta(`insert into storage.objects (bucket_id, name) values ('cash', $1)`, [`${E.A}/cash_transactions/x.jpg`])).ok,
      '[ficheiros] staff da A guarda a foto de um talão na pasta da A');
    verifica(!(await tenta(`insert into storage.objects (bucket_id, name) values ('cash', $1)`, [`${E.B}/cash_transactions/x.jpg`])).ok,
      '[ficheiros] staff da A NÃO guarda ficheiros na pasta da B');
    verifica(!(await tenta(`insert into storage.objects (bucket_id, name) values ('invoices', $1)`, [`${E.A}/invoices/x.pdf`])).ok,
      '[ficheiros] staff da A NÃO guarda faturas de fornecedores (área só de leitura para staff)');
  });
  await q(`insert into storage.objects (bucket_id, name) values ('invoices', $1), ('invoices', $2)`, [`${E.A}/invoices/a.pdf`, `${E.B}/invoices/b.pdf`]);
  await como('adminA', async () => {
    const r = await tenta(`select name from storage.objects where bucket_id = 'invoices'`);
    verifica(r.ok && r.linhas.length === 1 && r.linhas[0].name.startsWith(E.A), '[ficheiros] administrador da A só vê as faturas da A');
    const d = await tenta(`delete from storage.objects where bucket_id = 'invoices' returning id`);
    verifica(!d.ok || d.linhas.length === 0, '[ficheiros] ninguém apaga ficheiros');
  });

  // ================================================================ 2
  // Ninguém consegue apagar
  for (const t of [...comDados.map((t) => t.tabela), 'companies', 'stores', 'members']) {
    for (const u of ['adminA', 'donoA', 'gerenteA', 'staffA']) {
      await como(u, async () => {
        const r = await tenta(`delete from ${t} returning id`);
        verifica(!r.ok || r.linhas.length === 0, `[apagar] ${u} não apaga nada em ${t}`);
      });
    }
    // nem com a chave mestra (service role / postgres)
    const r = await tentaEDesfaz(`delete from ${t} where ${t === 'companies' ? 'id' : 'company_id'} = $1`, [E.A]);
    verifica(!r.ok, `[apagar] nem a chave de administração do Supabase apaga em ${t}`);
    const tr = await tentaEDesfaz(`truncate ${t} cascade`);
    verifica(!tr.ok, `[apagar] nem a chave de administração esvazia ${t} (truncate)`);
  }
  verifica(!(await tentaEDesfaz('delete from audit_log')).ok, '[apagar] a auditoria não se apaga');
  verifica(!(await tentaEDesfaz(`update audit_log set action = 'INSERT'`)).ok, '[apagar] a auditoria não se altera');
  // anular funciona e fica registado quem anulou
  await como('gerenteA', async () => {
    const r = await tenta(`update cash_transactions set voided_at = now() where id = $1 returning voided_by`, [semeado.A.cash_transactions]);
    verifica(r.ok && r.linhas[0]?.voided_by === U.gerenteA, '[apagar] anular um movimento de caixa grava quem anulou');
  });

  // ================================================================ PINs da loja
  {
    const pA = semeado.A.people;
    await como('adminA', async () => {
      verifica(!(await tenta('select pin_hash from store_pins')).ok, '[pins] nem o administrador lê os hashes dos PINs');
      verifica(!(await tenta(`select set_store_pin($1, '111111')`, [pA])).ok, '[pins] um PIN fraco (seis iguais) é recusado');
      verifica((await tenta(`select set_store_pin($1, '482915')`, [pA])).ok, '[pins] o administrador define um PIN');
      const h = await q(`select pin_hash from store_pins where person_id = $1 and voided_at is null`, [pA]).catch(() => ({ rows: [] }));
      verifica(h.rows.length === 0, '[pins] mesmo depois de definir, o hash não se lê');
    });
    await q(`select set_config('request.jwt.claim.sub', $1, true)`, [U.adminA]);
    await q(`set local role authenticated`);
    await q(`select set_store_pin($1, '482915')`, [pA]);
    await q('reset role');
    const guardado = (await q(`select pin_hash from store_pins where person_id = $1 and voided_at is null`, [pA])).rows;
    verifica(guardado.length === 1 && guardado[0].pin_hash.startsWith('$2') && !guardado[0].pin_hash.includes('482915'), '[pins] o PIN fica guardado em bcrypt, nunca em texto');
    await como('staffA', async () => {
      verifica((await q(`select check_store_pin($1, '482915') as v`, [pA])).rows[0].v === true, '[pins] o staff confirma o PIN certo');
      verifica((await q(`select check_store_pin($1, '482916') as v`, [pA])).rows[0].v === false, '[pins] um PIN errado não entra');
      verifica(!(await tenta(`select set_store_pin($1, '739201')`, [pA])).ok, '[pins] o staff não define PINs');
    });
    await como('adminB', async () => {
      verifica((await q(`select check_store_pin($1, '482915') as v`, [pA])).rows[0].v === false, '[pins] outra empresa não confirma PINs da A');
    });
    await como('anon', async () => {
      verifica(!(await tenta(`select check_store_pin($1, '482915')`, [pA])).ok, '[pins] sem sessão não se pergunta por PINs');
    });
  }

  // ================================================================ programas de fora (service_role)
  {
    const g = (await q(`select table_name, string_agg(privilege_type, ',' order by privilege_type) p
                        from information_schema.role_table_grants where grantee = 'service_role' and table_schema = 'public'
                        group by 1`)).rows;
    const porT = Object.fromEntries(g.map((r) => [r.table_name, r.p.split(',')]));
    for (const t of tabelas.map((t) => t.tabela).concat(['companies', 'stores', 'members'])) {
      const p = porT[t] || [];
      verifica(p.includes('SELECT') && p.includes('INSERT') && p.includes('UPDATE'), `[programas] a chave secreta lê e grava em ${t}`);
      verifica(!p.includes('DELETE') && !p.includes('TRUNCATE'), `[programas] a chave secreta não apaga em ${t}`);
    }
  }

  // ================================================================ 3
  // Cada papel só faz o que lhe é permitido
  const nivelPadrao = async (papel, area) => (await q('select gioco.default_permission($1, $2) as n', [papel, area])).rows[0].n;
  for (const t of comDados) {
    for (const [u, papel] of [['donoA', 'owner'], ['gerenteA', 'manager'], ['staffA', 'staff']]) {
      const nivel = await nivelPadrao(papel, t.area);
      await como(u, async () => {
        const r = await tenta(`select id from ${t.tabela} where id = $1`, [semeado.A[t.tabela]]);
        const le = r.ok && r.linhas.length === 1;
        verifica(le === (nivel !== ''), `[papéis] ${papel} ${nivel ? 'lê' : 'NÃO lê'} ${t.tabela} (área ${t.area})`);
        const w = await tenta(`update ${t.tabela} set updated_at = now() where id = $1 returning id`, [semeado.A[t.tabela]]);
        const escreve = w.ok && w.linhas.length === 1;
        verifica(escreve === (nivel === 'write' && !SO_LEITURA.includes(t.tabela)), `[papéis] ${papel} ${nivel === 'write' ? 'altera' : 'NÃO altera'} ${t.tabela} (área ${t.area})`);
      });
    }
    await como('adminA', async () => {
      const w = await tenta(`update ${t.tabela} set updated_at = now() where id = $1 returning id`, [semeado.A[t.tabela]]);
      verifica((w.ok && w.linhas.length === 1) === !SO_LEITURA.includes(t.tabela), `[papéis] administrador ${SO_LEITURA.includes(t.tabela) ? 'NÃO altera directamente' : 'altera'} ${t.tabela}`);
    });
  }
  // casos concretos, em linguagem do dia a dia
  const casos = [
    ['staffA', `insert into cash_transactions (company_id, store_id, type, amount_cents, reason) values ('${E.A}', '${L.A}', 'out', 450, 'Compra')`, true, 'staff regista uma saída de caixa'],
    ['staffA', `insert into temperature_logs (company_id, store_id, temperature) values ('${E.A}', '${L.A}', 3.2)`, true, 'staff regista uma temperatura'],
    ['staffA', `select * from bank_transactions`, 'vazio', 'staff NÃO vê movimentos do banco'],
    ['staffA', `select * from payslips`, 'vazio', 'staff NÃO vê recibos de vencimento'],
    ['staffA', `select * from people_sensitive`, 'vazio', 'staff NÃO vê NIF nem vencimentos'],
    ['staffA', `update members set role = 'admin' where user_id = '${U.staffA}' returning id`, 'vazio', 'staff NÃO se promove a administrador'],
    ['gerenteA', `select * from costs`, 'vazio', 'gerente NÃO vê custos'],
    ['gerenteA', `insert into shifts (company_id, store_id, shift_date, shift) values ('${E.A}', '${L.A}', '2026-12-10', 't1')`, true, 'gerente altera a escala'],
    ['gerenteA', `insert into sales_documents (company_id, store_id, number, business_day, total_cents) values ('${E.A}', '${L.A}', 'FS X/1', '2026-12-01', 100)`, false, 'gerente NÃO grava vendas (só lê)'],
    ['donoA', `select * from personal_obligations`, 'vazio', 'dono NÃO vê as páginas pessoais do administrador'],
    ['donoA', `update members set role = 'admin' where user_id = '${U.donoA}' returning id`, 'vazio', 'dono NÃO muda papéis (só o administrador)'],
    ['donoA', `select * from audit_log`, 'le', 'dono consulta a auditoria'],
    ['staffA', `select * from audit_log`, 'vazio', 'staff NÃO vê a auditoria'],
    ['adminA', `insert into members (company_id, user_id, name, role) values ('${E.A}', '${U.semEmpresa}', 'novo', 'staff')`, false, 'nem o administrador cria contas por fora das funções'],
    ['donoA', `insert into members (company_id, user_id, name, role) values ('${E.A}', '${U.semEmpresa}', 'novo', 'staff')`, false, 'dono NÃO cria contas'],
  ];
  for (const [u, sql, esperado, desc] of casos) {
    await como(u, async () => {
      const r = await tenta(sql);
      const passou = esperado === true ? r.ok : esperado === false ? !r.ok : esperado === 'vazio' ? (!r.ok || r.linhas.length === 0) : (r.ok && r.linhas.length > 0);
      verifica(passou, `[papéis] ${desc}`);
    });
  }
  // ajuste por pessoa: o administrador dá ao staff leitura do banco
  await como('staffA', async () => verifica((await tenta('select id from bank_transactions')).linhas.length === 0, '[papéis] antes do ajuste, staff não vê o banco'));
  const mStaff = (await q('select id from members where user_id = $1', [U.staffA])).rows[0].id;
  await como('adminA', async () => verifica(!(await tenta(`insert into permissions (company_id, member_id, area, level) values ($1, $2, 'banking', 'read')`, [E.A, mStaff])).ok, '[papéis] nem o administrador mexe nas permissões por fora das funções'));
  await q(`insert into permissions (company_id, member_id, area, level) values ($1, $2, 'banking', 'read')`, [E.A, mStaff]);
  await como('staffA', async () => {
    verifica((await tenta('select id from bank_transactions')).linhas.length === 1, '[papéis] depois do ajuste, staff lê o banco');
    verifica(!(await tenta(`update bank_transactions set updated_at = now() where id = $1 returning id`, [semeado.A.bank_transactions])).linhas.length, '[papéis] …mas continua sem o poder alterar');
  });
  // membro desativado perde o acesso
  await q('update members set active = false where user_id = $1', [U.gerenteA]);
  await como('gerenteA', async () => verifica((await tenta('select id from shifts')).linhas.length === 0, '[papéis] conta desativada deixa de ver tudo'));


  // ============================================================ entrada por PIN
  const pessoaPin = (await q(`insert into people (company_id, name, active) values ($1, 'José Ensaio', true) returning id`, [E.A])).rows[0].id;
  await q(`insert into store_pins (company_id, person_id, pin_hash, set_at) values ($1, $2, extensions.crypt(gioco.pin_prehash($2, '482915'), extensions.gen_salt('bf', 4)), now())`, [E.A, pessoaPin]);
  const pin = async (nome, p, ip = 'ip1') => (await q('select pin_sign_in($1, $2, $3) as r', [nome, p, ip])).rows[0].r;
  for (const papel of ['anon', 'staffA', 'adminA']) await como(papel, async () => {
    verifica(!(await tenta(`select pin_sign_in('x', '482915', 'ip')`)).ok, `[pin] ${papel} não chama a verificação do PIN directamente`);
    verifica(!(await tenta(`select add_member_by_email('${E.A}', 'x@x.x', 'x', 'admin', null, null)`)).ok, `[pin] ${papel} não se dá acesso a si próprio`);
    verifica(!(await tenta(`select pin_link_user('${pessoaPin}', 'x@x.x')`)).ok, `[pin] ${papel} não liga contas`);
    verifica(!(await tenta(`select * from gioco.pin_attempts`)).ok, `[pin] ${papel} não lê as tentativas`);
  });
  verifica((await pin('jose', '482915')).status === 'ok', '[pin] entra com o primeiro nome, sem acentos');
  verifica((await pin('José Ensaio', '482915')).person_id === pessoaPin, '[pin] entra com o nome inteiro');
  verifica((await pin('ninguem', '482915')).status === 'wrong', '[pin] nome desconhecido responde como PIN errado');
  for (let i = 0; i < 5; i++) verifica((await pin('jose', '000001')).status === 'wrong', '[pin] PIN errado é recusado');
  verifica((await pin('jose', '482915')).status === 'locked', '[pin] à 5.ª errada fecha, mesmo com o PIN certo');
  await q(`update gioco.pin_attempts set at = at - interval '16 minutes'`);
  verifica((await pin('jose', '482915')).status === 'ok', '[pin] passados 15 minutos volta a abrir');
  for (let i = 0; i < 30; i++) await pin('nome' + i, '000001', 'ip9');
  verifica((await pin('jose', '482915', 'ip9')).status === 'locked', '[pin] muitas erradas da mesma rede fecham a rede');
  verifica((await pin('jose', '482915', 'ip2')).status === 'ok', '[pin] …e as outras redes continuam');
  await q(`insert into auth.users (id, email) values ($1, 'pin-ensaio@teste.invalid')`, [U.pin = uid()]);
  await q(`select pin_link_user($1, 'pin-ensaio@teste.invalid')`, [pessoaPin]);
  await como('pin', async () => {
    const a = (await tenta('select my_access() as a')).linhas[0].a;
    verifica(a.length === 1 && a[0].role_name === 'Staff' && !a[0].is_admin && a[0].areas.banking === '' && a[0].areas.cash === 'write', '[pin] quem entra com PIN fica com o papel staff');
    verifica(!(await tenta(`select set_store_pin('${pessoaPin}', '593826')`)).ok, '[pin] staff não muda PINs');
  });
  // ============================================================ página de administrador: contas
  for (const papel of ['anon', 'donoA', 'staffA', 'pin', 'adminB', 'semEmpresa']) await como(papel, async () => {
    verifica(!(await tenta(`select admin_accounts('${E.A}')`)).ok, `[contas] ${papel} não vê as contas da A`);
    verifica(!(await tenta(`select create_staff_account('${E.A}', null, 'Intruso', null, '593826')`)).ok, `[contas] ${papel} não cria contas na A`);
    verifica(!(await tenta(`select set_store_pin('${pessoaPin}', '593826')`)).ok, `[contas] ${papel} não define PINs na A`);
    verifica(!(await tenta(`select set_account_active((select id from members where person_id = '${pessoaPin}'), false)`)).ok, `[contas] ${papel} não desativa contas da A`);
  });
  const idDe = async (u) => (await q('select id from members where $1 in (user_id, pin_user_id)', [U[u]])).rows[0].id;
  const [mPin, mAdmin] = [await idDe('pin'), await idDe('adminA')];
  for (const papel of ['donoA', 'adminB']) await como(papel, async () => verifica(!(await tenta(`select set_account_active('${mPin}', false)`)).ok, `[contas] ${papel} não desativa, mesmo sabendo o número da conta`));
  await como('adminA', async () => {
    const l = (await tenta(`select admin_accounts('${E.A}') as l`)).linhas[0]?.l ?? [];
    verifica(l.some((x) => x.has_pin && x.member_id === mPin) && l.find((x) => x.member_id === mAdmin)?.is_me === true, '[contas] o administrador vê as contas');
    verifica(!JSON.stringify(l).includes('$2'), '[contas] a lista nunca traz PINs');
    verifica(!(await tenta(`select set_account_active('${mAdmin}', false)`)).ok, '[contas] o administrador não se desativa a si próprio');
    verifica(!(await tenta(`select create_staff_account('${E.A}', null, 'José', null, '593826')`)).ok, '[contas] nome que se confunde com outro é recusado');
    verifica(!(await tenta(`select create_staff_account('${E.A}', null, 'Maria Fraca', null, '111111')`)).ok && !(await tenta(`select 1/(select count(*) from people where name = 'Maria Fraca') as x`)).ok, '[contas] PIN fraco não deixa a conta a meio');
    const nova = await tenta(`select create_staff_account('${E.A}', null, ' Maria  Nova ', 'Balcão', '593826') as id`);
    verifica(nova.ok, '[contas] o administrador cria uma conta de staff');
    await q('reset role');
    let p = await pin('maria', '593826', 'ip5');
    verifica(p.status === 'ok' && p.user_id === null, '[contas] a conta nova entra com o PIN');
    const u = uid();
    await q(`insert into auth.users (id, email) values ($1, 'pin-maria@teste.invalid')`, [u]);
    await q(`select pin_link_user($1, 'pin-maria@teste.invalid')`, [p.person_id]);
    verifica((await q('select count(*)::int as n from members where person_id = $1 and pin_user_id = $2', [p.person_id, u])).rows[0].n === 1, '[contas] a primeira entrada usa a conta que já existe');
    await q('set local role authenticated');
    verifica((await tenta(`select set_account_active('${nova.linhas[0]?.id}', false)`)).ok, '[contas] o administrador desativa');
    await q('reset role');
    p = await pin('maria', '593826', 'ip5');
    verifica(p.status === 'no_access', '[contas] conta desativada já não entra com o PIN');
    await q('set local role authenticated');
    verifica((await tenta(`select set_account_active('${nova.linhas[0]?.id}', true)`)).ok, '[contas] …e volta a ativar');
    await q('reset role');
    verifica((await pin('maria', '593826', 'ip5')).status === 'ok', '[contas] …e volta a entrar');
  });
  await q(`insert into contacts (company_id, group_name, name, data) values ($1, 'servicos', 'Privado', '{"privado":true}')`, [E.A]);
  await como('pin', async () => verifica((await tenta(`select id from contacts where name = 'Privado'`)).linhas.length === 0, '[contactos] staff não vê contactos privados'));
  await como('donoA', async () => verifica((await tenta(`select id from contacts where name = 'Privado'`)).linhas.length === 1, '[contactos] o dono vê contactos privados'));
  await q('update people set active = false where id = $1', [pessoaPin]);
  await como('pin', async () => verifica((await tenta('select my_access() as a')).linhas[0].a.length === 0, '[pin] quem sai da equipa perde o acesso'));
  verifica((await pin('jose', '482915', 'ip2')).status === 'wrong', '[pin] …e o PIN deixa de abrir');

  // ============================================================ funções e acessos
  const papelId = async (k) => (await q('select id from roles where company_id = $1 and key = $2', [E.A, k])).rows[0].id;
  const [rOwner, rManager, rStaff] = [await papelId('owner'), await papelId('manager'), await papelId('staff')];
  const novo = async (nome, role, lojas) => {
    U[nome] = uid();
    await q('insert into auth.users (id, email) values ($1, $2)', [U[nome], nome + '@teste.invalid']);
    return (await q(`insert into members (company_id, user_id, name, role, role_id, all_stores) values ($1, $2, $3, 'member', $4, $5) returning id`, [E.A, U[nome], nome, role, lojas])).rows[0].id;
  };
  const loja2 = uid();
  await q(`insert into stores (id, company_id, code, name) values ($1, $2, 'ta2', 'Loja A2')`, [loja2, E.A]);
  const caixa2 = uid();
  await q(`insert into cash_transactions (id, company_id, store_id, type, amount_cents) values ($1, $2, $3, 'in', 100)`, [caixa2, E.A, loja2]);
  const mAlvo = await novo('alvo', rStaff, false);
  const mDono = await idDe('donoA');
  const mChefe = await novo('chefe', rManager, false);
  await q(`insert into permissions (company_id, member_id, area, level) values ($1, $2, 'people', 'write')`, [E.A, mChefe]);
  await q(`insert into member_stores (company_id, member_id, store_id) values ($1, $2, $3)`, [E.A, mChefe, L.A]);
  const grava = (m, r, exc = {}, todas = false, lojas = []) => tenta('select save_access($1, $2, $3, $4, $5::uuid[])', [m, r, JSON.stringify(exc), todas, '{' + lojas.join(',') + '}']);
  const funcao = (id, nome, niveis) => tenta('select save_role($1, $2, $3, $4) as id', [E.A, id, nome, JSON.stringify(niveis)]);

  for (const papel of ['anon', 'staffA', 'alvo', 'adminB', 'semEmpresa', 'pin']) await como(papel, async () => {
    verifica(!(await tenta(`select access_overview('${E.A}')`)).ok, `[acessos] ${papel} não vê os acessos da A`);
    verifica(!(await funcao(null, 'Intrusa', { cash: 'read' })).ok, `[acessos] ${papel} não cria funções na A`);
    verifica(!(await grava(mAlvo, rOwner, {}, true)).ok, `[acessos] ${papel} não dá acessos na A`);
    verifica(!(await tenta(`select set_admin('${mAlvo}', true, true)`)).ok, `[acessos] ${papel} não faz administradores`);
    verifica(!(await tenta(`select archive_role('${rOwner}')`)).ok, `[acessos] ${papel} não arquiva funções`);
  });
  await como('adminA', async () => {
    const v = (await tenta(`select access_overview('${E.A}') as v`)).linhas[0]?.v;
    verifica(v?.roles.length >= 3 && v.members.some((x) => x.id === mAlvo) && v.can_grant_admin && v.stores.length === 2, '[acessos] o administrador vê tudo');
    const f = await funcao(null, 'Staff de sala', { cash: 'write', store: 'read' });
    verifica(f.ok, '[acessos] o administrador cria uma função');
    verifica(!(await funcao(null, 'staff DE sala', {})).ok, '[acessos] não há duas funções com o mesmo nome');
    verifica(!(await funcao(null, 'X', { personal: 'read' })).ok && !(await funcao(null, 'X', { cash: 'tudo' })).ok, '[acessos] área ou nível inventados são recusados');
    verifica((await grava(mAlvo, f.linhas[0].id, { stock: 'read', cash: 'write' }, false, [L.A])).ok, '[acessos] …dá-a a uma pessoa, com uma exceção e uma loja');
    const alvo = (await tenta(`select access_overview('${E.A}') as v`)).linhas[0].v.members.find((x) => x.id === mAlvo);
    verifica(JSON.stringify(alvo.exceptions) === '{"stock":"read"}' && alvo.stores[0] === L.A && !alvo.all_stores, '[acessos] só fica como exceção o que é diferente da função');
    verifica(!(await tenta(`select archive_role('${f.linhas[0].id}')`)).ok, '[acessos] uma função em uso não se arquiva');
    verifica(!(await grava(mAdmin, rStaff)).ok, '[acessos] ninguém muda os seus próprios acessos');
    verifica(!(await grava(mAlvo, rStaff, {}, false, [L.B])).ok, '[acessos] não se dá uma loja de outra empresa');
    await q('reset role');
    await q(`select set_config('request.jwt.claim.sub', $1, true)`, [U.alvo]);
    await q('set local role authenticated');
    verifica((await tenta('select id from cash_transactions where id = $1', [semeado.A.cash_transactions])).linhas.length === 1, '[lojas] vê a caixa da sua loja');
    verifica((await tenta('select id from cash_transactions where id = $1', [caixa2])).linhas.length === 0, '[lojas] NÃO vê a caixa da outra loja');
    verifica(!(await tenta(`insert into cash_transactions (company_id, store_id, type, amount_cents) values ($1, $2, 'in', 1)`, [E.A, loja2])).ok, '[lojas] NÃO grava na outra loja');
    verifica((await tenta(`insert into cash_transactions (company_id, store_id, type, amount_cents) values ($1, $2, 'in', 1)`, [E.A, L.A])).ok, '[lojas] grava na sua');
    const a = (await tenta('select my_access() as a')).linhas[0].a[0].areas;
    verifica(a.stock === 'read' && a.cash === 'write' && a.product === '', '[acessos] função e exceções valem logo');
    await q('reset role');
    await q(`select set_config('request.jwt.claim.sub', $1, true)`, [U.adminA]);
    await q('set local role authenticated');
    await funcao(f.linhas[0].id, 'Staff de sala', { store: 'read' });
await q('reset role');
    verifica((await q(`select gioco.member_level($1, 'cash') as n`, [mAlvo])).rows[0].n === '', '[acessos] mudar a função muda para todos os que a têm');
  });
  await como('alvo', async () => verifica((await tenta('select id from cash_transactions')).linhas.length === 0, '[lojas] sem loja atribuída não vê nenhuma'));
  await como('staffA', async () => verifica((await tenta('select id from cash_transactions where id = $1', [caixa2])).linhas.length === 1, '[lojas] quem tem todas as lojas vê logo uma loja criada depois'));
  await como('adminA', async () => verifica((await tenta('select id from cash_transactions where id = $1', [caixa2])).linhas.length === 1, '[lojas] o administrador vê todas'));
  // quem gere pessoas sem ser administrador: só dá o que tem
  await como('chefe', async () => {
    verifica((await grava(mAlvo, rStaff, {}, false, [L.A])).ok, '[acessos] o chefe dá uma função que cabe na dele');
    verifica(!(await grava(mAlvo, rOwner, {}, false, [L.A])).ok, '[acessos] …mas não uma maior do que a dele');
    verifica(!(await grava(mAlvo, rStaff, { banking: 'read' }, false, [L.A])).ok, '[acessos] …nem uma exceção que ele não tem');
    verifica(!(await grava(mAlvo, rStaff, {}, true)).ok && !(await grava(mAlvo, rStaff, {}, false, [loja2])).ok, '[acessos] …nem uma loja que não é a dele');
    verifica(!(await grava(mChefe, rStaff)).ok, '[acessos] …nem muda os seus');
    verifica(!(await grava(mAdmin, rStaff)).ok, '[acessos] …nem mexe no administrador');
    verifica(!(await grava(mDono, rStaff)).ok, '[acessos] …nem em quem tem mais do que ele');
    verifica(!(await funcao(rOwner, 'Owner', {})).ok, '[acessos] …nem edita uma função maior do que a dele');
    verifica(!(await funcao(rManager, 'Manager', {})).ok, '[acessos] …nem a sua própria função');
    verifica(!(await funcao(null, 'Nova', { banking: 'read' })).ok && (await funcao(null, 'Nova', { cash: 'write' })).ok, '[acessos] …e só cria funções até ao que tem');
    verifica(!(await tenta(`select set_admin('${mAlvo}', true, false)`)).ok, '[acessos] …nem faz administradores');
    verifica(!(await tenta(`select create_staff_account('${E.A}', null, 'Outro Nome', null, '593826')`)).ok, '[acessos] …nem usa as funções só do administrador');
  });
  await como('adminA', async () => {
    verifica((await tenta(`select set_admin('${mAlvo}', true, false)`)).ok, '[acessos] um administrador com esse direito faz outro');
    verifica(!(await tenta(`select set_admin('${mAdmin}', false, false)`)).ok, '[acessos] …mas não se tira a si próprio');
    verifica(!(await tenta(`select set_admin('${mPin}', true, false)`)).ok, '[acessos] quem só tem PIN não pode ser administrador');
    await q('reset role');
    await q(`select set_config('request.jwt.claim.sub', $1, true)`, [U.alvo]);
    await q('set local role authenticated');
    verifica((await tenta('select id from personal_todos')).linhas.length === 0 && (await tenta('select id from bank_transactions')).linhas.length > 0, '[acessos] outro administrador tem tudo menos as páginas pessoais');
    verifica((await tenta(`select id from audit_log where table_name like 'personal%'`)).linhas.length === 0, '[acessos] …nem as vê no registo de alterações');
    verifica(!(await tenta(`select set_admin('${mChefe}', true, false)`)).ok, '[acessos] um administrador sem esse direito não faz outros');
  });
  // PIN de alguém com tudo: nunca chega às áreas sensíveis
  U.pinAdmin = uid();
  await q(`insert into auth.users (id, email) values ($1, 'pin-admin@teste.invalid')`, [U.pinAdmin]);
  await q('update members set pin_user_id = $1 where id = $2', [U.pinAdmin, mAdmin]);
  await como('pinAdmin', async () => {
    const a = (await tenta('select my_access() as a')).linhas[0].a[0];
    verifica(!a.is_admin && ['banking', 'costs', 'team_sensitive', 'people', 'system', 'personal'].every((x) => a.areas[x] === '') && a.areas.settings === 'read' && a.areas.cash === 'write', '[pin] entrar com PIN nunca abre áreas sensíveis, nem ao administrador');
    verifica((await tenta('select id from bank_transactions')).linhas.length === 0, '[pin] …nem lendo a base de dados directamente');
    verifica(!(await tenta(`select admin_accounts('${E.A}')`)).ok && !(await grava(mAlvo, rStaff)).ok, '[pin] …nem gere pessoas');
  });

  // ============================================================ línguas
  await como('donoA', async () => {
    verifica((await tenta(`select set_my_language('${E.A}', 'pt')`)).ok, '[línguas] cada pessoa escolhe a sua');
    const a = (await tenta('select my_access() as a')).linhas[0].a[0];
    verifica(a.language === 'pt' && a.company_language === 'en', '[línguas] a app recebe a da pessoa e a da empresa');
    verifica(!(await tenta(`select set_my_language('${E.A}', 'xxx')`)).ok, '[línguas] código inválido é recusado');
    await tenta(`select set_my_language('${E.B}', 'pt')`);
    await q('reset role');
    verifica((await q(`select count(*)::int as n from members where language is not null`)).rows[0].n === 1, '[línguas] só muda a da própria pessoa');
  });
  await como('staffA', async () => verifica(!(await tenta(`update companies set language = 'pt' where id = '${E.A}' returning id`)).linhas.length, '[línguas] staff não muda a da empresa'));
  await como('adminA', async () => verifica((await tenta(`update companies set language = 'pt' where id = '${E.A}' returning id`)).linhas.length === 1, '[línguas] o administrador muda a da empresa'));

  // ================================================== rasto e auditoria
  await como('staffA', async () => {
    const r = await tenta(`insert into cash_transactions (company_id, store_id, type, amount_cents, created_by, created_at) values ($1, $2, 'in', 1, $3, '2000-01-01') returning id, created_by, created_at`, [E.A, L.A, U.adminA]);
    verifica(r.ok && r.linhas[0].created_by === U.staffA && new Date(r.linhas[0].created_at).getFullYear() > 2020,
      '[rasto] created_by e created_at são sempre os verdadeiros (não se forjam)');
  });
  await como('donoA', async () => {
    await tenta(`update cash_transactions set reason = 'alterado' where id = $1`, [semeado.A.cash_transactions]);
  });
  await q(`update cash_transactions set reason = 'alterado2' where id = $1`, [semeado.A.cash_transactions]);
  const aud = await q(`select action as acao, old_values ->> 'reason' as antes, new_values ->> 'reason' as depois from audit_log where record_id = $1 order by id`, [semeado.A.cash_transactions]);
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
