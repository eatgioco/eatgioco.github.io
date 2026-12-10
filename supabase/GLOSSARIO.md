# Glossário — nomes da base de dados (português → inglês)

Desde 10/12/2026 a base de dados do Supabase e o código usam nomes em inglês. Os textos que a equipa vê nos ecrãs continuam em português.
Este ficheiro é gerado por `supabase/ferramentas/gera-nomes-en.mjs` a partir de `supabase/ferramentas/lib/nomes-en.mjs` — para mudar um nome, muda-se o mapa e volta-se a gerar.

## Regras

- Nomes em `snake_case`; tabelas no plural.
- Colunas que todas as tabelas têm: `company_id` (empresa), `store_id` (loja), `source_key` (de onde veio o registo), `voided_at`/`voided_by` (anulado em/por), `created_at`/`created_by`, `updated_at`/`updated_by`.
- Dinheiro em cêntimos inteiros, sempre com o fim `_cents`.
- A auditoria chama-se `audit_log`; o estado dos programas, `job_status`.

## Papéis, áreas e níveis

| Português | Inglês |
|---|---|
| papel administrador | admin |
| papel dono | owner |
| papel gerente | manager |
| papel staff | staff |
| área vendas | sales |
| área banco | banking |
| área fornecedores | suppliers |
| área custos | costs |
| área produto | product |
| área stock | stock |
| área caixa | cash |
| área equipa | team |
| área equipa_sensivel | team_sensitive |
| área loja | store |
| área agenda | calendar |
| área marca | brand |
| área pessoal | personal |
| área configuracao | settings |
| área sistema | system |
| nível ler | read |
| nível escrever | write |
| resultado ok | ok |
| resultado aviso | warning |
| resultado falhou | failed |
| pedidos_pagamento.estado: pendente | pending |
| pedidos_pagamento.estado: concluido | completed |
| pedidos_pagamento.estado: anulado | voided |
| caixa_movimentos.tipo: entrada | in |
| caixa_movimentos.tipo: saida | out |
| cofre_movimentos.tipo: entrada | in |
| cofre_movimentos.tipo: saida | out |
| contagens_stock.estado: rascunho | draft |
| contagens_stock.estado: fechada | closed |
| ingredientes_formatos.tipo: compra | purchase |
| ingredientes_formatos.tipo: contagem | count |
| configuração corte_dia_operacao_h | business_day_cutoff_hour |
| configuração debitos_fixos_especiais | multi_part_direct_debits |
| configuração turnos | shifts |
| programa copia_seguranca | backup |
| programa manter_ativo | keep_alive |
| programa teste_recuperacao | restore_test |
| pasta de ficheiros faturas | invoices |
| pasta de ficheiros caixa | cash |
| pasta de ficheiros loja | store |

## Tabelas e colunas

