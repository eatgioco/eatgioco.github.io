// Ligação à base de dados: o Supabase verdadeiro (pg) ou uma base local de
// ensaio em memória (PGlite) com um "imitador" do que o Supabase traz de série
// (papéis anon/authenticated/service_role, auth.users, auth.uid(), storage).
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import net from 'node:net';
import { Duplex } from 'node:stream';
import { PASTA_SUPABASE, lerEnv, exigir } from './env.mjs';

export const PASTA_MIGRACOES = join(PASTA_SUPABASE, 'migrations');

const SHIM_SUPABASE = `
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth; create schema storage; create schema extensions;
create table auth.users (id uuid primary key, email text, last_sign_in_at timestamptz);
create or replace function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to authenticated, anon;
grant execute on function auth.uid() to authenticated, anon;
create or replace function auth.jwt() returns jsonb language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
grant execute on function auth.jwt() to authenticated, anon;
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
  const opcoes = { connectionString: env.SUPABASE_DB_URL, ssl: { rejectUnauthorized: false } };
  const proxy = proxyPara(new URL(env.SUPABASE_DB_URL).hostname);
  if (proxy) opcoes.stream = () => new TunelProxy(proxy);
  const client = new pgmod.Client(opcoes);
  await client.connect();
  return {
    local: false,
    query: (sql, params) => client.query(sql, params),
    exec: (sql) => client.query(sql),
    close: () => client.end(),
  };
}

// Dentro da sandbox do Claude Code a rede só sai pelo proxy HTTP local
// (HTTPS_PROXY). O Postgres não é HTTP, por isso abre-se um túnel com CONNECT e
// o pg fala por dentro dele (o TLS do Postgres continua de ponta a ponta).
// Fora da sandbox (sem HTTPS_PROXY) a ligação é directa, como sempre.
function proxyPara(host) {
  const p = process.env.HTTPS_PROXY || process.env.https_proxy;
  if (!p) return null;
  const sem = (process.env.NO_PROXY || process.env.no_proxy || '').split(',').map((x) => x.trim()).filter(Boolean);
  if (sem.some((x) => host === x || host.endsWith('.' + x.replace(/^\./, '')))) return null;
  return new URL(p);
}
class TunelProxy extends Duplex {
  constructor(proxy) { super(); this.proxy = proxy; this.sock = null; }
  connect(port, host) {
    const s = net.connect(Number(this.proxy.port), this.proxy.hostname);
    const auth = this.proxy.username
      ? `Proxy-Authorization: Basic ${Buffer.from(decodeURIComponent(this.proxy.username) + ':' + decodeURIComponent(this.proxy.password)).toString('base64')}\r\n` : '';
    s.once('connect', () => s.write(`CONNECT ${host}:${port} HTTP/1.1\r\nHost: ${host}:${port}\r\n${auth}\r\n`));
    let buf = Buffer.alloc(0);
    const cabecalho = (d) => {
      buf = Buffer.concat([buf, d]);
      const fim = buf.indexOf('\r\n\r\n');
      if (fim < 0) return;
      s.off('data', cabecalho);
      const linha = buf.subarray(0, buf.indexOf('\r\n')).toString();
      if (!/^HTTP\/1\.[01] 200/.test(linha)) { this.destroy(new Error(`o proxy recusou a ligação a ${host}:${port} (${linha})`)); s.destroy(); return; }
      this.sock = s;
      s.on('data', (x) => { if (!this.push(x)) s.pause(); });
      s.on('end', () => this.push(null));
      s.on('error', (e) => this.destroy(e));
      const resto = buf.subarray(fim + 4);
      if (resto.length) this.push(resto);
      this.emit('connect');
    };
    s.on('data', cabecalho);
    s.once('error', (e) => this.destroy(e));
    return this;
  }
  _read() { this.sock?.resume(); }
  _write(chunk, enc, cb) { this.sock.write(chunk, enc, cb); }
  _final(cb) { this.sock?.end(); cb(); }
  _destroy(e, cb) { this.sock?.destroy(); cb(e); }
  setNoDelay() { return this; }
  setKeepAlive() { return this; }
  ref() { return this; }
  unref() { return this; }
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
