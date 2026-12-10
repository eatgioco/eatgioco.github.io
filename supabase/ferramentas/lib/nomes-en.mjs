// Portuguese → English names of every database object (Dec 2026).
// Single source of truth: gera-nomes-en.mjs builds from this map both the
// rename migration (supabase/migrations/20261210090000_english_names.sql)
// and the glossary (supabase/GLOSSARIO.md).
//
// Conventions: snake_case, plural table names, company_id / store_id,
// money as *_cents, voided_at/voided_by, created_*/updated_*, audit_log, job_status.

// Columns every business table gets from gioco.prepare_table()
export const COMMON = {
  empresa_id: 'company_id', loja_id: 'store_id', chave_origem: 'source_key',
  anulado_em: 'voided_at', anulado_por: 'voided_by',
  criado_em: 'created_at', criado_por: 'created_by',
  atualizado_em: 'updated_at', atualizado_por: 'updated_by',
};

// Columns that mean the same thing wherever they appear
export const WORDS = {
  dados: 'data', codigo: 'code', nome: 'name', nif: 'tax_id', ativo: 'active', ativa: 'active',
  descricao: 'description', categoria: 'category', subcategoria: 'subcategory', tipo: 'type',
  estado: 'status', motivo: 'reason', notas: 'notes', ordem: 'sort_order', origem: 'source',
  pessoa_id: 'person_id', pessoa_nome: 'person_name', receita_id: 'recipe_id', ingrediente_id: 'ingredient_id',
  preparacao_id: 'preparation_id', fornecedor_id: 'supplier_id', equipamento_id: 'equipment_id',
  total_cent: 'total_cents', liquido_cent: 'net_cents', valor_cent: 'amount_cents', montante_cent: 'amount_cents',
  data_documento: 'document_date', tipo_documento: 'document_type', numero: 'number', referencia: 'reference',
  resposta: 'raw_response', resumo: 'summary', iban: 'iban', aliases: 'aliases', chave: 'key', valor: 'value',
  mes: 'month', prazo: 'due_date', itens: 'items', data_hora: 'occurred_at', concluida_em: 'completed_at',
  produto_codigo: 'product_code', dia_operacao: 'business_day', unidade: 'unit', quantidade: 'quantity',
  linha: 'line_no', documentos: 'document_count', ficheiro: 'file_name', importado_em: 'imported_at',
  autor: 'author', titulo: 'title', arquivado: 'archived', fator: 'factor', qtd_base: 'base_qty',
  rubrica: 'pnl_category', despesa: 'expense', transferencia_id: 'transfer_id', zona: 'zone', cor: 'color',
  turnos: 'shifts', pessoas: 'people', rede: 'network', dia: 'day', projeto_id: 'project_id', contexto: 'context',
};

