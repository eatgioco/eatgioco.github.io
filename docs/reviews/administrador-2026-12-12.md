# Revisão independente — Área Administrator (12/12/2026)

Revisor: agente novo, que não escreveu o código. Só leitura (nenhum ficheiro de código mudado).
Áreas revistas (de `web/src/config/areas.json`): organization, entry, owner — páginas People, Person,
My page, Roles, Role, History, Custom fields, Sign in, Password, Invitation e Map, as partes de
`web/src/areas/organization/`, as peças de `web/src/components/` (fora de `ui/`), `web/src/app/layout.tsx`,
`web/src/lib/{permissions,person,contracts,inventory,supabase}.ts` e as migrações `20261214*`–`20261220*`.
Verificações corridas em `web/`: `npx tsc -b` (sem erros), `npx knip` (nada por usar),
`npx vitest run` (7 ficheiros, 55 testes, todos passam).

## Resumo

O código está arrumado e as regras de base cumprem-se quase todas: as peças únicas são usadas, as
ações que ainda não funcionam aparecem inativas (com uma exceção importante), as confirmações são
janelas do OS, o ⋯ está sempre no fim da linha e os cabeçalhos das páginas de detalhe seguem
«[secção] › [nome ⌄]». A base de dados recusa o que deve recusar nas mudanças de acesso
(`change_access`, `create_role`, `rename_role`, `archive_role`, `access_history` exigem administrador).

O mais sério:

1. **Média — mudar o email de outra pessoa.** Detalhe num relatório privado (fora do repositório público).
2. **O «Email invitation» do Add person está ativo e escolhido por omissão, mas não envia email
   nenhum** — contra a regra «ações que ainda não funcionam aparecem inativas» (achado 2).
3. **O convite ainda está no ⋯ e no menu em lote da lista de pessoas**, quando a decisão da Ronda 3
   diz que saiu dali; o inventário e o próprio registo de «Removidas» contradizem-se (achado 3).

O resto são pontas soltas pequenas e coisas a confirmar com o Manel.

## O inventário corresponde ao código?

Quase tudo. Diferenças:

- `docs/inventory.md` (People, linhas «Send invitation» no menu Actions e no ⋯ da linha) dizem `feito`,
  mas `docs/decisoes-administrador.md:150` (Ronda 3) diz que o convite saiu do ⋯ e da barra de ações em
  lote. O registo «Removidas» só fala do «Resend», e a linha de 12/12 sobre o menu ⋯ da página da pessoa
  diz que o convite continua «no ⋯ de cada linha na lista de pessoas». Uma das três coisas está errada
  (ver achado 3).
- `docs/inventory.md` (Add person, «Email invitation») está honesto — diz «hoje faz o mesmo que o
  WhatsApp link» — mas o estado `à espera` não chega: a escolha devia estar inativa (achado 2).
- `docs/inventory.md` (Removidas, 12/12): «exemplos no botão Add item» saíram como texto de ajuda, mas a
  janela «Add item» da página da pessoa ainda tem o exemplo «Keys, uniform, card…» dentro do campo
  (`web/src/pages/person.tsx:560`). No Add person o mesmo campo diz só «Item»
  (`web/src/areas/organization/add-person.tsx:392`): a mesma coisa com dois textos.
- `docs/inventory.md` (Map): não fala do ramo «Auditor» que está a ser acrescentado ao mapa
  (`web/src/lib/inventory.ts`, `web/vite.config.ts`, alterações por gravar no git). Quando forem
  gravadas, falta a linha no inventário.
- `docs/inventory.md` (Custom fields): não diz que um campo não se pode tirar (não há «Delete»/arquivar);
  se é de propósito, devia estar escrito; se não, é `à espera` (achado 12).
- Tudo o resto (Frame, Sign in, Password, Invitation, Person, My page, Roles, Role, History, Map,
  proteções das páginas e endereços antigos) bate certo com o código.

## Achados

1. **Mudar o email de outra pessoa** — gravidade: média. Detalhe no relatório privado.

2. **«Email invitation» ativo sem enviar email** — gravidade: média.
   - Onde: `web/src/areas/organization/add-person.tsx:125-134` e `:199`.
   - O que está mal: com email preenchido, a escolha fica ativa e escolhida por omissão, e o botão
     final diz «Add and invite», mas não sai email nenhum: só se cria o link, igual ao WhatsApp. Quem
     usa pensa que a pessoa recebeu um email. Viola «ações que ainda não funcionam aparecem inativas».
   - O que proponho: deixar a escolha inativa até haver a caixa os@eatgioco.com, e a escolha por
     omissão passar a ser o link.

