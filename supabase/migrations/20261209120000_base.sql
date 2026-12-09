-- =====================================================================
-- GIOCO OS — base (passo 1 da mudança para o Supabase)
--
-- Regras de base que valem para TODAS as tabelas de negócio:
--   · empresa_id em todas; loja_id nas que dizem respeito a uma loja.
--   · Dinheiro em cêntimos (bigint, nome a acabar em _cent).
--   · Documentos com date; acontecimentos com timestamptz.
--   · Nunca apagar: anulado_em / anulado_por, e DELETE proibido a todos.
--   · Rasto: criado_em, criado_por, atualizado_em, atualizado_por
--     + tabela auditoria com o antes e o depois de cada alteração.
--   · Acesso controlado pela base de dados (RLS), por empresa e por papel.
--
-- Uma tabela de negócio declara só as suas colunas próprias e depois chama
-- gioco.preparar_tabela('nome', 'area', com_loja) — que acrescenta as
-- colunas comuns, liga RLS, as políticas, o rasto, a auditoria e o
-- bloqueio de DELETE. Assim nenhuma tabela fica esquecida.
-- =====================================================================

create schema if not exists gioco;
grant usage on schema gioco to authenticated, anon;

-- ---------------------------------------------------------------------
-- Papéis e áreas
-- ---------------------------------------------------------------------
-- Papéis: administrador · dono · gerente · staff
-- Áreas (cada tabela pertence a uma):
--   vendas · banco · fornecedores · custos · produto · stock · caixa ·
--   equipa · equipa_sensivel · loja · agenda · marca · pessoal ·
--   configuracao · sistema

create or replace function gioco.e_privilegiado() returns boolean
language sql stable as $$
  select current_user in ('postgres', 'service_role', 'supabase_admin')
$$;

-- Permissão por omissão de cada papel em cada área: '' | 'ler' | 'escrever'
-- (escrever inclui ler). A tabela permissoes pode mudar isto por papel ou
-- por pessoa (é o "ajuste página a página" da página de administrador).
create or replace function gioco.permissao_padrao(p_papel text, p_area text)
returns text language sql immutable as $$
  select case p_papel
    when 'administrador' then 'escrever'
    when 'dono' then case p_area
        when 'pessoal' then ''
        when 'sistema' then 'ler'
        else 'escrever' end
    when 'gerente' then case p_area
        when 'fornecedores' then 'escrever'
        when 'produto' then 'escrever'
        when 'stock' then 'escrever'
        when 'caixa' then 'escrever'
        when 'equipa' then 'escrever'
        when 'loja' then 'escrever'
        when 'marca' then 'escrever'
        when 'vendas' then 'ler'
        when 'configuracao' then 'ler'
        else '' end
    when 'staff' then case p_area
        when 'loja' then 'escrever'
        when 'caixa' then 'escrever'
        when 'stock' then 'escrever'
        when 'produto' then 'ler'
        when 'fornecedores' then 'ler'
        when 'equipa' then 'ler'
        when 'configuracao' then 'ler'
        else '' end
    else '' end
$$;

-- ---------------------------------------------------------------------
-- Colunas comuns, rasto, auditoria e proibição de apagar
-- ---------------------------------------------------------------------

-- Rasto: quem e quando criou / alterou / anulou.
create or replace function gioco.t_rasto() returns trigger
language plpgsql as $$
declare
  priv boolean := gioco.e_privilegiado();
begin
  if tg_op = 'INSERT' then
    if priv then
      -- A cópia do Firebase preserva as datas originais.
      new.criado_em := coalesce(new.criado_em, now());
    else
      new.criado_em := now();
      new.criado_por := auth.uid();
    end if;
    new.atualizado_em := coalesce(new.atualizado_em, new.criado_em);
    new.atualizado_por := coalesce(new.atualizado_por, new.criado_por);
    if new.anulado_em is not null and new.anulado_por is null and not priv then
      new.anulado_por := auth.uid();
    end if;
  else
    new.criado_em := old.criado_em;
    new.criado_por := old.criado_por;
    if (to_jsonb(new) ->> 'empresa_id') is distinct from (to_jsonb(old) ->> 'empresa_id') then
      raise exception 'Não se muda a empresa de um registo.';
    end if;
    new.atualizado_em := now();
    if not priv then
      new.atualizado_por := auth.uid();
      if new.anulado_em is not null and old.anulado_em is null then
        new.anulado_por := auth.uid();
      end if;
    end if;
  end if;
  return new;