// table: [english name, { column overrides for this table }]
export const TABLES = {
  // --- base
  empresas: ['companies', { ativa: 'active' }],
  lojas: ['stores', { morada: 'address' }],
  membros: ['members', { papel: 'role', email: 'email', user_id: 'user_id' }],
  permissoes: ['permissions', { papel: 'role', membro_id: 'member_id', area: 'area', pagina: 'page', nivel: 'level' }],
  configuracao: ['settings', {}],
  estado_programas: ['job_status', { programa: 'job', ultima_execucao: 'last_run_at', ultimo_ok: 'last_ok_at',
    resultado: 'result', detalhe: 'detail', chave_expira_em: 'key_expires_at' }],
  auditoria: ['audit_log', { tabela: 'table_name', registo_id: 'record_id', acao: 'action', antes: 'old_values',
    depois: 'new_values', quem: 'actor', quando: 'at' }],
  loja_pins: ['store_pins', { pin_hash: 'pin_hash', definido_em: 'set_at' }],
  // --- sales
  saft_importacoes: ['saft_imports', { dia_inicio: 'first_day', dia_fim: 'last_day' }],
  produtos: ['products', {}],
  vendas_documentos: ['sales_documents', { dia_fiscal: 'fiscal_day', emitido_em: 'issued_at',
    meio_pagamento: 'payment_method', saft_importacao_id: 'saft_import_id' }],
  vendas_linhas: ['sales_lines', { documento_id: 'document_id', iva_pct: 'vat_pct' }],
  vendas_dias: ['sales_days', {}],
  contexto_diario: ['daily_context', {}],
  // --- banking and tax authority
  contas_bancarias: ['bank_accounts', { moeda: 'currency' }],
  banco_movimentos: ['bank_transactions', { conta_id: 'account_id', data_movimento: 'booking_date', data_valor: 'value_date',
    indicador: 'credit_debit', descritivo: 'description', saldo_apos_cent: 'balance_after_cents', estado_banco: 'bank_status' }],
  banco_saldos: ['bank_balances', { conta_id: 'account_id', data: 'balance_date', saldo_cent: 'balance_cents',
    atualizado_em_banco: 'bank_updated_at' }],
  efatura_documentos: ['efatura_documents', { nif_emitente: 'issuer_tax_id', nome_emitente: 'issuer_name' }],
  // --- suppliers, purchasing, payments
  fornecedores: ['suppliers', { banco: 'bank_name', categorias: 'categories', favorito: 'favorite' }],
  contactos: ['contacts', { grupo: 'group_name', telefone: 'phone', email: 'email' }],
  faturas: ['invoices', { fornecedor_texto: 'supplier_text', prazo_pagamento: 'payment_due_date', ficheiro: 'file_path' }],
  pedidos_pagamento: ['payment_requests', { numero_referencia: 'reference_number', data_pedido: 'request_date',
    pedido_por: 'requested_by' }],
  pedidos_pagamento_linhas: ['payment_request_lines', { pedido_id: 'request_id' }],
  compromissos_fixos: ['recurring_commitments', { valor_diario_cent: 'daily_amount_cents', dia: 'due_day',
    periodicidade: 'frequency', meses: 'months', inicio: 'start_date', metodo_pagamento: 'payment_method',
    valor_variavel: 'variable_amount' }],
  pagamentos_concluidos: ['completed_payments', { compromisso_id: 'commitment_id', periodo: 'period', parte: 'part',
    concluido_em: 'completed_at', automatico: 'automatic' }],
  encomendas_rascunho: ['order_drafts', {}],
  encomendas_config: ['order_settings', { horizonte_dias: 'horizon_days', margem_pct: 'margin_pct' }],
  compras_supermercado: ['grocery_items', { loja_compra: 'shop_name', comprado: 'purchased' }],
  // --- costs and results
  despesas: ['expense_types', {}],
  regras_classificacao: ['classification_rules', { padrao: 'pattern', origem_exemplo: 'example_source' }],
  classificacao_movimentos: ['transaction_classifications', { movimento_id: 'transaction_id',
    movimento_chave: 'transaction_key', regra_id: 'rule_id' }],
  custos: ['costs', { registo: 'record_key', estado_pagamento: 'payment_status', estado_validacao: 'validation_status',
    valor_fonte: 'amount_source' }],
  custos_resumos: ['cost_summaries', {}],
  ajustes_resultados: ['pnl_adjustments', { item: 'item_key' }],
  reconciliacao_bancaria: ['bank_reconciliations', { conta: 'account_code', ligado: 'linked',
    data_movimento: 'booking_date', movimentos: 'transaction_ids' }],
  reconciliacao_descartes: ['reconciliation_dismissals', {}],
  reconciliacao_resolvidos: ['reconciliation_resolutions', { razao: 'reason' }],
  // --- product and stock
  categorias_ingredientes: ['ingredient_categories', {}],
  ingredientes: ['ingredients', { categoria_id: 'category_id', bucket: 'bucket',
    preco_ultima_compra_eur: 'last_purchase_unit_price_eur', data_ultima_compra: 'last_purchase_date',
    fornecedor_nome: 'supplier_name', fundido_em: 'merged_into_id' }],
  ingredientes_formatos: ['ingredient_units', {}],
  preparacoes: ['preparations', { rendimento_qtd: 'yield_qty', rendimento_unidade: 'yield_unit',
    custo_manual: 'manual_cost', custo_manual_por_unidade: 'manual_cost_per_unit' }],
  receitas: ['recipes', { pvp_cent: 'retail_price_cents' }],
  receitas_componentes: ['recipe_components', { preparacao_pai_id: 'parent_preparation_id' }],
  mapa_produtos_receitas: ['product_recipe_map', { ignorado: 'ignored' }],
  contagens_stock: ['stock_counts', { data: 'count_date', fechada_em: 'closed_at' }],
  contagens_stock_linhas: ['stock_count_lines', { contagem_id: 'count_id', qtd_contada: 'counted_qty',
    unidade_contagem: 'count_unit', unidade_base: 'base_unit', registado_em: 'recorded_at' }],
  faltas: ['shortages', { ref: 'ref_key', resolvido: 'resolved', resolvido_em: 'resolved_at' }],
  faltas_mapa: ['shortage_map', {}],
  // --- cash
  caixa_movimentos: ['cash_transactions', { valor_devolvido_cent: 'returned_cents', ficheiro_fatura: 'invoice_file_path' }],
  caixa_contagens: ['cash_counts', { esperado_cent: 'expected_cents', diferenca_cent: 'difference_cents',
    motivo_diferenca: 'difference_reason', denominacoes: 'denominations' }],
  cofre_movimentos: ['safe_transactions', {}],
  // --- team
  pessoas: ['people', { funcao: 'job_title', data_admissao: 'hire_date' }],
  pessoas_sensivel: ['people_sensitive', { vencimento_base_cent: 'base_salary_cents', salario_cent: 'salary_cents',
    valor_hora_cent: 'hourly_rate_cents', tipo_contrato: 'contract_type' }],
  turnos: ['shifts', { data: 'shift_date', turno: 'shift' }],
  padroes_turno: ['shift_patterns', { semana: 'week' }],
  ferias: ['time_off', { inicio: 'start_date', fim: 'end_date' }],
  dias_fechados: ['closed_days', { data: 'closed_date', dia_todo: 'all_day' }],
  horario_semana: ['weekly_schedules', { grelha: 'grid', fechado: 'closed_hours', totais: 'totals' }],
  admissoes_modelo: ['onboarding_templates', {}],
  admissoes: ['onboardings', { data_inicio: 'start_date' }],
  recibos_vencimento: ['payslips', { sujeito_cent: 'taxable_cents', nao_sujeito_cent: 'non_taxable_cents' }],
  // --- store
  equipamentos: ['equipment', { regista_temperatura: 'logs_temperature', limite_min: 'min_limit', limite_max: 'max_limit' }],
  equipamentos_estados: ['equipment_status_changes', { de: 'from_status', para: 'to_status', quando: 'changed_at',
    quem: 'changed_by', nota: 'note' }],
  temperaturas: ['temperature_logs', { temperatura: 'temperature', foto: 'photo_path' }],
  checklists_modelo: ['checklist_templates', {}],
  checklists_registos: ['checklist_entries', { data: 'entry_date' }],
  pedidos_loja: ['store_requests', { prioridade: 'priority', evento_id: 'event_id' }],
  notificacoes: ['notifications', { link: 'link', lida: 'read' }],
  eventos: ['events', { data: 'event_date', dia_inteiro: 'all_day', hora_inicio: 'start_time', hora_fim: 'end_time',
    comunicado: 'store_notice' }],
  dispositivos_comandos: ['device_commands', { dispositivo: 'device', pedido_em: 'requested_at',
    executado_em: 'executed_at', erro: 'error' }],
  dispositivos_estado: ['device_states', { dispositivo: 'device', parte: 'part' }],
  loja_app_teste: ['store_app_test', { ficheiro: 'file_path' }],
  // --- brand
  social_perfil: ['social_profiles', {}],
  social_metricas_diarias: ['social_daily_metrics', {}],
  social_posts: ['social_posts', { post_id: 'post_id' }],
  social_calendario: ['social_calendar', { data: 'planned_date', hora: 'time_label' }],
  social_config: ['social_settings', {}],
  // --- personal (Manel)
  pessoal_projetos: ['personal_projects', { ultimo_avanco_em: 'last_progress_at' }],
  pessoal_obrigacoes: ['personal_obligations', { duracao_prevista: 'planned_minutes', local: 'place', depende_de: 'depends_on' }],
  pessoal_locais: ['personal_places', { lat: 'lat', lng: 'lng', raio: 'radius_m', local: 'place' }],
  pessoal_vistas: ['personal_views', { vista: 'view_name' }],
  pessoal_tarefas: ['personal_todos', { texto: 'text', concluida: 'done' }],
  pessoal_picks: ['personal_picks', {}],
};

