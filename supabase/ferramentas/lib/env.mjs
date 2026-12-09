// Lê o .env da raiz do repositório (sem bibliotecas). Nunca imprime valores.
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

export const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
export const PASTA_SUPABASE = join(RAIZ, 'supabase');
export const PASTA_RELATORIOS = join(PASTA_SUPABASE, 'relatorios');

export function lerEnv() {
  const f = join(RAIZ, '.env');
  const env = {};
  if (existsSync(f)) {
    for (const linha of readFileSync(f, 'utf8').split(/\r?\n/)) {
      const m = linha.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && !linha.trim().startsWith('#')) env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  }
  return { ...env, ...Object.fromEntries(Object.entries(process.env).filter(([k]) => k.startsWith('SUPABASE_') || k.startsWith('FIREBASE_'))) };
}

export function exigir(env, nomes) {
  const faltam = nomes.filter((n) => !env[n]);
  if (faltam.length) {
    console.error(`\nFalta preencher no ficheiro .env: ${faltam.join(', ')}\n(ver .env.exemplo — cada linha diz onde encontrar o valor no Supabase)\n`);
    process.exit(2);
  }
}