end $$;

create or replace function gioco.t_proibir_apagar() returns trigger
language plpgsql as $$
begin
  raise exception 'No GIOCO OS nada se apaga: anula-se (anulado_em). Tabela %.', tg_table_name
    using errcode = '42501';
end $$;

create table if not exists public.auditoria (
  id          bigint generated always as identity primary key,
  empresa_id  uuid,
  tabela      text not null,
  registo_id  uuid,
  acao        text not null check (acao in ('INSERT', 'UPDATE')),
  antes       jsonb,
  depois      jsonb,
  quem        uuid,
  quando      timestamptz not null default now()
);
create index if not exists auditoria_empresa_quando on public.auditoria (empresa_id, quando desc);
create index if not exists auditoria_registo on public.auditoria (tabela, registo_id);
create index if not exists auditoria_quem on public.auditoria (quem, quando desc);

create or replace function gioco.t_auditoria() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  j_novo jsonb := to_jsonb(new);
  j_velho jsonb := case when tg_op = 'UPDATE' then to_jsonb(old) end;
begin
  -- A carga inicial vinda do Firebase não é uma "alteração": a cópia liga
  -- esta opção na sua própria sessão (só um papel privilegiado o pode fazer)
  -- e regista um único resumo da importação.
  if current_setting('gioco.sem_auditoria', true) = 'on'
     and (session_user in ('postgres', 'service_role', 'supabase_admin')) then
    return new;
  end if;
  if tg_op = 'UPDATE' and j_novo = j_velho then
    return new;
  end if;
  insert into public.auditoria (empresa_id, tabela, registo_id, acao, antes, depois, quem)
  values (
    case when tg_table_name = 'empresas' then (j_novo ->> 'id')::uuid
         else (j_novo ->> 'empresa_id')::uuid end,
    tg_table_name, (j_novo ->> 'id')::uuid, tg_op, j_velho, j_novo, auth.uid());
  return new;
end $$;

-- A própria auditoria também não se altera nem se apaga.
create or replace trigger auditoria_sem_alterar before update or delete on public.auditoria
  for each row execute function gioco.t_proibir_apagar();
create or replace trigger auditoria_sem_truncate before truncate on public.auditoria
  for each statement execute function gioco.t_proibir_apagar();

-- ---------------------------------------------------------------------
-- Empresas, lojas, membros, permissões
-- ---------------------------------------------------------------------
create table if not exists public.empresas (
  id         uuid primary key default gen_random_uuid(),
  nome       text not null,
  nif        text,
  ativa      boolean not null default true
);

create table if not exists public.membros (
  id          uuid primary key default gen_random_uuid(),
  empresa_id  uuid not null references public.empresas(id),
  user_id     uuid references auth.users(id),
  pessoa_id   uuid,               -- ligação à ficha da equipa (pessoas), quando existe
  nome        text not null,
  email       text,
  papel       text not null check (papel in ('administrador', 'dono', 'gerente', 'staff')),
  ativo       boolean not null default true,
  unique (empresa_id, user_id)
);

-- O papel de quem está ligado, nesta empresa (null = não pertence).
create or replace function gioco.meu_papel(p_empresa uuid) returns text
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  return (select m.papel from public.membros m
           where m.empresa_id = p_empresa and m.user_id = auth.uid()
             and m.ativo and m.anulado_em is null
           limit 1);
end $$;

create table if not exists public.permissoes (
  id            uuid primary key default gen_random_uuid(),
  empresa_id    uuid not null references public.empresas(id),
  papel         text check (papel in ('administrador', 'dono', 'gerente', 'staff')),
  membro_id     uuid references public.membros(id),
  area          text not null,
  pagina        text,             -- opcional: ajuste a uma página concreta (passo 4)
  nivel         text not null check (nivel in ('', 'ler', 'escrever')),
  check ((papel is null) <> (membro_id is null))
);