- **admissoes → onboardings**: pessoa_id → person_id, data_inicio → start_date, concluida_em → completed_at, itens → items, dados → data
- **admissoes_modelo → onboarding_templates**: itens → items
- **ajustes_resultados → pnl_adjustments**: mes → month, item → item_key, tipo → type, motivo → reason, dados → data
- **auditoria → audit_log**: tabela → table_name, registo_id → record_id, acao → action, antes → old_values, depois → new_values, quem → actor, quando → at
- **banco_movimentos → bank_transactions**: conta_id → account_id, referencia → reference, data_movimento → booking_date, data_valor → value_date, indicador → credit_debit, valor_cent → amount_cents, descritivo → description, saldo_apos_cent → balance_after_cents, estado_banco → bank_status, resposta → raw_response, resumo → summary
- **banco_saldos → bank_balances**: conta_id → account_id, data → balance_date, saldo_cent → balance_cents, atualizado_em_banco → bank_updated_at, resposta → raw_response
- **caixa_contagens → cash_counts**: data_hora → occurred_at, total_cent → total_cents, esperado_cent → expected_cents, diferenca_cent → difference_cents, motivo_diferenca → difference_reason, denominacoes → denominations, pessoa_id → person_id, pessoa_nome → person_name, dados → data
- **caixa_movimentos → cash_transactions**: data_hora → occurred_at, tipo → type, valor_cent → amount_cents, motivo → reason, estado → status, valor_devolvido_cent → returned_cents, pessoa_id → person_id, pessoa_nome → person_name, transferencia_id → transfer_id, ficheiro_fatura → invoice_file_path, dados → data
- **categorias_ingredientes → ingredient_categories**: codigo → code, nome → name
- **checklists_modelo → checklist_templates**: tipo → type, itens → items
- **checklists_registos → checklist_entries**: data → entry_date, tipo → type, dados → data
- **classificacao_movimentos → transaction_classifications**: movimento_id → transaction_id, movimento_chave → transaction_key, rubrica → pnl_category, despesa → expense, regra_id → rule_id, dados → data
- **cofre_movimentos → safe_transactions**: data_hora → occurred_at, tipo → type, valor_cent → amount_cents, motivo → reason, pessoa_id → person_id, pessoa_nome → person_name, transferencia_id → transfer_id, dados → data
- **compras_supermercado → grocery_items**: nome → name, loja_compra → shop_name, categoria → category, comprado → purchased, dados → data
- **compromissos_fixos → recurring_commitments**: codigo → code, nome → name, valor_cent → amount_cents, valor_diario_cent → daily_amount_cents, dia → due_day, periodicidade → frequency, meses → months, inicio → start_date, metodo_pagamento → payment_method, valor_variavel → variable_amount, ativo → active, pessoa_id → person_id, dados → data
- **configuracao → settings**: chave → key, valor → value, descricao → description
- **contactos → contacts**: grupo → group_name, nome → name, categoria → category, telefone → phone, ordem → sort_order, dados → data
- **contagens_stock → stock_counts**: data → count_date, estado → status, fechada_em → closed_at
- **contagens_stock_linhas → stock_count_lines**: contagem_id → count_id, ingrediente_id → ingredient_id, qtd_contada → counted_qty, unidade_contagem → count_unit, qtd_base → base_qty, unidade_base → base_unit, registado_em → recorded_at
- **contas_bancarias → bank_accounts**: codigo → code, nome → name, moeda → currency, ativa → active, dados → data
- **contexto_diario → daily_context**: dia → day, dados → data
- **custos → costs**: mes → month, registo → record_key, origem → source, data_documento → document_date, valor_cent → amount_cents, rubrica → pnl_category, despesa → expense, estado_pagamento → payment_status, estado_validacao → validation_status, valor_fonte → amount_source, dados → data
- **custos_resumos → cost_summaries**: mes → month, dados → data
- **despesas → expense_types**: codigo → code, nome → name
- **dias_fechados → closed_days**: data → closed_date, dia_todo → all_day, turnos → shifts, motivo → reason
- **dispositivos_comandos → device_commands**: dispositivo → device, tipo → type, valor → value, pedido_em → requested_at, estado → status, executado_em → executed_at, erro → error, dados → data
- **dispositivos_estado → device_states**: dispositivo → device, parte → part, dados → data
- **efatura_documentos → efatura_documents**: chave → key, nif_emitente → issuer_tax_id, nome_emitente → issuer_name, data_documento → document_date, tipo_documento → document_type, numero → number, total_cent → total_cents, resposta → raw_response
- **empresas → companies**: nome → name, nif → tax_id, ativa → active
- **encomendas_config → order_settings**: horizonte_dias → horizon_days, margem_pct → margin_pct
- **encomendas_rascunho → order_drafts**: ingrediente_id → ingredient_id, dados → data
- **equipamentos → equipment**: codigo → code, nome → name, zona → zone, tipo → type, estado → status, regista_temperatura → logs_temperature, limite_min → min_limit, limite_max → max_limit, ordem → sort_order, ativo → active, dados → data
- **equipamentos_estados → equipment_status_changes**: equipamento_id → equipment_id, de → from_status, para → to_status, quando → changed_at, quem → changed_by, nota → note
- **estado_programas → job_status**: programa → job, ultima_execucao → last_run_at, ultimo_ok → last_ok_at, resultado → result, detalhe → detail, chave_expira_em → key_expires_at, dados → data
- **eventos → events**: titulo → title, data → event_date, dia_inteiro → all_day, hora_inicio → start_time, hora_fim → end_time, categoria → category, notas → notes, comunicado → store_notice, origem → source, dados → data
- **faltas → shortages**: tipo → type, ref → ref_key, nome → name, estado → status, resolvido → resolved, resolvido_em → resolved_at, dados → data
- **faltas_mapa → shortage_map**: ingrediente_id → ingredient_id, produto_codigo → product_code
- **faturas → invoices**: fornecedor_id → supplier_id, fornecedor_texto → supplier_text, nif → tax_id, data_documento → document_date, prazo_pagamento → payment_due_date, referencia → reference, montante_cent → amount_cents, ficheiro → file_path, dados → data
- **ferias → time_off**: pessoa_id → person_id, inicio → start_date, fim → end_date, notas → notes
- **fornecedores → suppliers**: codigo → code, nome → name, nif → tax_id, banco → bank_name, categorias → categories, favorito → favorite, dados → data
- **horario_semana → weekly_schedules**: tipo → type, nome → name, grelha → grid, fechado → closed_hours, totais → totals, dados → data
- **ingredientes → ingredients**: nome → name, categoria_id → category_id, unidade → unit, preco_ultima_compra_eur → last_purchase_unit_price_eur, data_ultima_compra → last_purchase_date, fornecedor_nome → supplier_name, arquivado → archived, fundido_em → merged_into_id, dados → data
- **ingredientes_formatos → ingredient_units**: ingrediente_id → ingredient_id, tipo → type, unidade → unit, fator → factor
- **loja_app_teste → store_app_test**: tipo → type, dia → day, ficheiro → file_path, dados → data
- **loja_pins → store_pins**: pessoa_id → person_id, definido_em → set_at, dados → data
- **lojas → stores**: codigo → code, nome → name, morada → address, dados → data
- **mapa_produtos_receitas → product_recipe_map**: produto_codigo → product_code, receita_id → recipe_id, ingrediente_id → ingredient_id, preparacao_id → preparation_id, qtd_base → base_qty, ignorado → ignored, dados → data
- **membros → members**: pessoa_id → person_id, nome → name, papel → role, ativo → active
- **notificacoes → notifications**: tipo → type, titulo → title, descricao → description, lida → read, dados → data
- **padroes_turno → shift_patterns**: pessoa_id → person_id, semana → week
- **pagamentos_concluidos → completed_payments**: compromisso_id → commitment_id, periodo → period, parte → part, concluido_em → completed_at, automatico → automatic, dados → data
- **pedidos_loja → store_requests**: data_hora → occurred_at, descricao → description, categoria → category, prioridade → priority, zona → zone, estado → status, pessoa_id → person_id, pessoa_nome → person_name, evento_id → event_id, dados → data
- **pedidos_pagamento → payment_requests**: numero_referencia → reference_number, data_pedido → request_date, estado → status, origem → source, pedido_por → requested_by, total_cent → total_cents, dados → data
- **pedidos_pagamento_linhas → payment_request_lines**: pedido_id → request_id, linha → line_no, fornecedor_id → supplier_id, descricao → description, montante_cent → amount_cents, prazo → due_date, referencia → reference, dados → data
- **permissoes → permissions**: papel → role, membro_id → member_id, pagina → page, nivel → level
- **pessoal_locais → personal_places**: nome → name, raio → radius_m, local → place
- **pessoal_obrigacoes → personal_obligations**: titulo → title, projeto_id → project_id, ordem → sort_order, duracao_prevista → planned_minutes, prazo → due_date, estado → status, concluida_em → completed_at, local → place, depende_de → depends_on, origem → source, dados → data
- **pessoal_picks → personal_picks**: tipo → type, dados → data
- **pessoal_projetos → personal_projects**: nome → name, estado → status, prazo → due_date, ordem → sort_order, ultimo_avanco_em → last_progress_at, contexto → context, dados → data
- **pessoal_tarefas → personal_todos**: texto → text, concluida → done, concluida_em → completed_at, dados → data
- **pessoal_vistas → personal_views**: vista → view_name, dados → data
- **pessoas → people**: nome → name, funcao → job_title, ativo → active, data_admissao → hire_date, cor → color, dados → data
- **pessoas_sensivel → people_sensitive**: pessoa_id → person_id, nif → tax_id, vencimento_base_cent → base_salary_cents, salario_cent → salary_cents, valor_hora_cent → hourly_rate_cents, tipo_contrato → contract_type, categoria → category, dados → data
- **preparacoes → preparations**: codigo → code, nome → name, categoria → category, rendimento_qtd → yield_qty, rendimento_unidade → yield_unit, custo_manual → manual_cost, custo_manual_por_unidade → manual_cost_per_unit, arquivado → archived, dados → data
- **produtos → products**: codigo → code, descricao → description, categoria → category, subcategoria → subcategory, receita_id → recipe_id, dados → data
- **receitas → recipes**: nome → name, categoria → category, pvp_cent → retail_price_cents, dados → data
- **receitas_componentes → recipe_components**: receita_id → recipe_id, preparacao_pai_id → parent_preparation_id, ordem → sort_order, ingrediente_id → ingredient_id, preparacao_id → preparation_id, quantidade → quantity, unidade → unit, dados → data
- **recibos_vencimento → payslips**: pessoa_id → person_id, mes → month, sujeito_cent → taxable_cents, nao_sujeito_cent → non_taxable_cents, liquido_cent → net_cents, dados → data
- **reconciliacao_bancaria → bank_reconciliations**: chave → key, conta → account_code, ligado → linked, valor_cent → amount_cents, data_movimento → booking_date, movimentos → transaction_ids, dados → data
- **reconciliacao_descartes → reconciliation_dismissals**: chave → key, motivo → reason, autor → author, dados → data
- **reconciliacao_resolvidos → reconciliation_resolutions**: chave → key, razao → reason, autor → author, dados → data
- **regras_classificacao → classification_rules**: padrao → pattern, rubrica → pnl_category, despesa → expense, origem_exemplo → example_source, dados → data
- **saft_importacoes → saft_imports**: ficheiro → file_name, origem → source, importado_em → imported_at, dia_inicio → first_day, dia_fim → last_day, documentos → document_count, total_cent → total_cents, dados → data
- **social_calendario → social_calendar**: data → planned_date, hora → time_label, estado → status, dados → data
- **social_config → social_settings**: tipo → type, dados → data
- **social_metricas_diarias → social_daily_metrics**: rede → network, dia → day, dados → data
- **social_perfil → social_profiles**: rede → network, dados → data
- **social_posts → social_posts**: rede → network, data_hora → occurred_at, dados → data
- **temperaturas → temperature_logs**: data_hora → occurred_at, equipamento_id → equipment_id, temperatura → temperature, pessoa_id → person_id, pessoa_nome → person_name, foto → photo_path, dados → data
- **turnos → shifts**: data → shift_date, turno → shift, pessoas → people
- **vendas_dias → sales_days**: dia_operacao → business_day, total_cent → total_cents, liquido_cent → net_cents, documentos → document_count, ficheiro → file_name, importado_em → imported_at, resumo → summary
- **vendas_documentos → sales_documents**: numero → number, tipo_documento → document_type, dia_operacao → business_day, dia_fiscal → fiscal_day, emitido_em → issued_at, total_cent → total_cents, liquido_cent → net_cents, meio_pagamento → payment_method, saft_importacao_id → saft_import_id, dados → data
- **vendas_linhas → sales_lines**: documento_id → document_id, linha → line_no, produto_codigo → product_code, descricao → description, quantidade → quantity, total_cent → total_cents, iva_pct → vat_pct, dados → data