// gioco.tabelas (the registry kept by prepare_table)
export const REGISTRY = ['tables', { tabela: 'table_name', area: 'area', com_loja: 'has_store' }];

export const VIEWS = {
  vendas_por_dia: ['sales_by_day', {}],
  vendas_por_mes: ['sales_by_month', { dias: 'days' }],
  vendas_por_semana: ['sales_by_week', { semana_inicio: 'week_start' }],
  vendas_por_hora: ['sales_by_hour', { hora: 'hour' }],
  vendas_por_turno: ['sales_by_shift', { turno: 'shift' }],
  caixa_por_mes: ['cash_by_month', { entradas_cent: 'in_cents', saidas_cent: 'out_cents', movimentos: 'transaction_count' }],
  banco_por_mes: ['bank_by_month', { conta: 'account_code', creditos_cent: 'credits_cents', debitos_cent: 'debits_cents',
    movimentos: 'transaction_count' }],
  custos_por_mes: ['costs_by_month', { registos: 'record_count' }],
};

export const FUNCTIONS = {
  'gioco.e_privilegiado()': 'is_privileged',
  'gioco.permissao_padrao(text, text)': 'default_permission',
  'gioco.t_rasto()': 't_trail',
  'gioco.t_proibir_apagar()': 't_block_delete',
  'gioco.t_auditoria()': 't_audit',
  'gioco.meu_papel(uuid)': 'my_role',
  'gioco.pode(uuid, text, text)': 'can',
  'gioco.preparar_tabela_base(text, text, boolean)': 'prepare_table_base',
  'gioco.preparar_tabela(text, text, boolean)': 'prepare_table',
  'gioco.area_do_bucket(text)': 'bucket_area',
  'gioco.empresa_do_caminho(text)': 'company_from_path',
  'gioco.pin_pre(uuid, text)': 'pin_prehash',
  'public.verificar_pin_loja(uuid, text)': 'check_store_pin',
  'public.definir_pin_loja(uuid, text)': 'set_store_pin',
};

