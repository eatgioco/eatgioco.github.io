// Ligação à base de dados: o Supabase verdadeiro (pg) ou uma base local de
// ensaio em memória (PGlite) com um "imitador" do que o Supabase traz de série
// (papéis anon/authenticated/service_role, auth.users, auth.uid(), storage).
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { PASTA_SUPABASE, lerEnv, exigir } from './env.mjs';

export const PASTA_MIGRACOES = join(PASTA_SUPABASE, 'migrations');

const SHIM_SUPABASE = `
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth; create schema storage; create schema extensions;
create table auth.users (id uuid primary key, email text);
create or replace function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to authenticated, anon;
grant execute on function auth.uid() to authenticated, anon;
create table storage.buckets (id text primary key, name text, public boolean);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text, owner uuid);
alter table storage.objects enable row level security;
grant usage on schema storage to authenticated;
grant select, insert, update, delete on storage.objects to authenticated;
`;

export async function abrir({ local = false } = {}) {
  if (local) {
    const { PGlite } = await import('@electric-sql/pglite');
    const { pgcrypto } = await import('@electric-sql/pglite/contrib/pgcrypto');
    // GIOCO_LOCAL_DIR: ensaio numa base local guardada em disco (para ensaiar
    // migrações por cima de dados já copiados). Sem ela, base em memória.
    const dir = process.env.GIOCO_LOCAL_DIR;
    const { existsSync } = await import('node:fs');
    const nova = !dir || !existsSync(dir);
    const pg = dir ? new PGlite(dir, { extensions: { pgcrypto } }) : new PGlite({ extensions: { pgcrypto } });
    if (nova) await pg.exec(SHIM_SUPABASE);
    return {
      local: true,
      async query(sql, params) { return params ? pg.query(sql, params) : (await pg.exec(sql)).at(-1) ?? { rows: [] }; },
      async exec(sql) { await pg.exec(sql); },
      async close() { await pg.close(); },
    };
  }
  const env = lerEnv();
  exigir(env, ['SUPABASE_DB_URL']);
  const { default: pgmod } = await import('pg');
  const client = new pgmod.Client({ connectionString: env.SUPABASE_DB_URL, ssl: { rejectUnauthorized: false } });
  await client.connect();
  return {
    local: false,
    query: (sql, params) => client.query(sql, params),
    exec: (sql) => client.query(sql),
    close: () => client.end(),
  };
}

export function listarMigracoes() {
  return readdirSync(PASTA_MIGRACOES).filter((f) => f.endsWith('.sql')).sort()
    .map((f) => ({ versao: f.split('_')[0], nome: f.replace(/^\d+_|\.sql$/g, ''), ficheiro: f, sql: readFileSync(join(PASTA_MIGRACOES, f), 'utf8') }));
}

// Aplica as migrações que faltam. Regista-as na mesma tabela que o Supabase
// CLI usa (supabase_migrations.schema_migrations), para o CLI as reconhecer.
export async function aplicarMigracoes(db, { log = console.log, ate = process.env.GIOCO_MIGRACOES_ATE || null } = {}) {
  await db.exec(`create schema if not exists supabase_migrations;
    create table if not exists supabase_migrations.schema_migrations (version text primary key, statements text[], name text);`);
  const feitas = new Set((await db.query('select version from supabase_migrations.schema_migrations')).rows.map((r) => r.version));
  for (const m of listarMigracoes()) {
    if (ate && m.versao > ate) continue; // ensaio: só até esta versão
    if (feitas.has(m.versao)) { log(`  já aplicada: ${m.ficheiro}`); continue; }
    await db.exec('begin');
    try {
      await db.exec(m.sql);
      await db.query('insert into supabase_migrations.schema_migrations (version, name, statements) values ($1, $2, $3)', [m.versao, m.nome, [m.sql]]);
      await db.exec('commit');
      log(`  aplicada: ${m.ficheiro}`);
    } catch (e) {
      await db.exec('rollback');
      throw new Error(`Falhou a migração ${m.ficheiro}: ${e.message}`);
    }
  }
}
