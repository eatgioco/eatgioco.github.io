-- =====================================================================
-- GIOCO OS — tabelas de negócio (secção 3 do desenho)
--
-- Cada tabela tem as colunas que interessam para ligar, somar e filtrar
-- (dinheiro em cêntimos, datas, ligações) e uma coluna `dados` (jsonb)
-- com o resto dos campos do registo original, para nada se perder.
-- As colunas comuns (empresa_id, loja_id, chave_origem, anulado_*, rasto)
-- vêm do gioco.preparar_tabela().
-- =====================================================================

-- ============================ VENDAS =================================
create table if not exists public.saft_importacoes (
  id            uuid primary key default gen_random_uuid(),
  ficheiro      text,
  origem        text,          -- 'vendas.html' | 'jarvis' | 'saft_auto' | 'firebase'
  importado_em  timestamptz,
  dia_inicio    date,
  dia_fim       date,
  documentos    integer,
  total_cent    bigint,
  dados         jsonb not null default '{}'
);
select gioco.preparar_tabela('saft_importacoes', 'vendas', true);

create table if not exists public.produtos (
  id            uuid primary key default gen_random_uuid(),
  codigo        text not null,         -- código ZoneSoft
  descricao     text,
  categoria     text,
  subcategoria  text,
  receita_id    uuid,                  -- ligação à ficha técnica (preenchida no passo 4)
  dados         jsonb not null default '{}'
);
select gioco.preparar_tabela('produtos', 'vendas');
create unique index if not exists produtos_codigo on public.produtos (empresa_id, codigo);

create table if not exists public.vendas_documentos (
  id                 uuid primary key default gen_random_uuid(),
  numero             text not null,      -- InvoiceNo, ex.: 'FS 1A2601/9539'
  tipo_documento     text,               -- FS | FR | NC…
  dia_operacao       date not null,      -- corte às 5h (configuração)
  dia_fiscal         date,               -- data do documento no SAF-T
  emitido_em         timestamptz,        -- SystemEntryDate (hora do fecho)
  total_cent         bigint not null,    -- bruto, com IVA
  liquido_cent       bigint,
  meio_pagamento     text,               -- CD | OU | NU | CC…
  saft_importacao_id uuid references public.saft_importacoes(id),
  dados              jsonb not null default '{}'
);
select gioco.preparar_tabela('vendas_documentos', 'vendas', true);
create unique index if not exists vendas_documentos_numero on public.vendas_documentos (empresa_id, numero);
create index if not exists vendas_documentos_dia on public.vendas_documentos (empresa_id, dia_operacao);

create table if not exists public.vendas_linhas (
  id             uuid primary key default gen_random_uuid(),
  documento_id   uuid not null references public.vendas_documentos(id),
  linha          integer,
  produto_codigo text,
  descricao      text,
  quantidade     numeric,
  total_cent     bigint,
  iva_pct        numeric,
  dados          jsonb not null default '{}'
);
select gioco.preparar_tabela('vendas_linhas', 'vendas', true);
create index if not exists vendas_linhas_doc on public.vendas_linhas (documento_id);

-- Resumo de cada dia tal como a importação do SAF-T o calcula hoje
-- (produtos vendidos, por hora, por meio de pagamento, attach, pares…).
-- O Firebase não guarda as linhas por talão — só estes agregados do dia —
-- por isso o histórico vem para aqui e nada se perde.
create table if not exists public.vendas_dias (
  id            uuid primary key default gen_random_uuid(),
  dia_operacao  date not null,
  total_cent    bigint not null,
  liquido_cent  bigint,
  documentos    integer,
  ficheiro      text,
  importado_em  timestamptz,
  resumo        jsonb not null default '{}'  -- o payload completo do dia
);
select gioco.preparar_tabela('vendas_dias', 'vendas', true);
create unique index if not exists vendas_dias_dia on public.vendas_dias (empresa_id, loja_id, dia_operacao);

create table if not exists public.contexto_diario (
  id     uuid primary key default gen_random_uuid(),
  dia    date not null,
  dados  jsonb not null default '{}'       -- calendário, meteo, meteoPrevisao
);
select gioco.preparar_tabela('contexto_diario', 'vendas', true);