-- Pode o utilizador ligado ler/escrever esta área desta empresa?
-- Ordem: ajuste da pessoa > ajuste do papel > permissão por omissão.
-- O administrador pode sempre tudo (não há maneira de se trancar fora).
create or replace function gioco.pode(p_empresa uuid, p_area text, p_acao text)
returns boolean language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  v_papel text;
  v_membro uuid;
  v_nivel text;
begin
  select m.papel, m.id into v_papel, v_membro from public.membros m
   where m.empresa_id = p_empresa and m.user_id = auth.uid()
     and m.ativo and m.anulado_em is null
   limit 1;
  if v_papel is null then return false; end if;
  if v_papel = 'administrador' then return true; end if;

  select p.nivel into v_nivel from public.permissoes p
   where p.empresa_id = p_empresa and p.membro_id = v_membro and p.area = p_area
     and p.pagina is null and p.anulado_em is null
   order by p.atualizado_em desc limit 1;
  if v_nivel is null then
    select p.nivel into v_nivel from public.permissoes p
     where p.empresa_id = p_empresa and p.papel = v_papel and p.area = p_area
       and p.pagina is null and p.anulado_em is null
     order by p.atualizado_em desc limit 1;
  end if;
  v_nivel := coalesce(v_nivel, gioco.permissao_padrao(v_papel, p_area));

  return case p_acao
    when 'ler' then v_nivel in ('ler', 'escrever')
    when 'escrever' then v_nivel = 'escrever'
    else false end;
end $$;