3. **Convite repetido no ⋯ e no menu em lote, contra a decisão da Ronda 3** — gravidade: média (por decidir).
   - Onde: `web/src/areas/organization/person-actions.tsx:131`, `:138-142` (⋯ da linha);
     `web/src/pages/people.tsx:512-513` (menu Actions em lote); `docs/decisoes-administrador.md:150`.
   - O que está mal: a decisão diz «reenvia-se só na linha Invitation de Login and security (saiu a
     faixa do topo, o ⋯ e a barra de ações em lote)». O código e o inventário ainda têm «Send
     invitation» nos dois sítios. Pode ser que a decisão valha só para o «reenviar» (o «Removidas» só
     fala de «Resend») — mas então o texto da decisão está errado.
   - O que proponho: perguntar ao Manel. Se a decisão vale para tudo, tirar dos dois menus e escrever em
     «Removidas»; se vale só para o reenviar, corrigir o texto em `decisoes-administrador.md`. Atenção: o
     menu em lote é o único sítio para convidar várias pessoas de uma vez (tirar elimina uma função real).

4. **Erro de campo personalizado leva ao passo errado no Add person** — gravidade: baixa.
   - Onde: `web/src/areas/organization/add-person.tsx:203-215`.
   - O que está mal: o erro `invalid_field` traduz-se para `add.invalidField`, que começa por `add.` e
     por isso manda para o passo «General», não para o dos campos personalizados onde está o erro.
   - O que proponho: escolher o passo pelo código do erro da base (`invalid_field` → passo custom), não
     pelo prefixo do texto.

5. **A peça «Choice» está dentro de uma área** — gravidade: baixa.
   - Onde: `web/src/areas/organization/add-person.tsx:523`.
   - O que está mal: é a peça de escolha decidida para o OS (as cartas de «Access»), mas vive no ficheiro
     do Add person. Pela estrutura do CLAUDE.md, uma peça comum vive em `components/`.
   - O que proponho: se é para ser a peça do OS, mudar para `components/choice.tsx` com teste em
     `pieces.test.ts`; se é só do Add person, fica — mas então não é uma «peça».

6. **A janela pequena não tem tamanho fixo** — gravidade: baixa.
   - Onde: `web/src/components/window.tsx:17` (`small: "max-h-[85svh] overflow-y-auto"`).
   - O que está mal: a regra diz «janelas de tamanho fixo»; a pequena cresce e encolhe com o conteúdo
     (só tem altura máxima). A grande é fixa.
   - O que proponho: confirmar com o Manel se «fixo» é só a largura; se for também a altura, fixá-la.

7. **Edit in table perde as alterações sem perguntar** — gravidade: baixa.
   - Onde: `web/src/areas/organization/edit-table.tsx:247`, `:260`.
   - O que está mal: «Cancel» e o link «Organization» saem da tabela e deitam fora tudo o que foi
     escrito, sem a janela de confirmação do OS.
   - O que proponho: com alterações por gravar, perguntar com `useConfirm` antes de sair.

8. **A confirmação fica presa se a ação falhar com exceção** — gravidade: baixa.
   - Onde: `web/src/components/confirm.tsx:42-47`.
   - O que está mal: se a função `yes` lançar um erro (em vez de o devolver), `busy` nunca volta a
     falso e o botão fica inativo até fechar a janela.
   - O que proponho: `try/finally` à volta da chamada.

9. **Itens entregues aceitam datas impossíveis** — gravidade: baixa.
   - Onde: `supabase/migrations/20261217090000_person_page.sql:352-369` (`hand_item`, `return_item`).
   - O que está mal: aceita entrega no futuro e devolução antes da entrega.
   - O que proponho: recusar na base (`returned >= handed`, nenhuma data no futuro).

10. **Dono da plataforma semeado como «o primeiro administrador»** — gravidade: baixa.
    - Onde: `supabase/migrations/20261220090000_platform_owner.sql:11-16`.
    - O que está mal: a migração põe como dono da plataforma o primeiro administrador que encontra na
      base, sem nomear a pessoa. Hoje é o Manel, mas numa base nova (ou de ensaio) seria outro. Algumas
      funções aqui também não têm `pg_temp` no `search_path`, ao contrário do resto.
    - O que proponho: semear pelo email do Manel (ou à mão) e usar o mesmo `search_path` de sempre.

11. **«Copy from another person» lista pessoas desativadas** — gravidade: baixa.
    - Onde: `web/src/areas/organization/add-person.tsx:120-122`.
    - O que proponho: deixar de fora as desativadas (como o salto «nome ⌄» já faz), ou confirmar com o
      Manel que é de propósito.

12. **Um campo personalizado não se pode tirar** — gravidade: baixa (por decidir).
    - Onde: `web/src/pages/custom-fields.tsx:86-95` (o ⋯ só tem «Edit»).
    - O que proponho: perguntar ao Manel se quer «Archive»; se não, escrever no inventário que é de
      propósito.

13. **Janelas da própria página diferentes das outras** — gravidade: baixa.
    - Onde: `web/src/pages/person.tsx:875-897` (Change password / Change PIN) e `:775-786` (New PIN).
    - O que está mal: em todas as outras janelas há «Cancel» e «Save» juntos no rodapé, à direita;
      aqui o «Save» é um botão solto na largura do formulário e não há «Cancel». A janela do PIN novo
      não tem botão nenhum.
    - O que proponho: usar o mesmo rodapé (`DialogFooter` com Cancel + Save) em todas.