-- ========================= BANCO E AT (factos) =======================
create table if not exists public.contas_bancarias (
  id      uuid primary key default gen_random_uuid(),
  codigo  text not null,      -- 'abanca' | 'revolut'
  nome    text not null,
  iban    text,
  moeda   text not null default 'EUR',
  ativa   boolean not null default true,
  dados   jsonb not null default '{}'
);
select gioco.preparar_tabela('contas_bancarias', 'banco');
create unique index if not exists contas_bancarias_codigo on public.contas_bancarias (empresa_id, codigo);

create table if not exists public.banco_movimentos (
  id                uuid primary key default gen_random_uuid(),
  conta_id          uuid not null references public.contas_bancarias(id),
  referencia        text not null,          -- entry_reference (chave do movimento)
  data_movimento    date not null,          -- booking_date
  data_valor        date,
  indicador         text not null check (indicador in ('CRDT', 'DBIT')),
  valor_cent        bigint not null,        -- sempre positivo; o indicador diz o sentido
  descritivo        text,
  saldo_apos_cent   bigint,
  estado_banco      text,                   -- BOOK | PDNG
  resposta          jsonb,                  -- resposta original COMPLETA do banco (nunca se altera)
  resumo            jsonb not null default '{}'  -- a versão curta que as páginas usam hoje
);
select gioco.preparar_tabela('banco_movimentos', 'banco');
create unique index if not exists banco_movimentos_ref on public.banco_movimentos (empresa_id, conta_id, referencia);
create index if not exists banco_movimentos_data on public.banco_movimentos (empresa_id, data_movimento);

create table if not exists public.banco_saldos (
  id            uuid primary key default gen_random_uuid(),
  conta_id      uuid not null references public.contas_bancarias(id),
  data          date not null,
  saldo_cent    bigint not null,
  atualizado_em_banco timestamptz,
  resposta      jsonb
);
select gioco.preparar_tabela('banco_saldos', 'banco');
create unique index if not exists banco_saldos_data on public.banco_saldos (empresa_id, conta_id, data);

create table if not exists public.efatura_documentos (
  id               uuid primary key default gen_random_uuid(),
  chave            text not null,
  nif_emitente     text,
  nome_emitente    text,
  data_documento   date,
  tipo_documento   text,
  numero           text,
  total_cent       bigint,
  resposta         jsonb not null           -- resposta original COMPLETA da AT
);
select gioco.preparar_tabela('efatura_documentos', 'banco');
create unique index if not exists efatura_documentos_chave on public.efatura_documentos (empresa_id, chave);

-- ================== FORNECEDORES, COMPRAS E PAGAMENTOS ===============
create table if not exists public.fornecedores (
  id          uuid primary key default gen_random_uuid(),
  codigo      text,                -- chave antiga ('s05'…)
  nome        text not null,
  nif         text,
  iban        text,
  banco       text,
  categorias  text[] not null default '{}',   -- Alimentar | Bebidas | Packaging | Serviços
  aliases     text[] not null default '{}',
  favorito    boolean not null default false,
  dados       jsonb not null default '{}'     -- contactos, condições, encomendas…
);
select gioco.preparar_tabela('fornecedores', 'fornecedores');

create table if not exists public.contactos (
  id         uuid primary key default gen_random_uuid(),
  grupo      text,
  nome       text not null,
  categoria  text,
  telefone   text,
  email      text,
  ordem      integer,
  dados      jsonb not null default '{}'
);
select gioco.preparar_tabela('contactos', 'fornecedores');

create table if not exists public.faturas (
  id                uuid primary key default gen_random_uuid(),
  fornecedor_id     uuid references public.fornecedores(id),
  fornecedor_texto  text,
  nif               text,
  data_documento    date,
  prazo_pagamento   date,
  referencia        text,
  montante_cent     bigint,
  ficheiro          text,           -- caminho no Storage (bucket "faturas")
  dados             jsonb not null default '{}'   -- linhas lidas, NIF, origem do match…
);
select gioco.preparar_tabela('faturas', 'fornecedores');
create index if not exists faturas_data on public.faturas (empresa_id, data_documento);