grant execute on function gioco.pode(uuid, text, text) to authenticated;
grant execute on function gioco.meu_papel(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- O "molde": prepara qualquer tabela de negócio
-- ---------------------------------------------------------------------
create table if not exists gioco.tabelas (
  tabela   text primary key,
  area     text not null,
  com_loja boolean not null
);

create or replace function gioco.preparar_tabela(p_tabela text, p_area text, p_com_loja boolean default false)
returns void language plpgsql as $$
declare
  t text := format('public.%I', p_tabela);
begin
  if p_tabela <> 'empresas' then
    execute format('alter table %s add column if not exists empresa_id uuid not null references public.empresas(id)', t);
    execute format('create index if not exists %I on %s (empresa_id)', p_tabela || '_empresa', t);
    -- chave_origem: de onde veio o registo (ex.: o caminho no Firebase).
    -- É o que torna a cópia repetível sem duplicar.
    execute format('alter table %s add column if not exists chave_origem text', t);
    execute format('create unique index if not exists %I on %s (empresa_id, chave_origem)', p_tabela || '_origem', t);
  end if;
  if p_com_loja then
    execute format('alter table %s add column if not exists loja_id uuid', t);
    execute format('alter table %s drop constraint if exists %I', t, p_tabela || '_loja_da_empresa');
    -- a loja tem de ser da MESMA empresa do registo
    execute format('alter table %s add constraint %I foreign key (empresa_id, loja_id) references public.lojas(empresa_id, id)',
                   t, p_tabela || '_loja_da_empresa');
  end if;
  execute format('alter table %s add column if not exists anulado_em timestamptz', t);
  execute format('alter table %s add column if not exists anulado_por uuid', t);
  execute format('alter table %s add column if not exists criado_em timestamptz not null default now()', t);
  execute format('alter table %s add column if not exists criado_por uuid', t);
  execute format('alter table %s add column if not exists atualizado_em timestamptz not null default now()', t);
  execute format('alter table %s add column if not exists atualizado_por uuid', t);

  -- Acesso
  execute format('alter table %s enable row level security', t);
  execute format('revoke all on %s from anon, authenticated', t);
  execute format('grant select, insert, update on %s to authenticated', t);

  execute format('drop policy if exists ler on %s', t);
  execute format('drop policy if exists inserir on %s', t);
  execute format('drop policy if exists alterar on %s', t);
  if p_tabela = 'empresas' then
    execute format('create policy ler on %s for select to authenticated using (gioco.meu_papel(id) is not null)', t);
    execute format('create policy alterar on %s for update to authenticated using (gioco.pode(id, %L, ''escrever'')) with check (gioco.pode(id, %L, ''escrever''))', t, p_area, p_area);
    -- criar empresas novas: só pela página de administrador (mais tarde), com service role
  else
    execute format('create policy ler on %s for select to authenticated using (gioco.pode(empresa_id, %L, ''ler''))', t, p_area);
    execute format('create policy inserir on %s for insert to authenticated with check (gioco.pode(empresa_id, %L, ''escrever''))', t, p_area);
    execute format('create policy alterar on %s for update to authenticated using (gioco.pode(empresa_id, %L, ''escrever'')) with check (gioco.pode(empresa_id, %L, ''escrever''))', t, p_area, p_area);
  end if;
  -- Sem política de DELETE: ninguém apaga. E o trigger trava até quem
  -- contorna a RLS (service role, scripts).

  -- Triggers
  execute format('drop trigger if exists rasto on %s', t);
  execute format('create trigger rasto before insert or update on %s for each row execute function gioco.t_rasto()', t);
  execute format('drop trigger if exists auditoria on %s', t);
  execute format('create trigger auditoria after insert or update on %s for each row execute function gioco.t_auditoria()', t);
  execute format('drop trigger if exists proibir_apagar on %s', t);
  execute format('create trigger proibir_apagar before delete on %s for each row execute function gioco.t_proibir_apagar()', t);
  execute format('drop trigger if exists proibir_truncate on %s', t);
  execute format('create trigger proibir_truncate before truncate on %s for each statement execute function gioco.t_proibir_apagar()', t);

  insert into gioco.tabelas (tabela, area, com_loja) values (p_tabela, p_area, p_com_loja)
  on conflict (tabela) do update set area = excluded.area, com_loja = excluded.com_loja;
end $$;

-- ---------------------------------------------------------------------
-- Tabelas de base
-- ---------------------------------------------------------------------
select gioco.preparar_tabela('empresas', 'configuracao');

create table if not exists public.lojas (
  id          uuid primary key default gen_random_uuid(),
  codigo      text not null,           -- 'sb154'
  nome        text not null,
  morada      text,
  dados       jsonb not null default '{}'
);
select gioco.preparar_tabela('lojas', 'configuracao');
alter table public.lojas drop constraint if exists lojas_empresa_id_id_key;
alter table public.lojas add constraint lojas_empresa_id_id_key unique (empresa_id, id);
create unique index if not exists lojas_codigo on public.lojas (empresa_id, codigo);

select gioco.preparar_tabela('membros', 'sistema');
select gioco.preparar_tabela('permissoes', 'sistema');

create table if not exists public.configuracao (
  id         uuid primary key default gen_random_uuid(),
  chave      text not null,     -- ex.: 'corte_dia_operacao_h', 'debitos_fixos_especiais'
  valor      jsonb not null,
  descricao  text
);
select gioco.preparar_tabela('configuracao', 'configuracao');
create unique index if not exists configuracao_chave on public.configuracao (empresa_id, chave) where anulado_em is null;

create table if not exists public.estado_programas (
  id                  uuid primary key default gen_random_uuid(),
  programa            text not null,     -- 'eb_sync', 'efatura', 'saft_auto', 'copia_seguranca'…
  ultima_execucao     timestamptz,
  ultimo_ok           timestamptz,
  resultado           text,              -- 'ok' | 'aviso' | 'falhou'
  detalhe             text,
  chave_expira_em     timestamptz,       -- prazos de chaves/segredos que expiram
  dados               jsonb not null default '{}'
);
select gioco.preparar_tabela('estado_programas', 'sistema');
create unique index if not exists estado_programas_programa on public.estado_programas (empresa_id, programa);

-- Auditoria: lê quem tem a área "sistema" (administrador e dono).
alter table public.auditoria enable row level security;
revoke all on public.auditoria from anon, authenticated;
grant select on public.auditoria to authenticated;
drop policy if exists ler on public.auditoria;
create policy ler on public.auditoria for select to authenticated
  using (gioco.pode(empresa_id, 'sistema', 'ler'));
