// Aplica no Supabase (o do .env) as migrações de supabase/migrations que ainda faltam.
//   node aplicar-migracoes.mjs
import { abrir, aplicarMigracoes } from './lib/db.mjs';
const db = await abrir();
try {
  console.log('A aplicar migrações no Supabase…');
  await aplicarMigracoes(db);
  console.log('Feito.');
} finally { await db.close(); }