create table if not exists public.pedidos_pagamento (
  id                 uuid primary key default gen_random_uuid(),
  numero_referencia  text,           -- N/MM/AA
  data_pedido        date,
  estado             text not null check (estado in ('pendente', 'concluido', 'anulado')),
  origem             text,           -- fornecedor | avulso
  pedido_por         uuid,           -- pessoas.id
  total_cent         bigint,
  dados              jsonb not null default '{}'
);
select gioco.preparar_tabela('pedidos_pagamento', 'fornecedores');

create table if not exists public.pedidos_pagamento_linhas (
  id             uuid primary key default gen_random_uuid(),
  pedido_id      uuid not null references public.pedidos_pagamento(id),
  linha          integer not null,
  fornecedor_id  uuid references public.fornecedores(id),
  descricao      text,             -- nome do fornecedor ou descrição livre
  montante_cent  bigint,
  prazo          date,
  referencia     text,
  iban           text,
  dados          jsonb not null default '{}'
);
select gioco.preparar_tabela('pedidos_pagamento_linhas', 'fornecedores');

create table if not exists public.compromissos_fixos (
  id                uuid primary key default gen_random_uuid(),
  codigo            text,            -- chave antiga ('sal-AG', 'elet-001'…)
  nome              text not null,
  valor_cent        bigint,
  valor_diario_cent bigint,
  dia               text,            -- '1'..'31' ou 'ultimo'
  periodicidade     text,
  meses             integer[],
  inicio            date,
  metodo_pagamento  text,
  valor_variavel    boolean not null default false,
  ativo             boolean not null default true,
  pessoa_id         uuid,
  dados             jsonb not null default '{}'
);
select gioco.preparar_tabela('compromissos_fixos', 'fornecedores');

create table if not exists public.pagamentos_concluidos (
  id               uuid primary key default gen_random_uuid(),
  compromisso_id   uuid references public.compromissos_fixos(id),
  periodo          text not null,     -- 'AAAA-M' (sem zero, como hoje)
  parte            text,              -- null | 'cartao' (modelo antigo ~cartao)
  concluido_em     timestamptz,
  automatico       boolean not null default false,
  dados            jsonb not null default '{}'
);
select gioco.preparar_tabela('pagamentos_concluidos', 'fornecedores');

create table if not exists public.encomendas_rascunho (
  id             uuid primary key default gen_random_uuid(),
  ingrediente_id uuid,
  dados          jsonb not null default '{}'
);
select gioco.preparar_tabela('encomendas_rascunho', 'fornecedores');

create table if not exists public.encomendas_config (
  id                uuid primary key default gen_random_uuid(),
  horizonte_dias    integer,
  margem_pct        numeric
);
select gioco.preparar_tabela('encomendas_config', 'fornecedores');

create table if not exists public.compras_supermercado (
  id        uuid primary key default gen_random_uuid(),
  nome      text not null,
  loja_compra text,
  categoria text,
  comprado  boolean not null default false,
  dados     jsonb not null default '{}'
);
select gioco.preparar_tabela('compras_supermercado', 'stock', true);

-- =================== CUSTOS E RESULTADOS (interpretações) ============
create table if not exists public.despesas (
  id      uuid primary key default gen_random_uuid(),
  codigo  text not null,      -- 'META-ADS'
  nome    text not null
);
select gioco.preparar_tabela('despesas', 'custos');

create table if not exists public.regras_classificacao (
  id               uuid primary key default gen_random_uuid(),
  padrao           text not null,
  rubrica          text,
  despesa          text,
  origem_exemplo   text,
  dados            jsonb not null default '{}'
);
select gioco.preparar_tabela('regras_classificacao', 'custos');

