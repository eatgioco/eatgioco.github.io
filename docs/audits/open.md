# Correções em aberto (auditor)

Escrito SÓ pelo auditor automático (ver `scripts/auditor-prompt.md`). Quem constrói não mexe aqui:
corrige o código e o auditor confirma e tira a linha na auditoria seguinte.
Cada linha aparece a vermelho no mapa (`/app/map`).

| O quê | Onde | Regra |
|---|---|---|
| Ver relatório privado de segurança | supabase/relatorios/ | Segurança (repositório público) |
| Janela pequena sem tamanho fixo: dar-lhe largura e altura fixas | web/src/components/window.tsx:17 | Janelas de tamanho fixo |
| Confirmação fica presa em «a gravar» se a ação lançar erro: libertar sempre | web/src/components/confirm.tsx:42 | Código limpo, sem pontas soltas |
| Mesma ação com dois nomes: «Move to another role» e «Change role»; usar um só | web/src/pages/role.tsx:244 e person-actions.tsx:145 | Homogeneidade |
| Menu ⋯ no cabeçalho da função repete o ⋯ da lista (na pessoa já saiu) | web/src/pages/role.tsx:102 | Homogeneidade; opções repetidas saem |
| Menu de ações em massa é um botão «Actions ⌄» com texto, não o ⋯ | web/src/pages/people.tsx:504 | Menu de ações: um só ícone ⋯ |
| Filtros do histórico sempre abertos em linha, em vez do botão de filtro | web/src/pages/access-history.tsx:174 | Homogeneidade (filtro) |
| Pesquisa em duas formas: campo sempre aberto (Contacts) e lupa (People) | web/src/pages/contacts.tsx:90 e people.tsx:279 | Homogeneidade |
| Botão de criar em quatro sítios diferentes conforme a página | custom-fields.tsx:58, roles.tsx:29, role.tsx:228, contacts.tsx:52 | Homogeneidade |
| Botão de tirar opção é um button do HTML, não a peça de botões | web/src/pages/custom-fields.tsx:212 | Botões: components/button.tsx |
| Janela de contacto sem Cancel, ao contrário das outras janelas | web/src/areas/contacts/contact-dialog.tsx:156 | Homogeneidade |
| Janelas da própria página (palavra-passe, PIN) sem Cancel e com o Save fora do rodapé | web/src/pages/person.tsx:888 | Homogeneidade |
| Mesma tabela de pessoas com colunas «Name/Status» na função e «Employee/Access status» na lista | web/src/pages/role.tsx:180 | Homogeneidade |
| Exemplos dentro do campo Item (Add item da pessoa); no Add person já saíram | web/src/pages/person.tsx:560 | Sem textos de ajuda |
| Back e Next do convite não ficam juntos à esquerda com o botão final à direita | web/src/pages/invite.tsx:192 e 201 | Back e Next juntos à esquerda |
| Duas peças para escolher uma de poucas: botões «Choice» e RadioGroup | add-person.tsx:523 e role.tsx:450 | Uma peça única; não se desenham peças novas |
| Copy from another person lista pessoas desativadas | web/src/areas/organization/add-person.tsx:120 | Sem pontas soltas |
| Ações em massa oferecidas a quem não se pode mudar (só tira a própria pessoa) | web/src/pages/people.tsx:488 | Sem pontas soltas |
| Notes: duplo clique em Save grava duas notas (sem bloqueio) | web/src/pages/person.tsx:592 | Sem pontas soltas |
| Edit in table: Cancel e o link Organization deitam fora as alterações sem perguntar | web/src/areas/organization/edit-table.tsx:260 | Sem pontas soltas |
| Estado de erro nunca preenchido em Login and security (código morto) | web/src/pages/person.tsx:691 e 711 | Zero código morto |
| Endereço my-page sem ficheiro próprio em pages/; o teste só confere num sentido | web/src/config/routes.json:12; pieces.test.ts:115 | Uma página por endereço |