export const TRIGGERS = {
  rasto: 'trail', auditoria: 'audit', proibir_apagar: 'block_delete', proibir_truncate: 'block_truncate',
  auditoria_sem_alterar: 'audit_log_no_change', auditoria_sem_truncate: 'audit_log_no_truncate',
};
export const POLICIES = { ler: 'can_read', inserir: 'can_insert', alterar: 'can_update', gioco_ler: 'gioco_can_read', gioco_inserir: 'gioco_can_insert' };

// Values (data, not names) that are part of the schema's vocabulary.
export const ROLES = { administrador: 'admin', dono: 'owner', gerente: 'manager', staff: 'staff' };
export const AREAS = {
  vendas: 'sales', banco: 'banking', fornecedores: 'suppliers', custos: 'costs', produto: 'product', stock: 'stock',
  caixa: 'cash', equipa: 'team', equipa_sensivel: 'team_sensitive', loja: 'store', agenda: 'calendar', marca: 'brand',
  pessoal: 'personal', configuracao: 'settings', sistema: 'system',
};
export const LEVELS = { '': '', ler: 'read', escrever: 'write' };
export const JOB_RESULTS = { ok: 'ok', aviso: 'warning', falhou: 'failed' };
// Constrained columns whose values become English: table.column → { old: new }
export const ENUMS = {
  'pedidos_pagamento.estado': { pendente: 'pending', concluido: 'completed', anulado: 'voided' },
  'caixa_movimentos.tipo': { entrada: 'in', saida: 'out' },
  'cofre_movimentos.tipo': { entrada: 'in', saida: 'out' },
  'contagens_stock.estado': { rascunho: 'draft', fechada: 'closed' },
  'ingredientes_formatos.tipo': { compra: 'purchase', contagem: 'count' },
};
// Vocabulary values without a check constraint (other values are left as they are)
export const VALUES = {
  'dispositivos_comandos.estado': { pendente: 'pending', executado: 'done', falhou: 'failed', expirado: 'expired' },
};
// job_status.job: names of the programs that report there
export const JOB_NAMES = { copia_seguranca: 'backup', manter_ativo: 'keep_alive', teste_recuperacao: 'restore_test' };
export const SETTINGS_KEYS = { corte_dia_operacao_h: 'business_day_cutoff_hour', debitos_fixos_especiais: 'multi_part_direct_debits', turnos: 'shifts' };
export const BUCKETS = { faturas: 'invoices', caixa: 'cash', loja: 'store' };

// helpers
export function columnMap(table) {
  const [, own] = TABLES[table];
  return (col) => own[col] ?? COMMON[col] ?? WORDS[col] ?? col;
}
export const tableEn = (t) => TABLES[t]?.[0] ?? t;