create table if not exists public.classificacao_movimentos (
  id            uuid primary key default gen_random_uuid(),
  movimento_id  uuid references public.banco_movimentos(id),
  movimento_chave text not null,     -- '{conta}~{ref}' como hoje
  rubrica       text,
  despesa       text,
  regra_id      uuid references public.regras_classificacao(id),
  dados         jsonb not null default '{}'
);
select gioco.preparar_tabela('classificacao_movimentos', 'custos');

create table if not exists public.custos (
  id                 uuid primary key default gen_random_uuid(),
  mes                text not null,         -- 'AAAA-MM' (competência)
  registo            text not null,         -- id determinístico de hoje (fat:…, rec:…, banco:…)
  origem             text,
  data_documento     date,
  valor_cent         bigint,
  rubrica            text,
  despesa            text,
  estado_pagamento   text,
  estado_validacao   text,
  valor_fonte        text,
  dados              jsonb not null default '{}'
);
select gioco.preparar_tabela('custos', 'custos');
create index if not exists custos_mes on public.custos (empresa_id, mes);

create table if not exists public.custos_resumos (
  id     uuid primary key default gen_random_uuid(),
  mes    text not null,
  dados  jsonb not null default '{}'    -- o _resumo de hoje (fica para a conferência)
);
select gioco.preparar_tabela('custos_resumos', 'custos');

create table if not exists public.ajustes_resultados (
  id       uuid primary key default gen_random_uuid(),
  mes      text not null,
  item     text not null,      -- payreq:…, banco:…, fixo:…, tsu…
  tipo     text not null default 'exclusao',
  motivo   text,
  dados    jsonb not null default '{}'
);
select gioco.preparar_tabela('ajustes_resultados', 'custos');

create table if not exists public.reconciliacao_bancaria (
  id       uuid primary key default gen_random_uuid(),
  chave    text not null,      -- payreq:…, fixo:…, venda:…
  conta    text,
  ligado   boolean,
  valor_cent bigint,
  data_movimento date,
  movimentos uuid[],
  dados    jsonb not null default '{}'
);
select gioco.preparar_tabela('reconciliacao_bancaria', 'custos');

create table if not exists public.reconciliacao_descartes (
  id      uuid primary key default gen_random_uuid(),
  chave   text not null,
  motivo  text,
  autor   text,
  dados   jsonb not null default '{}'
);
select gioco.preparar_tabela('reconciliacao_descartes', 'custos');

create table if not exists public.reconciliacao_resolvidos (
  id      uuid primary key default gen_random_uuid(),
  chave   text not null,
  razao   text,
  autor   text,
  dados   jsonb not null default '{}'
);
select gioco.preparar_tabela('reconciliacao_resolvidos', 'custos');

-- =========================== PRODUTO E STOCK =========================
create table if not exists public.categorias_ingredientes (
  id      uuid primary key default gen_random_uuid(),
  codigo  text not null,
  nome    text not null
);
select gioco.preparar_tabela('categorias_ingredientes', 'produto');

create table if not exists public.ingredientes (
  id                     uuid primary key default gen_random_uuid(),
  nome                   text not null,
  categoria_id           uuid references public.categorias_ingredientes(id),
  unidade                text,
  bucket                 text,
  preco_ultima_compra_eur numeric,      -- preço UNITÁRIO de compra (excepção aos cêntimos: tem 3+ casas, ex. 12,075 €/kg)
  data_ultima_compra     date,
  fornecedor_nome        text,
  arquivado              boolean not null default false,
  fundido_em             uuid,          -- ingrediente canónico, quando foi fundido
  aliases                text[] not null default '{}',
  dados                  jsonb not null default '{}'
);
select gioco.preparar_tabela('ingredientes', 'produto');

create table if not exists public.ingredientes_formatos (
  id              uuid primary key default gen_random_uuid(),
  ingrediente_id  uuid not null references public.ingredientes(id),
  tipo            text not null check (tipo in ('compra', 'contagem')),
  unidade         text,
  fator           numeric
);
select gioco.preparar_tabela('ingredientes_formatos', 'produto');

