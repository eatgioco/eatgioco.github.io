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
  // As áreas (vendas, caixa…) continuam a ser o travão de cada tabela; estas funções de ensaio dão-nas.
  await q(`with r as (insert into roles (company_id, name, key) select c, initcap(k), k from unnest(array[$1, $2]::uuid[]) c, unnest(array['owner','manager','staff']) k returning *)
    insert into permissions (company_id, role_id, area, level) select company_id, id, a, gioco.default_permission(key, a) from r, unnest(gioco.areas()) a
     where gioco.default_permission(key, a) <> ''`, [E.A, E.B]);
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
    'permissions.level': 'read', 'permissions.area': 'zz_test', 'permissions.role': 'staff', 'grants.permission': 'zz_test', 'grants.value': 'self', 'custom_fields.type': 'text', 'job_status.result': 'ok',
  };
  const semeado = { A: {}, B: {} };
  semeado.A.members = (await q('select id from members where user_id = $1', [U.staffA])).rows[0].id;
  semeado.B.members = (await q('select id from members where user_id = $1', [U.adminB])).rows[0].id;
  const porFazer = [...tabelas];
  for (let volta = 0; volta < 6 && porFazer.length; volta++) {
    for (const t of [...porFazer]) {
      const fkT = fks.filter((f) => f.table_name === t.tabela && f.column_name !== 'company_id' && f.column_name !== 'store_id');
      // receitas_componentes: só um dos pais
      const ignorar = t.tabela === 'recipe_components' ? ['parent_preparation_id'] : t.tabela === 'permissions' ? ['member_id', 'role_id']
        : t.tabela === 'grants' ? ['member_id'] : t.tabela === 'role_sees' ? ['seen_member_id'] : [];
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
  const SO_LEITURA = ['permissions', 'roles', 'member_stores', 'grants', 'role_sees', 'custom_fields', 'custom_values', 'handed_items', 'people_views', 'member_details', 'person_notes', 'contract_types'];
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
  const novo = async (nome, role, lojas) => {
    U[nome] = uid();
    await q('insert into auth.users (id, email) values ($1, $2)', [U[nome], nome + '@teste.invalid']);
    return (await q(`insert into members (company_id, user_id, name, role, role_id, all_stores) values ($1, $2, $3, 'member', $4, $5) returning id`, [E.A, U[nome], nome, role, lojas])).rows[0].id;
  };
  const loja2 = uid();
  await q(`insert into stores (id, company_id, code, name) values ($1, $2, 'ta2', 'Loja A2')`, [loja2, E.A]);
  const caixa2 = uid();
  await q(`insert into cash_transactions (id, company_id, store_id, type, amount_cents) values ($1, $2, $3, 'in', 100)`, [caixa2, E.A, loja2]);
  const rLivre = (await q(`insert into roles (company_id, name) values ($1, 'Ensaio áreas') returning id`, [E.A])).rows[0].id;
  await q(`insert into permissions (company_id, role_id, area, level) values ($1, $2, 'cash', 'write'), ($1, $2, 'store', 'read')`, [E.A, rLivre]);
  const mAlvo = await novo('alvo', rLivre, false);
  await q(`insert into member_stores (company_id, member_id, store_id) values ($1, $2, $3)`, [E.A, mAlvo, L.A]);
  await como('alvo', async () => {
    verifica((await tenta('select id from cash_transactions where id = $1', [semeado.A.cash_transactions])).linhas.length === 1, '[lojas] vê a caixa da sua loja');
    verifica((await tenta('select id from cash_transactions where id = $1', [caixa2])).linhas.length === 0, '[lojas] NÃO vê a caixa da outra loja');
    verifica(!(await tenta(`insert into cash_transactions (company_id, store_id, type, amount_cents) values ($1, $2, 'in', 1)`, [E.A, loja2])).ok, '[lojas] NÃO grava na outra loja');
    verifica((await tenta(`insert into cash_transactions (company_id, store_id, type, amount_cents) values ($1, $2, 'in', 1)`, [E.A, L.A])).ok, '[lojas] grava na sua');
  });
  await como('staffA', async () => verifica((await tenta('select id from cash_transactions where id = $1', [caixa2])).linhas.length === 1, '[lojas] quem tem todas as lojas vê logo uma loja criada depois'));
  await como('adminA', async () => verifica((await tenta('select id from cash_transactions where id = $1', [caixa2])).linhas.length === 1, '[lojas] o administrador vê todas'));

  // ============================================================ permissões
  {
    const r = Object.fromEntries((await q('select key, id from roles where company_id = $1 and key is not null and voided_at is null', [E.A])).rows.map((x) => [x.key, x.id]));
    const rB = (await q(`select id from roles where company_id = $1 and key = 'employee'`, [E.B])).rows[0].id;
    const chama = (c, conf = null, emp = E.A) => tenta('select change_access($1, $2, $3) as r', [emp, JSON.stringify(c), conf]);
    // muda e confirma; devolve o que a primeira resposta mostrou
    const muda = async (c) => {
      const um = await chama(c); const v = um.linhas?.[0]?.r;
      if (!um.ok || v.saved) return { ok: um.ok, erro: um.erro, changes: [] };
      const dois = await chama(c, v.confirm);
      return { ok: dois.ok && dois.linhas[0].r.saved, changes: v.changes };
    };
    const vista = async () => (await tenta(`select access_overview('${E.A}') as v`)).linhas?.[0]?.v;
    const comoUm = async (u, fn) => { await q('reset role'); await q(`select set_config('request.jwt.claim.sub', $1, true)`, [U[u]]); await q('set local role authenticated'); await fn(); };
    const mGer = await novo('gerLoja', r.store_manager, false), mSup = await novo('sup', r.supervisor, false), mEmp = await novo('emp', null, false);
    for (const x of [mGer, mSup, mEmp]) await q(`insert into member_stores (company_id, member_id, store_id) values ($1, $2, $3)`, [E.A, x, L.A]);
    const mLonge = await novo('longe', r.employee, false);
    await q(`insert into member_stores (company_id, member_id, store_id) values ($1, $2, $3)`, [E.A, mLonge, loja2]);
    verifica((await q('select role_id from members where id = $1', [mEmp])).rows[0].role_id === r.employee, '[permissões] quem não tem função fica Employee');
    verifica((await q('select role_id from members where id = $1', [mAdmin])).rows[0].role_id === null, '[permissões] o administrador não tem função guardada à parte');

    const ataques = [['permissões', { type: 'permissions', role: r.employee, grants: { see_personal_info: 'self', export_employees: 'on' } }],
      ['visibilidade', { type: 'visibility', role: r.employee, visibility: 'company' }], ['pessoas', { type: 'move', role: r.administrator, members: [mAlvo] }],
      ['administrador', { type: 'admin', member: mAlvo, admin: true }], ['pessoa', { type: 'person', member: mAlvo, role: r.store_manager, exceptions: {}, all_stores: true, stores: [] }]];
    for (const papel of ['anon', 'staffA', 'donoA', 'alvo', 'gerLoja', 'sup', 'emp', 'adminB', 'semEmpresa', 'pin']) await como(papel, async () => {
      for (const [n, c] of ataques) verifica(!(await chama(c)).ok, `[permissões] ${papel} não muda ${n} na A`);
      verifica(!(await tenta(`select create_role('${E.A}', 'Intrusa')`)).ok && !(await tenta(`select rename_role('${r.employee}', 'X')`)).ok
        && !(await tenta(`select archive_role('${r.supervisor}')`)).ok, `[permissões] ${papel} não cria, muda nem apaga funções`);
      verifica(!(await tenta(`select access_history('${E.A}')`)).ok, `[permissões] ${papel} não vê o histórico`);
      verifica(!(await tenta(`insert into grants (company_id, member_id, permission, value) values ('${E.A}', '${mAlvo}', 'export_employees', 'on')`)).ok, `[permissões] ${papel} não grava permissões à mão`);
      verifica(!(await tenta(`select * from gioco.access_history`)).ok && !(await tenta(`select gioco.change_role_of('${E.A}', '${r.administrator}', array['${mAlvo}']::uuid[])`)).ok, `[permissões] ${papel} não chega às peças de dentro`);
    });
    for (const papel of ['anon', 'emp', 'adminB', 'semEmpresa', 'pin']) await como(papel, async () =>
      verifica(!(await vista()), `[permissões] ${papel} não vê as pessoas da A`));
    const nomes = (v) => (v?.members ?? []).map((x) => x.id);
    await como('sup', async () => {
      const v = await vista();
      verifica(nomes(v).includes(mEmp) && nomes(v).includes(mSup) && !nomes(v).includes(mLonge) && !nomes(v).includes(mAdmin), '[permissões] o Supervisor vê só quem trabalha nas suas lojas');
      verifica(!v.can_edit && v.roles.every((x) => !('grants' in x)) && v.members.every((x) => !('exceptions' in x)), '[permissões] …e não vê as permissões de ninguém');
      const a = (await tenta('select my_access() as a')).linhas[0].a[0];
      verifica(a.sees_people && a.permissions.see_personal_info === 'self' && a.permissions.terminate === '', '[permissões] a app recebe o que o Supervisor pode');
      const pode = async (p, m) => (await q('select gioco.can_on($1, $2) as x', [p, m])).rows[0].x;
      verifica(await pode('see_personal_info', mSup) && !(await pode('see_personal_info', mEmp)), '[permissões] o Supervisor só vê os seus próprios dados');
    });
    await como('gerLoja', async () => {
      const pode = async (p, m) => (await q('select gioco.can_on($1, $2) as x', [p, m])).rows[0].x;
      verifica(await pode('edit_personal_info', mEmp) && await pode('terminate', mEmp), '[permissões] o Store Manager gere quem é da sua loja');
      verifica(!(await pode('edit_personal_info', mLonge)) && !(await pode('terminate', mAdmin)) && !(await pode('edit_in_bulk', mEmp)), '[permissões] …não os das outras, nem o administrador, nem o que não tem');
    });
    await como('adminA', async () => {
      let v = await vista();
      verifica(v.can_edit && v.stores.length === 2 && nomes(v).includes(mLonge) && v.roles[0].key === 'administrator', '[permissões] o administrador vê tudo');
      const conta = (k) => Object.keys(v.roles.find((x) => x.key === k).grants).length;
      verifica(conta('administrator') === 13 && conta('store_manager') === 6 && conta('supervisor') === 1 && conta('employee') === 1, '[permissões] as funções de origem trazem as permissões combinadas');
      // ganha e perde
      const c = { type: 'permissions', role: r.store_manager, grants: { add_employees: 'on', import_employees: 'on', see_personal_info: 'self' } };
      const p = (await chama(c)).linhas[0].r;
      const eu = p.changes?.find((x) => x.id === mGer);
      verifica(!p.saved && p.changes.length === 1 && eu.gains.length === 1 && eu.gains[0].key === 'import_employees' && eu.loses.some((x) => x.key === 'see_personal_info' && x.from === 'stores' && x.to === 'self') && eu.loses.length === 5, '[permissões] antes de gravar diz o que cada um ganha e perde');
      verifica((await vista()).roles.find((x) => x.key === 'store_manager').grants.terminate === 'stores', '[permissões] …e não gravou nada');
      verifica(!(await chama(c, 'outro')).linhas[0].r.saved, '[permissões] uma confirmação que não bate certo não grava');
      verifica((await chama(c, p.confirm)).linhas[0].r.saved, '[permissões] confirmado, grava');
      verifica(!(await chama({ type: 'permissions', role: r.administrator, grants: {} })).ok, '[permissões] o Administrator não se edita');
      for (const [n, g] of [['não existe', { mandar: 'on' }], ['é só do administrador', { manage_admins: 'on' }], ['âmbito inventado', { terminate: 'self' }],
        ['depende de outra', { import_employees: 'on' }], ['vai além da de que depende', { see_personal_info: 'self', edit_personal_info: 'stores' }],
        ['passa do que a função vê', { see_personal_info: 'company' }]])
        verifica(!(await chama({ type: 'permissions', role: r.store_manager, grants: g })).ok, `[permissões] recusa uma permissão que ${n}`);
      // visibilidade
      let x = await muda({ type: 'visibility', role: r.supervisor, visibility: 'manual', seen: [mLonge] });
      verifica(x.ok && x.changes[0].gains.some((y) => y.kind === 'person' && y.key === mLonge) && x.changes[0].loses.some((y) => y.key === mEmp), '[permissões] mudar a visibilidade mostra quem passa a ver e deixa de ver');
      await comoUm('sup', async () => { const n = nomes(await vista()); verifica(n.includes(mLonge) && !n.includes(mEmp) && n.length === 2, '[permissões] …e vale logo'); });
      await comoUm('adminA', async () => { });
      x = await muda({ type: 'visibility', role: r.supervisor, visibility: 'roles', seen: [r.store_manager, r.administrator] });
      await comoUm('sup', async () => { const n = nomes(await vista()); verifica(x.ok && n.includes(mGer) && n.includes(mAdmin) && !n.includes(mLonge), '[permissões] grupo dinâmico: vê todos os de certas funções'); });
      await comoUm('adminA', async () => { });
      verifica((await muda({ type: 'visibility', role: r.store_manager, visibility: 'self' })).ok && JSON.stringify((await vista()).roles.find((y) => y.key === 'store_manager').grants.see_personal_info) === '"self"', '[permissões] baixar a visibilidade baixa as permissões');
      verifica(!(await chama({ type: 'visibility', role: r.supervisor, visibility: 'roles', seen: [rB] })).ok, '[permissões] não aponta para funções de outra empresa');
      // pessoas
      x = await muda({ type: 'person', member: mEmp, role: r.supervisor, exceptions: { see_personal_info: 'self', export_employees: 'on' }, all_stores: false, stores: [L.A] });
      const e = (await vista()).members.find((y) => y.id === mEmp);
      verifica(x.ok && JSON.stringify(e.exceptions) === '{"export_employees":"on"}' && e.stores[0] === L.A, '[permissões] só fica como exceção o que é diferente da função');
      verifica(!(await chama({ type: 'person', member: mEmp, role: r.administrator, exceptions: {}, all_stores: true })).ok, '[permissões] a página da pessoa não faz administradores');
      verifica(!(await chama({ type: 'person', member: mEmp, role: r.employee, exceptions: {}, all_stores: false, stores: [L.B] })).ok && !(await chama({ type: 'person', member: mEmp, role: rB, exceptions: {} })).ok, '[permissões] nem dá lojas ou funções de outra empresa');
      verifica(!(await chama({ type: 'person', member: mEmp, role: r.employee, exceptions: { manage_admins: 'on' } })).ok, '[permissões] nem dá por exceção o que é só do administrador');
      const mB = (await q(`select id from members where user_id = $1`, [U.adminB]).catch(() => ({ rows: [] }))).rows[0]?.id ?? semeado.B.members;
      verifica(!(await chama({ type: 'move', role: r.employee, members: [mB] })).ok && !(await chama({ type: 'move', role: r.employee, members: [mEmp] }, null, E.B)).ok, '[permissões] uma empresa não mexe noutra');
      x = await muda({ type: 'move', role: r.employee, members: [mEmp, mSup] });
      verifica(x.ok && (await vista()).members.filter((y) => [mEmp, mSup].includes(y.id)).every((y) => y.role_id === r.employee), '[permissões] mover várias pessoas para outra função');
      // administradores
      x = await muda({ type: 'admin', member: mEmp, admin: true });
      verifica(x.ok && x.changes.find((y) => y.id === mEmp).gains.every((y) => y.kind === 'admin'), '[permissões] fazer um administrador diz só: acesso total');
      verifica(!(await chama({ type: 'admin', member: mAdmin, admin: false })).ok && !(await chama({ type: 'move', role: r.employee, members: [mAdmin] })).ok, '[permissões] ninguém se tira a si próprio: nunca fica sem administrador');
      verifica(!(await chama({ type: 'admin', member: mPin, admin: true })).ok, '[permissões] quem só tem PIN não pode ser administrador');
      await comoUm('emp', async () => {
        verifica((await tenta('select id from personal_todos')).linhas.length === 0 && (await tenta('select id from bank_transactions')).linhas.length > 0, '[permissões] outro administrador tem tudo menos as páginas pessoais');
        verifica((await tenta(`select id from audit_log where table_name like 'personal%'`)).linhas.length === 0, '[permissões] …nem as vê no registo de alterações');
      });
      await comoUm('adminA', async () => { });
      x = await muda({ type: 'admin', member: mEmp, admin: false });
      verifica(x.ok && x.changes.find((y) => y.id === mEmp).loses[0].kind === 'admin' && (await vista()).members.find((y) => y.id === mEmp).role_id === r.employee && !Object.keys((await vista()).members.find((y) => y.id === mEmp).exceptions).length, '[permissões] deixar de ser administrador volta a Employee, sem exceções antigas');
      // funções
      const copia = (await tenta(`select create_role('${E.A}', 'Cópia', '${r.administrator}') as id`)).linhas[0].id;
      verifica(Object.keys((await vista()).roles.find((y) => y.id === copia).grants).length === 12, '[permissões] duplicar o Administrator traz tudo menos o que é só dele');
      verifica(!(await tenta(`select create_role('${E.A}', ' CÓPIA ')`)).ok && (await tenta(`select rename_role('${copia}', 'Outra')`)).ok && !(await tenta(`select rename_role('${r.administrator}', 'X')`)).ok, '[permissões] nomes: não se repetem, e o Administrator não muda');
      verifica(!(await tenta(`select archive_role('${r.store_manager}')`)).ok && !(await tenta(`select archive_role('${r.employee}')`)).ok && (await tenta(`select archive_role('${copia}')`)).ok, '[permissões] só se apaga uma função vazia, e nunca a Employee');
      // histórico
      const h = (await tenta(`select access_history('${E.A}') as h`)).linhas[0].h;
      const tipos = new Set(h.map((y) => y.kind));
      verifica(['role_created', 'role_edited', 'role_deleted', 'person_added', 'person_removed', 'exception_given'].every((k) => tipos.has(k)) && h.every((y) => y.at) && h.some((y) => y.actor_name === 'adminA'), '[histórico] cada mudança fica, com quem e quando');
      verifica(h.some((y) => y.kind === 'role_edited' && y.before?.grants?.terminate === 'stores' && y.after?.grants?.terminate === ''), '[histórico] …com o antes e o depois');
      verifica((await tenta(`select access_history('${E.A}', null, null, null, '${mEmp}', 'person_added') as h`)).linhas[0].h.every((y) => y.kind === 'person_added' && y.member_name === 'emp'), '[histórico] filtra por pessoa e por tipo');
      await q('reset role');
      verifica(!(await tentaEDesfaz('delete from gioco.access_history')).ok && !(await tentaEDesfaz(`update gioco.access_history set kind = 'x'`)).ok, '[histórico] não se altera nem se apaga');
    });
  }
  // ============================================================ pessoas: adicionar, convidar, campos, vistas
  {
    const r = Object.fromEntries((await q('select key, id from roles where company_id = $1 and key is not null and voided_at is null', [E.A])).rows.map((x) => [x.key, x.id]));
    await q(`update roles set visibility = 'stores' where id = $1`, [r.store_manager]);
    await q(`update roles set visibility = 'self' where id = $1`, [r.employee]);
    await q(`update grants set voided_at = now() where role_id = any($1) and voided_at is null`, [[r.store_manager, r.employee]]);
    await q(`insert into grants (company_id, role_id, permission, value) values ($1,$2,'add_employees','on'),($1,$2,'see_personal_info','stores'),($1,$2,'terminate','stores'),($1,$3,'see_personal_info','self')`, [E.A, r.store_manager, r.employee]);
    const mChefe = await novo('chefe', r.store_manager, false);
    await q(`insert into member_stores (company_id, member_id, store_id) values ($1, $2, $3)`, [E.A, mChefe, L.A]);
    const base = { first_name: 'Nova', last_name: 'Pessoa', email: ' Nova@Teste.invalid ', phone: '', role: r.employee, all_stores: false, stores: [L.A], start: '2026-12-20', invite: true };
    const junta = (p) => tenta('select add_person($1, $2) as r', [E.A, JSON.stringify({ ...base, ...p })]);
    const hash = (t) => `encode(sha256(convert_to('${t}', 'utf8')), 'hex')`;
    const dono = async (sql, p) => { await q('reset role'); const x = (await q(sql, p)).rows; await q('set local role authenticated'); return x; };
    const abre = async (t) => (await dono(`select invite_open(${hash(t)}) as r`))[0].r;
    const aceita = async (t, u = null) => (await dono(`select invite_accept(${hash(t)}, $1) as r`, [u]))[0].r;

    for (const papel of ['anon', 'staffA', 'donoA', 'sup', 'emp', 'alvo', 'adminB', 'semEmpresa', 'pin', 'pinAdmin']) await como(papel, async () => {
      if (papel === 'pinAdmin') return;
      verifica(!(await junta({})).ok, `[pessoas] ${papel} não adiciona pessoas à A`);
      verifica(!(await tenta(`select invite_person('${mAlvo}')`)).ok, `[pessoas] ${papel} não convida`);
      verifica(!(await tenta(`select save_custom_field('${E.A}', null, '{"title":"X","type":"text"}')`)).ok, `[campos] ${papel} não cria campos`);
      verifica(!(await tenta(`select set_default_people_view('${E.A}', null)`)).ok, `[vistas] ${papel} não escolhe a vista de todos`);
    });
    for (const papel of ['anon', 'adminA', 'chefe']) await como(papel, async () => {
      verifica(!(await tenta(`select invite_accept('x')`)).ok && !(await tenta(`select invite_open('x')`)).ok, `[convite] ${papel} não abre nem aceita convites pela API`);
      verifica(!(await tenta('select * from gioco.invites')).ok && !(await tenta(`select gioco.make_invite('${mAlvo}')`)).ok, `[convite] ${papel} não lê nem fabrica convites`);
    });
    await como('chefe', async () => {
      verifica(!(await tenta(`select save_custom_field('${E.A}', null, '{"title":"X","type":"text"}')`)).ok && !(await tenta(`select set_default_people_view('${E.A}', null)`)).ok, '[campos] o Store Manager não cria campos nem muda a vista de todos');
      const v = (await tenta(`select access_overview('${E.A}') as v`)).linhas[0].v;
      const dar = v.roles.filter((x) => x.can_give).map((x) => x.key);
      verifica(v.can_add && !v.can_edit && dar.includes('employee') && !dar.includes('administrator') && !v.all_stores, '[pessoas] o Store Manager só vê funções que pode dar');
      const comDados = await junta({ email: 'outra@teste.invalid', details: { gross_pay: '1000' } });
      verifica(!v.can_add_details && !comDados.ok && /forbidden/.test(comDados.erro), '[pessoas] sem «editar dados pessoais» não grava salário nem contrato ao adicionar');
      const j = await junta({});
      verifica(j.ok && j.linhas[0].r.token.length === 64, '[pessoas] o Store Manager adiciona e convida na sua loja');
      verifica(!(await junta({ last_name: 'Dois', email: 'b@t.pt', stores: [loja2] })).ok && !(await junta({ last_name: 'Dois', email: 'b@t.pt', all_stores: true, stores: [] })).ok, '[pessoas] …não noutra loja');
      verifica(!(await junta({ last_name: 'Dois', email: 'b@t.pt', exceptions: { export_employees: 'on' } })).ok, '[pessoas] …não dá exceções');
      const rForte = (await dono(`insert into roles (company_id, name, visibility) values ($1, 'Forte', 'company') returning id`, [E.A]))[0].id;
      verifica(!(await junta({ last_name: 'Dois', email: 'b@t.pt', role: rForte })).ok, '[pessoas] …nem uma função que vê mais do que ele');
      const id = j.linhas[0].r.id;
      // o administrador dá mais a quem ainda não aceitou: o chefe deixa de poder abrir a porta com o link
      await dono(`update members set role_id = $1 where id = $2`, [rForte, id]);
      verifica(!(await tenta(`select invite_person('${id}')`)).ok, '[convite] não reenvia o de quem passou a ter mais do que ele');
      verifica((await abre(j.linhas[0].r.token)) === null && (await aceita(j.linhas[0].r.token)).status === 'invalid', '[convite] …e o link antigo dele já não abre');
    });
    await como('adminA', async () => {
      const campo = (p, id = null) => tenta('select save_custom_field($1, $2, $3) as id', [E.A, id, JSON.stringify(p)]);
      const cT = await campo({ title: ' Tamanho da  farda ', type: 'choice', options: ['S', ' M ', 'M', ''], required: true });
      verifica(cT.ok && !(await campo({ title: 'tamanho da farda', type: 'text' })).ok && !(await campo({ title: 'Y', type: 'choice', options: [] })).ok && !(await campo({ title: 'Y', type: 'cor' })).ok, '[campos] o administrador cria; não há títulos repetidos, tipos inventados nem escolhas vazias');
      verifica((await campo({ title: 'Farda', type: 'text', options: ['S', 'M'], required: true }, cT.linhas[0].id)).ok, '[campos] e edita; o tipo não muda');
      let v = (await tenta(`select access_overview('${E.A}') as v`)).linhas[0].v;
      const f = v.custom_fields.find((x) => x.id === cT.linhas[0].id);
      verifica(f.title === 'Farda' && f.type === 'choice' && f.options.length === 2, '[campos] …e aparecem em quem adiciona pessoas');
      verifica(!(await junta({})).ok && !(await junta({ custom: { [f.id]: 'XXL' } })).ok, '[pessoas] campo obrigatório em falta ou escolha inventada: recusa');
      for (const [n, p] of [['sem apelido', { last_name: ' ' }], ['sem email nem telefone', { email: '' }], ['email inválido', { email: 'x' }], ['telefone inválido', { email: '', phone: 'abc' }], ['sem loja', { stores: [] }],
        ['administrador', { role: r.administrator }], ['loja de outra empresa', { stores: [L.B] }], ['email já usado', { email: 'chefe@teste.invalid' }], ['nome já usado', { first_name: 'Maria', last_name: 'Nova', email: 'x@x.pt' }]])
        if (n !== 'nome já usado') verifica(!(await junta({ custom: { [f.id]: 'S' }, ...p })).ok, `[pessoas] recusa: ${n}`);
      const j = await junta({ custom: { [f.id]: 'S' }, items: ['Chave', ' '], exceptions: { export_employees: 'on', see_personal_info: 'self' }, hr_by: 'person' });
      verifica(j.ok, '[pessoas] o administrador adiciona'); const { id, token } = j.linhas[0].r;
      verifica(!(await junta({ custom: { [f.id]: 'S' }, email: 'outro@x.pt' })).ok, '[pessoas] dois nomes iguais: recusa');
      v = (await tenta(`select access_overview('${E.A}') as v`)).linhas[0].v;
      let m = v.members.find((x) => x.id === id);
      verifica(m.status === 'invited' && !m.active && m.can_invite && m.hired === '2026-12-20' && m.invite.expires && JSON.stringify(m.exceptions) === '{"export_employees":"on"}', '[pessoas] fica convidada, com as datas e só a exceção que o é');
      verifica((await tenta('select id from custom_values')).linhas.length >= 1 && (await tenta(`select id from handed_items where name = 'Chave'`)).linhas.length === 1, '[pessoas] guarda os campos e o que se entregou');
      verifica(!JSON.stringify(v).includes(token) && !(await tenta(`select set_account_active('${id}', true)`)).ok, '[convite] o link não fica à vista e não se ativa quem não aceitou');
      const o = await abre(token);
      verifica(o.name === 'Nova Pessoa' && o.email === 'nova@teste.invalid' && o.hr && !o.has_account, '[convite] o link abre');
      const t2 = (await tenta(`select invite_person('${id}') as r`)).linhas[0].r.token;
      verifica((await abre(token)) === null && (await abre(t2)) !== null, '[convite] reenviar dá um link novo e o antigo deixa de abrir');
      await dono(`update gioco.invites set expires_at = now() - interval '1 second' where token_hash = ${hash(t2)}`);
      verifica((await abre(t2)) === null && (await aceita(t2)).status === 'invalid', '[convite] fora do prazo não abre');
      const t3 = (await tenta(`select invite_person('${id}') as r`)).linhas[0].r.token;
      U.nova = uid();
      await dono(`insert into auth.users (id, email, last_sign_in_at) values ($1, 'nova@teste.invalid', now())`, [U.nova]);
      verifica((await abre(t3)).has_account && (await aceita(t3)).status === 'sign_in' && (await aceita(t3, U.alvo)).status === 'sign_in', '[convite] um email que já tem conta só entra com a sua palavra-passe');
      const a = await aceita(t3, U.nova);
      verifica(a.status === 'ok' && /^[0-9]{6}$/.test(a.pin) && (await aceita(t3, U.nova)).status === 'invalid', '[convite] aceita uma só vez e recebe o PIN');
      m = (await tenta(`select access_overview('${E.A}') as v`)).linhas[0].v.members.find((x) => x.id === id);
      verifica(m.status === 'active' && m.active && !m.can_invite && m.invite === null, '[convite] depois de aceitar fica ativa');
      verifica((await dono(`select pin_sign_in('Nova Pessoa', $1, 'ip77') as r`, [a.pin]))[0].r.status === 'ok', '[convite] e o PIN abre');
      verifica((await tenta(`select set_account_active('${id}', false)`)).ok && (await tenta(`select access_overview('${E.A}') as v`)).linhas[0].v.members.find((x) => x.id === id).status === 'deactivated', '[pessoas] quem sai fica desativada');
      await dono(`update members set active = true where id = $1`, [id]);
      // só telefone
      const k = await junta({ first_name: 'Só', last_name: 'Telefone', email: '', phone: '+351 912 345 678', custom: { [f.id]: 'M' } });
      const ak = await aceita(k.linhas[0].r.token);
      verifica(ak.status === 'ok' && /^[0-9]{6}$/.test(ak.pin), '[convite] quem só tem telefone recebe só o PIN');
      const sem = await junta({ first_name: 'Mais', last_name: 'Tarde', email: 'm@t.pt', invite: false, custom: { [f.id]: 'M' } });
      verifica(sem.linhas[0].r.token === null && (await tenta(`select access_overview('${E.A}') as v`)).linhas[0].v.members.find((x) => x.id === sem.linhas[0].r.id).status === 'notInvited', '[pessoas] guardar sem convidar');
      // conta criada por nós e ainda sem dono: aceita sem palavra-passe antiga
      const t4 = (await tenta(`select invite_person('${sem.linhas[0].r.id}') as r`)).linhas[0].r.token;
      U.tarde = uid();
      await dono(`insert into auth.users (id, email) values ($1, 'm@t.pt')`, [U.tarde]);
      verifica((await aceita(t4)).status === 'ok', '[convite] email novo: aceita');
      const vis = (await tenta(`select save_people_view('${E.A}', 'Sala', '{"role":"any"}') as id`)).linhas[0].id;
      verifica((await tenta(`select set_default_people_view('${E.A}', '${vis}')`)).ok, '[vistas] o administrador define a vista por defeito');
      await q('reset role'); await q(`select set_config('request.jwt.claim.sub', $1, true)`, [U.chefe]); await q('set local role authenticated');
      const vv = (await tenta(`select access_overview('${E.A}') as v`)).linhas[0].v.views;
      verifica(vv.length === 1 && vv[0].is_default && !vv[0].mine && !(await tenta(`select archive_people_view('${vis}')`)).ok, '[vistas] os outros recebem-na e não a apagam');
      await q('reset role'); await q(`select set_config('request.jwt.claim.sub', $1, true)`, [U.nova]); await q('set local role authenticated');
      verifica((await tenta('select my_access() as a')).linhas[0].a[0].role_name === 'Employee' && !(await tenta(`select access_overview('${E.A}')`)).ok, '[convite] entra como Employee e não vê os outros');
      await q('reset role'); await q(`select set_config('request.jwt.claim.sub', $1, true)`, [U.adminA]); await q('set local role authenticated');
    });
  }
  // ============================================================ página de cada pessoa
  {
    const r = Object.fromEntries((await q('select key, id from roles where company_id = $1 and key is not null and voided_at is null', [E.A])).rows.map((x) => [x.key, x.id]));
    const rGestor = (await q(`insert into roles (company_id, name, visibility) values ($1, 'Gestor', 'stores') returning id`, [E.A])).rows[0].id;
    await q(`insert into grants (company_id, role_id, permission, value) select $1, $2, x, 'stores' from unnest(array['see_personal_info','edit_personal_info','documents','notes','record_items','edit_in_bulk']) x`, [E.A, rGestor]);
    const mGestor = await novo('gestor', rGestor, false), mSeco = await novo('seco', r.supervisor, false), mAna = await novo('ana', r.employee, false), mFora = await novo('fora', r.employee, false);
    await q(`update roles set visibility = 'stores' where id = $1`, [r.supervisor]);
    for (const [m, l] of [[mGestor, L.A], [mSeco, L.A], [mAna, L.A], [mFora, loja2]]) await q(`insert into member_stores (company_id, member_id, store_id) values ($1, $2, $3)`, [E.A, m, l]);
    const pAna = (await q(`insert into people (company_id, name, active) values ($1, 'Ana Página', true) returning id`, [E.A])).rows[0].id;
    await q(`update members set person_id = $1, joined_at = now() where id = $2`, [pAna, mAna]);
    const pag = (m = null) => tenta('select person_page($1, $2) as p', [E.A, m]);
    const grava = (changes, bulk = false, ok = null) => tenta('select save_people($1, $2, $3) as r', [E.A, JSON.stringify({ changes, bulk }), ok]);
    const um = (member, fields, bulk) => grava([{ member, fields }], bulk);
    const dono = async (sql, p) => { await q('reset role'); const x = (await q(sql, p)).rows; await q('set local role authenticated'); return x; };
    const passa = async (u) => { await q('reset role'); await q(`select set_config('request.jwt.claim.sub', $1, true)`, [U[u]]); await q('set local role authenticated'); };
    await q(`insert into member_details (company_id, member_id, iban, gross_pay_cents) values ($1, $2, 'PT50000201231234567890154', 100000)`, [E.A, mAna]);
    await q(`insert into person_notes (company_id, member_id, body) values ($1, $2, 'nota secreta')`, [E.A, mAna]);

    for (const papel of ['anon', 'donoA', 'staffA', 'fora', 'adminB', 'semEmpresa', 'pin']) await como(papel, async () => {
      verifica(!(await pag(mAna)).ok, `[página] ${papel} não abre a de outra pessoa`);
      verifica(!(await um(mAna, { nif: '123456789' })).ok && !(await um(mAna, { role: r.store_manager })).ok, `[página] ${papel} não muda outra pessoa`);
      verifica(!(await tenta('select people_table($1, $2)', [E.A, [mAna]])).ok, `[tabela] ${papel} não edita em tabela`);
      verifica(!(await tenta(`select hand_item($1, 'X')`, [mAna])).ok && !(await tenta(`select add_note($1, 'X')`, [mAna])).ok && !(await tenta('select new_pin($1)', [mAna])).ok, `[página] ${papel} não regista itens, notas nem PIN`);
      // donoA é uma função de ensaio que recebe a área "people"; na app essa área só abre a administradores.
      if (papel !== 'donoA') for (const t of ['member_details', 'person_notes', 'handed_items']) verifica((await tenta(`select id from ${t} where member_id = '${mAna}'`)).linhas.length === 0, `[página] ${papel} não lê ${t} pela base de dados`);
    });
    await como('ana', async () => {
      const x = (await pag()).linhas[0].p;
      verifica(x.is_me && x.fields.gross_pay === '1000.00' && x.items && x.notes === null && !JSON.stringify(x).includes('nota secreta'), '[página] a própria pessoa vê tudo de si, menos as notas');
      verifica(x.can.hr && !x.can.edit && !x.can.email && !x.can.access && !x.can.items && !x.can.documents && x.can.see_documents, '[página] …e só muda a ficha de RH');
      verifica((await um(mAna, { nif: '245 678 901', iban: 'PT50 0002 0123 1234 5678 9015 4' })).linhas[0]?.r.saved && (await pag()).linhas[0].p.fields.nif === '245678901', '[página] a própria pessoa muda a ficha de RH');
      for (const f of [{ gross_pay: '9999' }, { phone: '912345678' }, { start: '2020-01-01' }, { email: 'x@x.pt' }, { role: r.store_manager }, { all_stores: true }, { custom: {} }, { inventado: '1' }]) verifica(!(await um(mAna, f)).ok, `[página] a própria pessoa não muda ${Object.keys(f)[0]}`);
      verifica(!(await um(mAna, { nif: '12' })).ok && !(await um(mAna, { iban: 'PT50000201231234567890155' })).ok && !(await um(mAna, { niss: 'abc' })).ok, '[página] NIF, IBAN e NISS errados são recusados');
      verifica(!(await tenta(`select hand_item($1, 'X')`, [mAna])).ok && !(await tenta(`select add_note($1, 'X')`, [mAna])).ok && !(await tenta('select new_pin($1)', [mAna])).ok, '[página] …não regista itens nem notas sobre si');
      verifica(!(await tenta(`select set_my_pin($1, '111111')`, [E.A])).ok && (await tenta(`select set_my_pin($1, '482913')`, [E.A])).ok, '[página] muda o seu PIN, se não for fraco');
      for (const t of ['member_details', 'person_notes', 'handed_items']) verifica((await tenta(`select id from ${t}`)).linhas.length === 0, `[página] a própria pessoa não lê ${t} pela base de dados`);
    });
    await como('seco', async () => {
      const x = (await pag(mAna)).linhas[0].p;
      verifica(x.fields === null && x.custom === null && x.items === null && x.notes === null && !Object.values(x.can).some(Boolean), '[página] quem só vê a pessoa não recebe os dados dela');
      verifica(!(await um(mAna, { nif: '245678901' })).ok && !(await tenta('select people_table($1, $2)', [E.A, [mAna]])).ok, '[página] …nem os muda');
    });
    await como('gestor', async () => {
      const x = (await pag(mAna)).linhas[0].p;
      verifica(x.can.see && x.can.edit && x.can.notes && x.can.items && x.can.documents && !x.can.access && !x.can.email && !x.can.pin && x.notes.length === 1, '[página] quem tem as permissões novas usa-as');
      verifica((await um(mAna, { gross_pay: '1234.50', weekly_hours: '40', contract_type: 'permanent', phone: '+351 912 345 678' })).linhas[0]?.r.saved && (await pag(mAna)).linhas[0].p.fields.gross_pay === '1234.50', '[página] quem gere muda o resto');
      verifica(!(await um(mAna, { email: 'x@x.pt' })).ok && !(await um(mAna, { role: rGestor })).ok && !(await um(mAna, { all_stores: true })).ok, '[página] …não o email, a função nem as lojas');
      verifica(!(await um(mFora, { nif: '245678901' })).ok && !(await pag(mFora)).ok && !(await um(mAdmin, { nif: '245678901' })).ok, '[página] …nem quem é de outra loja, nem o administrador');
      verifica(!(await um(mGestor, { gross_pay: '9999' })).ok && (await pag(mGestor)).linhas[0].p.notes === null, '[página] …nem o seu próprio ordenado, e não vê notas sobre si');
      const i = (await tenta(`select hand_item($1, ' Chave ') as id`, [mAna])).linhas[0].id;
      verifica((await tenta('select return_item($1)', [i])).ok && !(await tenta('select return_item($1)', [i])).ok, '[itens] entregar e devolver, uma vez');
      verifica(!(await tenta(`select hand_item($1, 'X', current_date + 5)`, [mAna])).ok, '[itens] não se entrega no futuro');
      const i2 = (await tenta(`select hand_item($1, 'Farda', current_date - 3) as id`, [mAna])).linhas[0].id;
      verifica(!(await tenta('select return_item($1, current_date - 5)', [i2])).ok && !(await tenta('select return_item($1, current_date + 5)', [i2])).ok && (await tenta('select return_item($1, current_date - 1)', [i2])).ok, '[itens] não se devolve antes de entregar nem no futuro');
      verifica(!!i2 && (await tenta(`select add_note($1, 'Boa semana')`, [mAna])).ok && !(await tenta(`select add_note($1, ' ')`, [mAna])).ok && !(await tenta(`select add_note($1, 'X')`, [mFora])).ok && !(await tenta(`select hand_item($1, 'X')`, [mFora])).ok, '[notas] escreve sobre os das suas lojas');
      const t = (await tenta('select people_table($1, $2) as t', [E.A, [mAna, mFora, mAdmin]])).linhas[0].t;
      verifica(t.people.length === 1 && t.people[0].id === mAna, '[tabela] só recebe quem pode editar');
      verifica(!(await grava([{ member: mAna, fields: { address: 'Rua' } }, { member: mFora, fields: { address: 'Rua' } }], true)).ok && (await pag(mAna)).linhas[0].p.fields.address === '', '[tabela] ou grava tudo ou não grava nada');
      verifica((await um(mAna, { address: 'Rua' }, true)).linhas[0]?.r.saved, '[tabela] grava');
    });
    // Tipos de contrato: três de origem; o administrador acrescenta outros.
    const tipoB = (await q(`insert into contract_types (company_id, name) values ($1, 'Outra empresa') returning id`, [E.B])).rows[0].id;
    await como('adminA', async () => {
      const tipo = (await tenta(`select save_contract_type($1, null, ' Estágio  profissional ') as id`, [E.A])).linhas[0]?.id;
      verifica(!!tipo && !(await tenta(`select save_contract_type($1, null, 'estágio profissional')`, [E.A])).ok && !(await tenta(`select save_contract_type($1, null, ' ')`, [E.A])).ok, '[contratos] o administrador acrescenta um tipo, sem repetidos nem vazios');
      verifica((await tenta('select save_contract_type($1, $2, $3)', [E.A, tipo, 'Estágio'])).ok && !(await tenta('select save_contract_type($1, $2, $3)', [E.A, tipoB, 'Meu'])).ok, '[contratos] muda o nome; não o de outra empresa');
      const ov = (await tenta('select access_overview($1) as o', [E.A])).linhas[0].o;
      verifica(ov.contract_types.some((c) => c.id === tipo && c.name === 'Estágio') && (await pag(mAna)).linhas[0].p.contract_types.some((c) => c.id === tipo), '[contratos] a lista chega à app');
    });
    const tipo = (await q(`insert into contract_types (company_id, name) values ($1, 'Estágio') returning id`, [E.A])).rows[0].id;
    await como('gestor', async () => {
      verifica(!(await tenta(`select save_contract_type($1, null, 'X')`, [E.A])).ok, '[contratos] só o administrador acrescenta tipos');
      verifica((await um(mAna, { contract_type: tipo })).linhas[0]?.r.saved && (await pag(mAna)).linhas[0].p.fields.contract_type === tipo, '[contratos] um tipo da empresa grava');
      for (const v of ['internship', tipoB, '00000000-0000-0000-0000-000000000000', 'x']) verifica(!(await um(mAna, { contract_type: v })).ok, `[contratos] recusa ${v === tipoB ? 'um tipo de outra empresa' : v}`);
    });
    for (const papel of ['anon', 'staffA', 'adminB', 'pin']) await como(papel, async () => verifica(!(await tenta(`select save_contract_type($1, null, 'X')`, [E.A])).ok, `[contratos] ${papel} não acrescenta tipos`));
    await q(`update grants set voided_at = now() where role_id = $1 and permission in ('edit_in_bulk', 'notes', 'record_items')`, [rGestor]);
    await como('gestor', async () => {
      verifica(!(await um(mAna, { address: 'Rua' }, true)).ok && (await um(mAna, { address: 'Rua' })).ok, '[tabela] sem a permissão, não');
      verifica((await pag(mAna)).linhas[0].p.notes === null && !(await tenta(`select add_note($1, 'X')`, [mAna])).ok && !(await tenta(`select hand_item($1, 'X')`, [mAna])).ok, '[permissões] desligar notas e itens vale logo');
    });
    await como('adminA', async () => {
      const x = (await pag(mAna)).linhas[0].p;
      verifica(Object.entries(x.can).every(([k, v]) => v || k === 'invite'), '[página] o administrador pode tudo');
      const c = [{ member: mAna, fields: { role: r.store_manager, address: 'Outra' } }];
      const p = (await grava(c)).linhas[0].r;
      verifica(!p.saved && p.changes.length === 1 && (await pag(mAna)).linhas[0].p.role_id === r.employee, '[página] mudar a função mostra o que ganha e perde, sem gravar nada');
      verifica((await grava(c, false, p.confirm)).linhas[0].r.saved && (await pag(mAna)).linhas[0].p.role_id === r.store_manager, '[página] …confirmado, grava');
      verifica(!(await um(mAdmin, { role: r.employee })).ok && !(await um(mAna, { stores: [L.B] })).ok && !(await um(mAna, { stores: [] })).ok, '[página] nem a si próprio, nem lojas de outra empresa, nem nenhuma');
      const l = { type: 'add_store', store: loja2, members: [mAna] };
      const a1 = (await tenta('select change_access($1, $2) as r', [E.A, JSON.stringify(l)])).linhas[0].r;
      verifica(!a1.saved && (await tenta('select change_access($1, $2, $3) as r', [E.A, JSON.stringify(l), a1.confirm])).linhas[0].r.saved && (await pag(mAna)).linhas[0].p.stores.length === 2, '[lojas] juntar várias pessoas a uma loja');
      verifica(!(await tenta('select change_access($1, $2)', [E.A, JSON.stringify({ ...l, store: L.B })])).ok, '[lojas] …nunca à de outra empresa');
      const pin = (await tenta('select new_pin($1) as p', [mAna])).linhas[0]?.p;
      verifica(/^[0-9]{6}$/.test(pin ?? '') && !(await tenta('select new_pin($1)', [mAdmin])).ok, '[PIN] o administrador dá um PIN novo (o seu muda-o na sua página)');
      verifica((await um(mAna, { email: ' Novo.Ana@Teste.invalid ' })).ok && (await dono('select email from auth.users where id = $1', [U.ana]))[0].email === 'novo.ana@teste.invalid', '[email] muda também o email com que se entra');
      verifica((await dono(`select before ->> 'email' as a, after ->> 'email' as d from gioco.access_history where kind = 'email_changed' and member_id = $1`, [mAna])).some((h) => h.d === 'novo.ana@teste.invalid'), '[email] a mudança fica no histórico de acessos');
      verifica(!(await um(mAna, { email: 'gestor@teste.invalid' })).ok && !(await um(mAna, { email: '' })).ok && !(await um(mAna, { email: 'x' })).ok && !(await um(mAdmin, { email: 'y@y.pt' })).ok, '[email] não um já usado, vazio ou inválido, nem o seu');
      const nova = { first_name: 'Rita', last_name: 'Página', email: '', phone: '912000111', role: r.employee, stores: [L.A], hr_by: 'person', invite: true, details: { gross_pay: '1100', contract_type: 'fixed_term' },
        custom: Object.fromEntries((await tenta(`select id, options, type from custom_fields where company_id = '${E.A}' and required and voided_at is null`)).linhas.map((f) => [f.id, f.type === 'choice' ? f.options[0] : 'x'])) };
      const j = await tenta('select add_person($1, $2) as r', [E.A, JSON.stringify(nova)]);
      verifica(j.ok && (await pag(j.linhas[0].r.id)).linhas[0].p.fields.gross_pay === '1100.00', '[pessoas] o contrato fica logo preenchido');
      const h = `encode(sha256(convert_to('${j.linhas[0].r.token}', 'utf8')), 'hex')`;
      verifica((await dono(`select extract(day from expires_at - sent_at)::int as d from gioco.invites where token_hash = ${h}`))[0].d === 7, '[convite] dura 7 dias');
      const ac = async (d) => (await dono(`select invite_accept(${h}, null, $1) as r`, [JSON.stringify(d)]))[0].r;
      verifica((await ac({ nif: '1' })).status === 'invalid_nif' && (await ac({ gross_pay: '9' })).status === 'invalid_detail', '[convite] dados errados, ou que não são dela, não gastam o convite');
      const fim = await ac({ nif: '245678901', address: 'Rua X' });
      verifica(fim.status === 'ok' && (await pag(j.linhas[0].r.id)).linhas[0].p.fields.nif === '245678901', '[convite] a pessoa preenche a ficha de RH ao aceitar');
      await passa('ana');
      verifica((await tenta('select invite_accept($1, null, null)', ['x'])).ok === false, '[convite] …e ninguém o faz pela API');
    });
    // Mudar o email de outra pessoa (com que ela entra) é só de administradores, mesmo com a permissão.
    await q(`insert into grants (company_id, role_id, permission, value) values ($1, $2, 'edit_profile_email', 'company')`, [E.A, rGestor]);
    await como('gestor', async () => {
      verifica(!(await pag(mAna)).linhas[0].p.can.email && !(await um(mAna, { email: 'roubo@teste.invalid' })).ok, '[email] quem não é administrador não muda o email de outra pessoa');
    });
  }
  // PIN de alguém com tudo: nunca chega às áreas sensíveis
  U.pinAdmin = uid();
  await q(`insert into auth.users (id, email) values ($1, 'pin-admin@teste.invalid')`, [U.pinAdmin]);
  await q('update members set pin_user_id = $1 where id = $2', [U.pinAdmin, mAdmin]);
  {
    const dono = async () => { let r; await como('donoA', async () => { r = (await tenta('select i_own_the_platform() as o')).linhas[0]?.o; }); return r; };
    const antes = await dono();
    await q('insert into gioco.platform_owners (user_id) values ($1) on conflict do nothing', [U.donoA]);
    verifica(antes === false && await dono() === true, '[mapa] só o dono da plataforma vê o mapa');
    await q('delete from gioco.platform_owners where user_id = $1', [U.donoA]);
  }
  {
    const conta = async (amr) => {
      await q(`select set_config('request.jwt.claim.sub', $1, true)`, [U.pinAdmin]);
      await q(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify({ sub: U.pinAdmin, amr })]);
      return (await q('select count(*)::int as n from gioco.me($1)', [E.A])).rows[0].n;
    };
    verifica(await conta([{ method: 'otp' }]) === 1 && await conta([{ method: 'password' }]) === 0,
      '[pin] uma conta de PIN só vale entrando pelo PIN, nunca com palavra-passe');
  }
  await como('pinAdmin', async () => {
    const a = (await tenta('select my_access() as a')).linhas[0].a[0];
    verifica(!a.is_admin && ['banking', 'costs', 'team_sensitive', 'people', 'system', 'personal'].every((x) => a.areas[x] === '') && a.areas.settings === 'read' && a.areas.cash === 'write', '[pin] entrar com PIN nunca abre áreas sensíveis, nem ao administrador');
    verifica((await tenta('select id from bank_transactions')).linhas.length === 0, '[pin] …nem lendo a base de dados directamente');
    verifica(!(await tenta(`select admin_accounts('${E.A}')`)).ok && !(await tenta(`select access_overview('${E.A}')`)).ok && !(await tenta('select change_access($1, $2)', [E.A, JSON.stringify({ type: 'admin', member: mAlvo, admin: true })])).ok, '[pin] …nem gere pessoas');
  });

  // ============================================================ línguas
  const comLingua = async () => (await q(`select count(*)::int as n from members where language is not null`)).rows[0].n;
  const antes = await comLingua(); // the real Supabase may already have people with a language
  await como('donoA', async () => {
    verifica((await tenta(`select set_my_language('${E.A}', 'pt')`)).ok, '[línguas] cada pessoa escolhe a sua');
    const a = (await tenta('select my_access() as a')).linhas[0].a[0];
    verifica(a.language === 'pt' && a.company_language === 'en', '[línguas] a app recebe a da pessoa e a da empresa');
    verifica(!(await tenta(`select set_my_language('${E.A}', 'xxx')`)).ok, '[línguas] código inválido é recusado');
    await tenta(`select set_my_language('${E.B}', 'pt')`);
    await q('reset role');
    verifica(await comLingua() === antes + 1, '[línguas] só muda a da própria pessoa');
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
