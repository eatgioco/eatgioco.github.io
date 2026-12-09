-- =====================================================================
-- GIOCO OS — totais calculados pela base de dados (vistas)
-- Os totais deixam de ser guardados à mão: saem daqui.
-- security_invoker = as vistas respeitam a RLS de quem as lê.
-- =====================================================================

create or replace view public.vendas_por_dia with (security_invoker = true) as
select empresa_id, loja_id, dia_operacao,
       sum(total_cent)::bigint as total_cent,
       count(*)::integer       as documentos
from public.vendas_documentos
where anulado_em is null
group by empresa_id, loja_id, dia_operacao;

create or replace view public.vendas_por_mes with (security_invoker = true) as
select empresa_id, loja_id, to_char(dia_operacao, 'YYYY-MM') as mes,
       sum(total_cent)::bigint as total_cent,
       count(*)::integer       as documentos,
       count(distinct dia_operacao)::integer as dias
from public.vendas_documentos
where anulado_em is null
group by empresa_id, loja_id, to_char(dia_operacao, 'YYYY-MM');

create or replace view public.vendas_por_semana with (security_invoker = true) as
select empresa_id, loja_id, date_trunc('week', dia_operacao)::date as semana_inicio,
       sum(total_cent)::bigint as total_cent, count(*)::integer as documentos
from public.vendas_documentos
where anulado_em is null
group by empresa_id, loja_id, date_trunc('week', dia_operacao);

-- Por hora e por turno só a partir dos documentos que trazem a hora do
-- fecho (emitido_em). O histórico vindo do Firebase não a tem por talão:
-- para esse período, o "por hora" vive em vendas_dias.resumo.
create or replace view public.vendas_por_hora with (security_invoker = true) as
select empresa_id, loja_id, dia_operacao,
       extract(hour from emitido_em at time zone 'Europe/Lisbon')::integer as hora,
       sum(total_cent)::bigint as total_cent, count(*)::integer as documentos
from public.vendas_documentos
where anulado_em is null and emitido_em is not null
group by 1, 2, 3, 4;

create or replace view public.vendas_por_turno with (security_invoker = true) as
select v.empresa_id, v.loja_id, v.dia_operacao,
       case when extract(hour from v.emitido_em at time zone 'Europe/Lisbon')
                 between 5 and coalesce((c.valor ->> 'fim_turno_1_h')::int, 15) - 1
            then 1 else 2 end as turno,
       sum(v.total_cent)::bigint as total_cent, count(*)::integer as documentos
from public.vendas_documentos v
left join public.configuracao c
  on c.empresa_id = v.empresa_id and c.chave = 'turnos' and c.anulado_em is null
where v.anulado_em is null and v.emitido_em is not null
group by 1, 2, 3, 4;

create or replace view public.caixa_por_mes with (security_invoker = true) as
select empresa_id, loja_id,
       to_char(data_hora at time zone 'Europe/Lisbon', 'YYYY-MM') as mes,
       sum(case when tipo = 'entrada' then valor_cent else 0 end)::bigint as entradas_cent,
       sum(case when tipo = 'saida'   then valor_cent else 0 end)::bigint as saidas_cent,
       count(*)::integer as movimentos
from public.caixa_movimentos
where anulado_em is null and data_hora is not null
group by 1, 2, 3;

create or replace view public.banco_por_mes with (security_invoker = true) as
select m.empresa_id, c.codigo as conta, to_char(m.data_movimento, 'YYYY-MM') as mes,
       sum(case when m.indicador = 'CRDT' then m.valor_cent else 0 end)::bigint as creditos_cent,
       sum(case when m.indicador = 'DBIT' then m.valor_cent else 0 end)::bigint as debitos_cent,
       count(*)::integer as movimentos
from public.banco_movimentos m
join public.contas_bancarias c on c.id = m.conta_id
where m.anulado_em is null
group by 1, 2, 3;

create or replace view public.custos_por_mes with (security_invoker = true) as
select empresa_id, mes, coalesce(rubrica, 'semRubrica') as rubrica,
       sum(coalesce(valor_cent, 0))::bigint as total_cent,
       count(*)::integer as registos
from public.custos
where anulado_em is null
group by 1, 2, 3;

grant select on public.vendas_por_dia, public.vendas_por_mes, public.vendas_por_semana,
  public.vendas_por_hora, public.vendas_por_turno, public.caixa_por_mes,
  public.banco_por_mes, public.custos_por_mes to authenticated;