create table if not exists public.preparacoes (
  id                  uuid primary key default gen_random_uuid(),
  codigo              text,
  nome                text not null,
  categoria           text,
  rendimento_qtd      numeric,
  rendimento_unidade  text,
  custo_manual        boolean not null default false,
  custo_manual_por_unidade numeric,      -- €/unidade com casas a mais (não é dinheiro de caixa)
  arquivado           boolean not null default false,
  dados               jsonb not null default '{}'   -- passos, notas…
);
select gioco.preparar_tabela('preparacoes', 'produto');

create table if not exists public.receitas (
  id          uuid primary key default gen_random_uuid(),
  nome        text not null,
  categoria   text,
  pvp_cent    bigint,
  dados       jsonb not null default '{}'   -- passos, notas, avisos
);
select gioco.preparar_tabela('receitas', 'produto');

create table if not exists public.receitas_componentes (
  id              uuid primary key default gen_random_uuid(),
  receita_id      uuid references public.receitas(id),
  preparacao_pai_id uuid references public.preparacoes(id),
  ordem           integer,
  ingrediente_id  uuid references public.ingredientes(id),
  preparacao_id   uuid references public.preparacoes(id),
  quantidade      numeric,
  unidade         text,
  dados           jsonb not null default '{}',
  check ((receita_id is null) <> (preparacao_pai_id is null))
);
select gioco.preparar_tabela('receitas_componentes', 'produto');

create table if not exists public.mapa_produtos_receitas (
  id              uuid primary key default gen_random_uuid(),
  produto_codigo  text not null,
  receita_id      uuid references public.receitas(id),
  ingrediente_id  uuid references public.ingredientes(id),
  preparacao_id   uuid references public.preparacoes(id),
  qtd_base        numeric,
  ignorado        boolean not null default false,
  dados           jsonb not null default '{}'
);
select gioco.preparar_tabela('mapa_produtos_receitas', 'produto');

create table if not exists public.contagens_stock (
  id          uuid primary key default gen_random_uuid(),
  data        date not null,
  estado      text not null check (estado in ('rascunho', 'fechada')),
  fechada_em  timestamptz
);
select gioco.preparar_tabela('contagens_stock', 'stock', true);

create table if not exists public.contagens_stock_linhas (
  id                uuid primary key default gen_random_uuid(),
  contagem_id       uuid not null references public.contagens_stock(id),
  ingrediente_id    uuid references public.ingredientes(id),
  qtd_contada       numeric,
  unidade_contagem  text,
  qtd_base          numeric,
  unidade_base      text,
  registado_em      timestamptz
);
select gioco.preparar_tabela('contagens_stock_linhas', 'stock', true);

create table if not exists public.faltas (
  id            uuid primary key default gen_random_uuid(),
  tipo          text,
  ref           text,
  nome          text,
  estado        text,
  resolvido     boolean not null default false,
  resolvido_em  timestamptz,
  dados         jsonb not null default '{}'
);
select gioco.preparar_tabela('faltas', 'stock', true);

create table if not exists public.faltas_mapa (
  id              uuid primary key default gen_random_uuid(),
  ingrediente_id  uuid references public.ingredientes(id),
  produto_codigo  text not null
);
select gioco.preparar_tabela('faltas_mapa', 'stock', true);

-- ================================ CAIXA ==============================
create table if not exists public.caixa_movimentos (
  id                uuid primary key default gen_random_uuid(),
  data_hora         timestamptz,
  tipo              text not null check (tipo in ('entrada', 'saida')),
  valor_cent        bigint not null,
  motivo            text,
  estado            text,                -- aberto | acertado | semAcerto…
  valor_devolvido_cent bigint,
  pessoa_id         uuid,
  pessoa_nome       text,
  transferencia_id  text,
  ficheiro_fatura   text,                -- caminho no Storage (bucket "caixa")
  dados             jsonb not null default '{}'
);
select gioco.preparar_tabela('caixa_movimentos', 'caixa', true);

create table if not exists public.caixa_contagens (
  id              uuid primary key default gen_random_uuid(),
  data_hora       timestamptz,
  total_cent      bigint not null,
  esperado_cent   bigint,
  diferenca_cent  bigint,
  motivo_diferenca text,
  denominacoes    jsonb not null default '{}',
  pessoa_id       uuid,
  pessoa_nome     text,
  dados           jsonb not null default '{}'
);
select gioco.preparar_tabela('caixa_contagens', 'caixa', true);

