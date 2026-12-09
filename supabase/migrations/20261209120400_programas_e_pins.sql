-- Passo 3 da mudança: acesso dos programas de fora e PINs da app da loja.
--
-- 1) Programas de fora (sincronização do banco, e-Fatura, SAF-T, pontes da loja,
--    cópia de segurança) escrevem pela API do Supabase com a chave secreta, que
--    corre como o papel service_role. Neste projecto o service_role NÃO recebe
--    por omissão ler/inserir/alterar nas tabelas novas, por isso é dado aqui —
--    e nunca DELETE nem TRUNCATE: apagar continua proibido para todos.
--
-- 2) PINs da app da loja: saem da tabela loja_app_teste (onde iam em SHA-256,
--    que para 6 dígitos se adivinha em segundos) para uma tabela própria, na área
--    dos dados sensíveis, guardados com bcrypt. Ninguém lê o hash pela API: a app
--    pergunta "este PIN está certo?" à função verificar_pin_loja().

-- ------------------------------------------------------------ 1. service_role
alter function gioco.preparar_tabela(text, text, boolean) rename to preparar_tabela_base;

create or replace function gioco.preparar_tabela(p_tabela text, p_area text, p_com_loja boolean default false)
returns void language plpgsql as $$
begin
  perform gioco.preparar_tabela_base(p_tabela, p_area, p_com_loja);
  execute format('revoke all on public.%I from service_role', p_tabela);
  execute format('grant select, insert, update on public.%I to service_role', p_tabela);
end $$;

do $$
declare r record;
begin
  for r in select tabela from gioco.tabelas loop
    execute format('revoke all on public.%I from service_role', r.tabela);
    execute format('grant select, insert, update on public.%I to service_role', r.tabela);
  end loop;
end $$;

grant usage on schema gioco to service_role;
grant select on public.vendas_por_dia, public.vendas_por_mes, public.vendas_por_semana,
  public.vendas_por_hora, public.vendas_por_turno, public.caixa_por_mes, public.banco_por_mes,
  public.custos_por_mes to service_role;
-- a auditoria lê-se, nunca se escreve à mão
grant select on public.auditoria to service_role;

-- ------------------------------------------------------------ 2. PINs
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.loja_pins (
  id          uuid primary key default gen_random_uuid(),
  pessoa_id   uuid not null references public.pessoas(id),
  pin_hash    text not null,          -- bcrypt; nunca o PIN, nunca SHA-256 sozinho
  definido_em timestamptz,
  dados       jsonb not null default '{}'
);
select gioco.preparar_tabela('loja_pins', 'equipa_sensivel');
-- Nem o administrador lê o hash pela API: a tabela só se toca pelas funções abaixo.
revoke all on public.loja_pins from authenticated;
create unique index if not exists loja_pins_pessoa on public.loja_pins (empresa_id, pessoa_id) where anulado_em is null;

-- O texto que vai ao bcrypt. Para os PINs que vieram do Firebase só se conhece
-- SHA-256("chaveFirebaseDaPessoa:PIN"), por isso o bcrypt é feito sobre esse
-- SHA-256 — e um PIN novo segue a mesma regra, para haver uma só verificação.
create or replace function gioco.pin_pre(p_pessoa uuid, p_pin text) returns text
language sql stable security definer set search_path = public, extensions as $$
  select encode(extensions.digest(
    coalesce((select substr(p.chave_origem, 9) from public.pessoas p
              where p.id = p_pessoa and p.chave_origem like 'pessoas/%'), p_pessoa::text)
    || ':' || p_pin, 'sha256'), 'hex')
$$;
revoke all on function gioco.pin_pre(uuid, text) from public;

-- A app da loja pergunta se o PIN está certo. Só responde a quem é da mesma
-- empresa e pode ler a área da loja.
create or replace function public.verificar_pin_loja(p_pessoa uuid, p_pin text) returns boolean
language plpgsql stable security definer set search_path = public, extensions as $$
declare
  h text; emp uuid;
begin
  select empresa_id into emp from public.pessoas where id = p_pessoa;
  if emp is null or not gioco.pode(emp, 'loja', 'ler') then return false; end if;
  select pin_hash into h from public.loja_pins
   where pessoa_id = p_pessoa and anulado_em is null order by criado_em desc limit 1;
  if h is null or p_pin !~ '^[0-9]{6}$' then return false; end if;
  return extensions.crypt(gioco.pin_pre(p_pessoa, p_pin), h) = h;
end $$;
revoke all on function public.verificar_pin_loja(uuid, text) from public, anon;
grant execute on function public.verificar_pin_loja(uuid, text) to authenticated;

-- Definir ou repor um PIN: só quem escreve nos dados sensíveis da equipa
-- (administrador e dono). O PIN antigo é anulado, nunca apagado.
create or replace function public.definir_pin_loja(p_pessoa uuid, p_pin text) returns void
language plpgsql volatile security definer set search_path = public, extensions as $$
declare emp uuid;
begin
  select empresa_id into emp from public.pessoas where id = p_pessoa;
  if emp is null or not gioco.pode(emp, 'equipa_sensivel', 'escrever') then
    raise exception 'Sem permissão para definir PINs.';
  end if;
  if p_pin !~ '^[0-9]{6}$' or p_pin in ('000000', '123456') or p_pin ~ '^(.)\1{5}$' then
    raise exception 'PIN fraco ou inválido: têm de ser 6 dígitos, não sequenciais nem repetidos.';
  end if;
  update public.loja_pins set anulado_em = now() where pessoa_id = p_pessoa and anulado_em is null;
  insert into public.loja_pins (empresa_id, pessoa_id, pin_hash, definido_em)
  values (emp, p_pessoa, extensions.crypt(gioco.pin_pre(p_pessoa, p_pin), extensions.gen_salt('bf', 10)), now());
end $$;
revoke all on function public.definir_pin_loja(uuid, text) from public, anon;
grant execute on function public.definir_pin_loja(uuid, text) to authenticated;