## Vistas

- vendas_por_dia → sales_by_day
- vendas_por_mes → sales_by_month: dias → days
- vendas_por_semana → sales_by_week: semana_inicio → week_start
- vendas_por_hora → sales_by_hour: hora → hour
- vendas_por_turno → sales_by_shift: turno → shift
- caixa_por_mes → cash_by_month: entradas_cent → in_cents, saidas_cent → out_cents, movimentos → transaction_count
- banco_por_mes → bank_by_month: conta → account_code, creditos_cent → credits_cents, debitos_cent → debits_cents, movimentos → transaction_count
- custos_por_mes → costs_by_month: registos → record_count

## Funções, triggers e políticas

- gioco.e_privilegiado() → gioco.is_privileged
- gioco.permissao_padrao(text, text) → gioco.default_permission
- gioco.t_rasto() → gioco.t_trail
- gioco.t_proibir_apagar() → gioco.t_block_delete
- gioco.t_auditoria() → gioco.t_audit
- gioco.meu_papel(uuid) → gioco.my_role
- gioco.pode(uuid, text, text) → gioco.can
- gioco.preparar_tabela_base(text, text, boolean) → gioco.prepare_table_base
- gioco.preparar_tabela(text, text, boolean) → gioco.prepare_table
- gioco.area_do_bucket(text) → gioco.bucket_area
- gioco.empresa_do_caminho(text) → gioco.company_from_path
- gioco.pin_pre(uuid, text) → gioco.pin_prehash
- public.verificar_pin_loja(uuid, text) → public.check_store_pin
- public.definir_pin_loja(uuid, text) → public.set_store_pin
- trigger rasto → trail
- trigger auditoria → audit
- trigger proibir_apagar → block_delete
- trigger proibir_truncate → block_truncate
- trigger auditoria_sem_alterar → audit_log_no_change
- trigger auditoria_sem_truncate → audit_log_no_truncate
- política ler → can_read
- política inserir → can_insert
- política alterar → can_update
- política gioco_ler → gioco_can_read
- política gioco_inserir → gioco_can_insert
- tabela interna gioco.tabelas → gioco.tables (tabela → table_name, com_loja → has_store)
- opção de sessão gioco.sem_auditoria → gioco.skip_audit
- interruptor dos programas GIOCO_DESTINO → GIOCO_TARGET