create table if not exists public.cofre_movimentos (
  id                uuid primary key default gen_random_uuid(),
  data_hora         timestamptz,
  tipo              text not null check (tipo in ('entrada', 'saida')),
  valor_cent        bigint not null,
  motivo            text,
  pessoa_id         uuid,
  pessoa_nome       text,
  transferencia_id  text,
  dados             jsonb not null default '{}'
);
select gioco.preparar_tabela('cofre_movimentos', 'caixa', true);

-- ================================ EQUIPA =============================
create table if not exists public.pessoas (
  id             uuid primary key default gen_random_uuid(),
  nome           text not null,
  funcao         text,
  ativo          boolean not null default true,
  data_admissao  date,
  cor            text,
  dados          jsonb not null default '{}'      -- contactos
);
select gioco.preparar_tabela('pessoas', 'equipa');

-- Dados sensíveis da pessoa (NIF, vencimento, contrato) à parte, noutra área.
create table if not exists public.pessoas_sensivel (
  id                    uuid primary key default gen_random_uuid(),
  pessoa_id             uuid not null references public.pessoas(id),
  nif                   text,
  vencimento_base_cent  bigint,
  salario_cent          bigint,
  valor_hora_cent       bigint,
  tipo_contrato         text,
  categoria             text,
  dados                 jsonb not null default '{}'
);
select gioco.preparar_tabela('pessoas_sensivel', 'equipa_sensivel');

create table if not exists public.turnos (
  id        uuid primary key default gen_random_uuid(),
  data      date not null,
  turno     text not null,
  pessoas   jsonb not null default '[]'
);
select gioco.preparar_tabela('turnos', 'equipa', true);

create table if not exists public.padroes_turno (
  id         uuid primary key default gen_random_uuid(),
  pessoa_id  uuid references public.pessoas(id),
  semana     jsonb not null default '{}'
);
select gioco.preparar_tabela('padroes_turno', 'equipa', true);

create table if not exists public.ferias (
  id         uuid primary key default gen_random_uuid(),
  pessoa_id  uuid references public.pessoas(id),
  inicio     date,
  fim        date,
  notas      text
);
select gioco.preparar_tabela('ferias', 'equipa');

create table if not exists public.dias_fechados (
  id        uuid primary key default gen_random_uuid(),
  data      date not null,
  dia_todo  boolean not null default false,
  turnos    jsonb not null default '{}',
  motivo    text
);
select gioco.preparar_tabela('dias_fechados', 'equipa', true);

create table if not exists public.horario_semana (
  id        uuid primary key default gen_random_uuid(),
  tipo      text not null,          -- 'atual' | 'versao' | 'aprovado'
  nome      text,
  grelha    jsonb,
  fechado   jsonb,
  totais    jsonb,
  dados     jsonb not null default '{}'
);
select gioco.preparar_tabela('horario_semana', 'equipa', true);

create table if not exists public.admissoes_modelo (
  id      uuid primary key default gen_random_uuid(),
  itens   jsonb not null default '[]'
);
select gioco.preparar_tabela('admissoes_modelo', 'equipa');

create table if not exists public.admissoes (
  id           uuid primary key default gen_random_uuid(),
  pessoa_id    uuid references public.pessoas(id),
  data_inicio  date,
  concluida_em timestamptz,
  itens        jsonb not null default '{}',
  dados        jsonb not null default '{}'
);
select gioco.preparar_tabela('admissoes', 'equipa');

create table if not exists public.recibos_vencimento (
  id                uuid primary key default gen_random_uuid(),
  pessoa_id         uuid references public.pessoas(id),
  mes               text not null,         -- 'AAAA-MM'
  sujeito_cent      bigint,
  nao_sujeito_cent  bigint,
  liquido_cent      bigint,
  dados             jsonb not null default '{}'   -- linhas, descontos, totais, texto
);
select gioco.preparar_tabela('recibos_vencimento', 'equipa_sensivel');

