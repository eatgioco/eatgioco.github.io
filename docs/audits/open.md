# Correções em aberto (auditor)

Escrito SÓ pelo auditor automático (ver `scripts/auditor-prompt.md`). Quem constrói não mexe aqui:
corrige o código e o auditor confirma e tira a linha na auditoria seguinte.
Cada linha aparece a vermelho no mapa (`/app/map`).

| O quê | Onde | Regra |
|---|---|---|
| Ver relatório privado de segurança | supabase/relatorios/ | Segurança (repositório público) |
| Filtro de função sempre aberto na janela Add employees: pôr no botão de filtro | web/src/pages/role.tsx:315 | Homogeneidade (filtro) |
| Add item e Add note em outline; os outros botões de criar são o principal | web/src/areas/organization/person-page.tsx:459 e 608 | Diferenças de aspeto: o mesmo em todo o OS |