14. **«Back» e «Next» do convite não seguem a regra** — gravidade: baixa.
    - Onde: `web/src/pages/invite.tsx:192` («Next» sozinho) e `:201-209` («Back» no topo, longe do
      botão final).
    - O que está mal: a regra diz «Back» e «Next» juntos à esquerda e o botão final isolado à direita
      (como no Add person).
    - O que proponho: pôr «Back» ao lado do botão final, à esquerda, e o botão final à direita.

15. **Notas: duplo clique grava duas notas** — gravidade: baixa.
    - Onde: `web/src/pages/person.tsx:591-601` e `:649` (o «Save» das notas não fica inativo enquanto grava).
    - O que proponho: um `busy` como nas outras janelas.

16. **Exemplo dentro do campo «Item»** — gravidade: baixa.
    - Onde: `web/src/pages/person.tsx:560` (`add.itemExamples` = «Keys, uniform, card…»).
    - O que está mal: o «Removidas» de 12/12 diz que os exemplos do Add item saíram (texto de ajuda),
      e no Add person o mesmo campo não os tem.
    - O que proponho: tirar o exemplo e apagar a chave `add.itemExamples` dos dois `i18n`.

17. **Ações em lote para quem não se pode mudar** — gravidade: baixa.
    - Onde: `web/src/pages/people.tsx:488`, `:514-517`.
    - O que está mal: «Change role» e «Add to store» usam todas as escolhidas menos a própria, sem ver se
      cada uma se pode mudar. A base recusa (só administradores mudam acessos; administradores e o
      próprio são recusados), por isso não é falha de segurança — mas uma pessoa recusada faz cair o
      lote inteiro com um erro geral.
    - O que proponho: deixar de fora (e contar) as que não se podem mudar, antes de enviar.

## Confirmação

Confirmado pelo mesmo revisor contra o commit `157ab03` e a migração `20261221090000_review_fixes.sql`.
Verificações corridas outra vez em `web/`: `npx tsc -b` sem erros, `npx knip` sem nada, `npx vitest run`
com 7 ficheiros e 61 testes, todos a passar.

1. **Corrigido.** Só um administrador muda o email de outra pessoa, tanto na página (`person_can`) como
   na própria `gioco.change_email` (`must_be_admin`). A mudança fica no histórico como «Email changed»,
   e o histórico mostra-a e deixa filtrá-la. O detalhe está no relatório privado.
2. **Corrigido.** «Email invitation» aparece inativo e a escolha por omissão passou a ser o link
   (`add-person.tsx`). O inventário diz `à espera: caixa os@eatgioco.com`.
3. **Fica para o Manel.** O convite continua no ⋯ e no menu em lote. O inventário marca as três linhas
   `à espera: o Manel decide…`. O texto da Ronda 3 em `decisoes-administrador.md` continua por acertar
   com a decisão que ele tomar.
4. **Corrigido.** `invalid_field` e `needs_field` levam ao passo dos campos personalizados.
5. **Corrigido.** O «Choice» deixou de ser uma peça própria: usa o RadioGroup do shadcn/ui tal como vem.
   É só um invólucro do Add person, por isso pode ficar na pasta da área.
6. **Corrigido.** A janela pequena tem agora altura fixa (`window.tsx`).
7. **Corrigido.** Sair da edição em tabela com alterações por gravar pergunta primeiro numa janela do
   OS, tanto pelo «Cancel» como pelo «Organization».
8. **Corrigido.** `try/finally` em `confirm.tsx`; um erro passa a mostrar «error.save».
9. **Corrigido.** A base recusa datas no futuro (com um dia de margem) e a devolução antes da entrega.
   O ecrã mostra o erro `items.invalid`.
10. **Corrigido em parte.** O `pg_temp` está agora em todas as funções security definer. A semente do
    dono da plataforma ficou como estava: já foi aplicada e o dono é o Manel. Só volta a importar numa
    base nova, e fica para o Manel decidir.
11. **Corrigido.** «Copy from another person» deixa de fora as pessoas desativadas.
12. **Fica para o Manel.** Está escrito no inventário: «Tirar um campo · à espera: o Manel decide».
13. **Corrigido.** «Change password» e «Change PIN» têm o rodapé Cancel + Save, e a janela do PIN novo
    tem botão de fechar (`person-page.tsx`, `password-form.tsx`).
14. **Corrigido.** No convite, «Back» fica à esquerda e o botão final à direita, no mesmo rodapé.
    «Next» fica sozinho à esquerda no primeiro passo.
15. **Corrigido.** O «Save» das notas fica inativo enquanto grava.
16. **Corrigido.** O exemplo saiu do campo «Item» e a chave `add.itemExamples` já não existe.
17. **Corrigido.** As ações em lote deixam de fora a própria pessoa, os administradores e os externos.
    As escolhidas que ficam de fora não são contadas no ecrã, mas a base continua a recusar o resto.

Diferenças do inventário apontadas acima: as de 3, 12, 16 e do «Copy from another person» estão
acertadas. O ramo «Auditor» do mapa entrou nos commits anteriores (`67be0d8`, `7ca3435`), que esta
revisão não cobriu.