-- ================================= LOJA ==============================
create table if not exists public.equipamentos (
  id                  uuid primary key default gen_random_uuid(),
  codigo              text,
  nome                text not null,
  zona                text,
  tipo                text,
  estado              text,
  regista_temperatura boolean not null default false,
  limite_min          numeric,
  limite_max          numeric,
  ordem               integer,
  ativo               boolean not null default true,
  dados               jsonb not null default '{}'
);
select gioco.preparar_tabela('equipamentos', 'loja', true);

create table if not exists public.equipamentos_estados (
  id              uuid primary key default gen_random_uuid(),
  equipamento_id  uuid references public.equipamentos(id),
  de              text,
  para            text,
  quando          timestamptz,
  quem            text,
  nota            text
);
select gioco.preparar_tabela('equipamentos_estados', 'loja', true);

create table if not exists public.temperaturas (
  id              uuid primary key default gen_random_uuid(),
  data_hora       timestamptz,
  equipamento_id  uuid references public.equipamentos(id),
  temperatura     numeric,
  pessoa_id       uuid,
  pessoa_nome     text,
  foto            text,             -- caminho no Storage (bucket "loja")
  dados           jsonb not null default '{}'
);
select gioco.preparar_tabela('temperaturas', 'loja', true);

create table if not exists public.checklists_modelo (
  id     uuid primary key default gen_random_uuid(),
  tipo   text not null,             -- abertura | fecho
  itens  jsonb not null default '[]'
);
select gioco.preparar_tabela('checklists_modelo', 'loja', true);

create table if not exists public.checklists_registos (
  id      uuid primary key default gen_random_uuid(),
  data    date,
  tipo    text,
  dados   jsonb not null default '{}'
);
select gioco.preparar_tabela('checklists_registos', 'loja', true);

create table if not exists public.pedidos_loja (
  id          uuid primary key default gen_random_uuid(),
  data_hora   timestamptz,
  descricao   text,
  categoria   text,
  prioridade  text,
  zona        text,
  estado      text,
  pessoa_id   uuid,
  pessoa_nome text,
  evento_id   uuid,
  dados       jsonb not null default '{}'   -- resposta, subitens, comentários
);
select gioco.preparar_tabela('pedidos_loja', 'loja', true);

create table if not exists public.notificacoes (
  id         uuid primary key default gen_random_uuid(),
  tipo       text,
  titulo     text,
  descricao  text,
  link       text,
  lida       boolean not null default false,
  dados      jsonb not null default '{}'
);
select gioco.preparar_tabela('notificacoes', 'loja');

-- A agenda (eventos/) é pessoal do Manel; os "comunicados à loja" são os
-- eventos com comunicado preenchido (a página da loja verá só esses, passo 4).
create table if not exists public.eventos (
  id           uuid primary key default gen_random_uuid(),
  titulo       text not null,
  data         date not null,
  dia_inteiro  boolean not null default false,
  hora_inicio  time,
  hora_fim     time,
  categoria    text,
  notas        text,
  comunicado   jsonb,
  origem       text,
  dados        jsonb not null default '{}'
);
select gioco.preparar_tabela('eventos', 'agenda');

create table if not exists public.dispositivos_comandos (
  id           uuid primary key default gen_random_uuid(),
  dispositivo  text not null,     -- 'ac' | 'sonos'
  tipo         text,
  valor        jsonb,
  pedido_em    timestamptz,
  estado       text,
  executado_em timestamptz,
  erro         text,
  dados        jsonb not null default '{}'
);
select gioco.preparar_tabela('dispositivos_comandos', 'loja', true);

-- O último estado que cada serviço da loja reporta (A/C, Sonos, câmaras…).
create table if not exists public.dispositivos_estado (
  id           uuid primary key default gen_random_uuid(),
  dispositivo  text not null,
  parte        text not null,     -- 'estado' | 'favoritos' | 'fila' | 'diario/AAAA-MM-DD' | 'config'…
  dados        jsonb not null default '{}'
);
select gioco.preparar_tabela('dispositivos_estado', 'loja', true);

-- App da loja em teste (testeLojaApp/): PINs, registos e pedidos de teste.
create table if not exists public.loja_app_teste (
  id      uuid primary key default gen_random_uuid(),
  tipo    text not null,         -- 'pin' | 'temperatura' | 'checklist' | 'picagem' | 'pedido' | 'equipamento' | 'foto'
  dia     date,
  ficheiro text,
  dados   jsonb not null default '{}'
);
select gioco.preparar_tabela('loja_app_teste', 'loja', true);

-- ================================= MARCA =============================
create table if not exists public.social_perfil (
  id     uuid primary key default gen_random_uuid(),
  rede   text not null default 'instagram',
  dados  jsonb not null default '{}'
);
select gioco.preparar_tabela('social_perfil', 'marca');

create table if not exists public.social_metricas_diarias (
  id     uuid primary key default gen_random_uuid(),
  rede   text not null default 'instagram',
  dia    date not null,
  dados  jsonb not null default '{}'
);
select gioco.preparar_tabela('social_metricas_diarias', 'marca');

create table if not exists public.social_posts (
  id         uuid primary key default gen_random_uuid(),
  rede       text not null default 'instagram',
  post_id    text not null,
  data_hora  timestamptz,
  dados      jsonb not null default '{}'
);
select gioco.preparar_tabela('social_posts', 'marca');

create table if not exists public.social_calendario (
  id      uuid primary key default gen_random_uuid(),
  data    date,
  hora    text,
  estado  text,
  dados   jsonb not null default '{}'
);
select gioco.preparar_tabela('social_calendario', 'marca');

create table if not exists public.social_config (
  id      uuid primary key default gen_random_uuid(),
  tipo    text not null,        -- 'pilar' | 'slot' | 'meta' | 'migracao'
  dados   jsonb not null default '{}'
);
select gioco.preparar_tabela('social_config', 'marca');

-- ================================ PESSOAL ============================
create table if not exists public.pessoal_projetos (
  id                uuid primary key default gen_random_uuid(),
  nome              text not null,
  estado            text,
  prazo             date,
  ordem             integer,
  ultimo_avanco_em  timestamptz,
  contexto          text,
  dados             jsonb not null default '{}'
);
select gioco.preparar_tabela('pessoal_projetos', 'pessoal');

create table if not exists public.pessoal_obrigacoes (
  id                uuid primary key default gen_random_uuid(),
  titulo            text not null,
  projeto_id        uuid references public.pessoal_projetos(id),
  ordem             integer,
  duracao_prevista  integer,
  prazo             date,
  estado            text,
  concluida_em      timestamptz,
  local             text,
  depende_de        uuid[],
  origem            text,
  dados             jsonb not null default '{}'
);
select gioco.preparar_tabela('pessoal_obrigacoes', 'pessoal');

create table if not exists public.pessoal_locais (
  id      uuid primary key default gen_random_uuid(),
  nome    text not null,
  lat     double precision,
  lng     double precision,
  raio    integer,
  local   text
);
select gioco.preparar_tabela('pessoal_locais', 'pessoal');

create table if not exists public.pessoal_vistas (
  id      uuid primary key default gen_random_uuid(),
  vista   text not null,
  dados   jsonb not null default '{}'
);
select gioco.preparar_tabela('pessoal_vistas', 'pessoal');

create table if not exists public.pessoal_tarefas (
  id            uuid primary key default gen_random_uuid(),
  texto         text not null,
  concluida     boolean not null default false,
  concluida_em  timestamptz,
  dados         jsonb not null default '{}'
);
select gioco.preparar_tabela('pessoal_tarefas', 'pessoal');

-- "Picks do dia" e estado da página de tarefas (todayPicks, tarefasUi)
create table if not exists public.pessoal_picks (
  id      uuid primary key default gen_random_uuid(),
  tipo    text not null,         -- 'pick' | 'adiado'
  dados   jsonb not null default '{}'
);
select gioco.preparar_tabela('pessoal_picks', 'pessoal');
