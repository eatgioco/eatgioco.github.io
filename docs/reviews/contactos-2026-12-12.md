# Revisão independente — Área Contacts (12/12/2026)

Revisor: agente novo, que não escreveu o código. Só leitura (nenhum ficheiro de código mudado).
Verificações corridas: `npx vitest run src/areas/contacts` (2 testes, passam) e `npx tsc -b` (sem erros).

## Resumo

A página funciona e o código é pequeno e arrumado. Mas há três problemas sérios:

1. **Só os administradores veem alguma coisa.** Desde a migração de 15/12 todas as permissões por área
   foram fechadas; as tabelas `suppliers`, `people` e `contacts` só abrem a administradores. Quem não é
   administrador abre Contacts e vê tudo a zero e «No contacts to show.», sem aviso. O inventário diz
   «Todos veem».
2. **Serviços arquivados no sistema antigo voltam a aparecer.** O sistema antigo arquivava com
   `arquivado: true`; a cópia guardou isso dentro de `data` e a página nova só esconde `voided_at`.
3. **Funções da página antiga desapareceram sem ficar escritas** (prazo de entrega, valor mínimo,
   condições de pagamento e plataforma de encomenda dos fornecedores, em modo gestão).

O resto são pontas soltas e coisas por decidir pelo Manel.

## O inventário corresponde ao código?

Quase tudo. Diferenças:

- `docs/inventory.md:23` e `:87` («Quem vê: todos os que entraram» / «Todos veem»): o menu e a página
  abrem para todos, mas os dados só chegam a administradores (ver achado 1). Falta escrever isto.
- `docs/inventory.md:91` (Search): diz «por nome, categoria ou função», mas também procura a pessoa de
  contacto e os produtos dos fornecedores e o «Contact» dos serviços (`web/src/pages/contacts.tsx:40`, `:47`).
- Faltam linhas: a linha «Orders» [Encomendas] do cartão do fornecedor (`contacts.tsx:124-127`), o texto
  «No contacts to show.» (`web/src/areas/contacts/contact-card.tsx:16-17`) e o aviso de erro com
  «Try again» (`contacts.tsx:37`, `:89`).
- `docs/inventory.md:97` (WhatsApp): só aparece se o número tiver pelo menos 10 dígitos ou for um link
  `https://` (`web/src/lib/contacts.ts:23-29`); um número mal escrito faz o botão desaparecer em silêncio.
- Os cartões das emergências também mostram Email e WhatsApp se vierem do sistema antigo, mas a janela das
  emergências não deixa editar nem apagar esses dois campos (`contact-dialog.tsx:138-140`). Não está escrito.
- Funções da página antiga que saíram sem ficar escritas onde continuam (regra do inventário): ver achado 3.
- Os estados «à espera» de Edit / New service / New emergency estão certos (decisão do Manel por tomar).

## Achados

1. **Alta — só administradores veem contactos; os outros veem a página vazia.**
   Onde: `supabase/migrations/20261215090000_permissions.sql:130` (todas as permissões por área anuladas),
   `:12-13` («open to administrators only until each one is built»); políticas de leitura feitas por
   `gioco.preparar_tabela` com área `fornecedores`/`equipa` (`supabase/migrations/20261209120100_tabelas.sql:161`,
   `:173`, `:537`); página em `web/src/pages/contacts.tsx:31-48`.
   O que está mal: a área Contacts está «construída», mas as áreas `suppliers` e `team` continuam fechadas.
   A base de dados não dá erro, devolve listas vazias, e a página mostra «Suppliers (0)… No contacts to show.»
   como se não houvesse contactos. O inventário diz que todos veem.
   Proposta: o Manel decide quem vê e quem edita contactos; depois abrir as áreas certas (ou uma área
   própria `contacts`) na base de dados, e corrigir o inventário. Até lá, escrever no inventário «só
   administradores (à espera)».

2. **Alta — serviços arquivados no sistema antigo reaparecem.**
   Onde: cópia em `supabase/ferramentas/copia-firebase.mjs:220-222` (o `arquivado` fica dentro de `dados`);
   leitura em `web/src/lib/contacts.ts:88-92` (só filtra `voided_at`); a página antiga escondia-os
   (`contactos.html:913`, arquivava em `contactos.html:1098`).
   O que está mal: qualquer serviço arquivado no Firebase aparece como ativo no OS novo.
   Proposta: na cópia, passar `arquivado: true` para `voided_at` (como já se faz noutras tabelas,
   `copia-firebase.mjs:205`, `:260`); entretanto confirmar no Supabase se há contactos com
   `data->>'arquivado' = 'true'`.

3. **Média — funções da página antiga desapareceram sem ficar escritas.**
   Onde: `contactos.html:852-860` (em modo gestão: Prazo, Mínimo, Pagamento, Plataforma do fornecedor);
   `web/src/lib/contacts.ts:78` não lê esses campos.
   O que está mal: a regra do inventário diz que nenhuma função desaparece sem ficar escrito onde continua.
   Proposta: o Manel decide se voltam (para quem edita) ou se ficam para a futura área Fornecedores; escrever
   a decisão no inventário.

4. **Média — acesso a dados de fornecedores.** Detalhe num relatório privado (fora do repositório público).

5. **Média — quem edita contactos fica também a poder editar fornecedores.** Detalhe no mesmo relatório privado;
   entra na decisão do Manel sobre quem edita contactos.

6. **Média — pesquisa feita com uma peça diferente da de People.**
   Onde: `contacts.tsx:90-96` (campo sempre aberto, largura toda) vs `web/src/pages/people.tsx:279-284`
   (lupa que abre o campo).
   O que está mal: a regra da homogeneidade — a mesma coisa usa sempre a mesma peça única. Pesquisar não tem
   peça única em `components/`.
   Proposta: perguntar ao Manel qual das duas fica como base e fazer uma peça única de pesquisa para todo o OS.

7. **Média — «Edit» é um botão no cartão em vez do menu de ações (⋯).**
   Onde: `contact-card.tsx:83-87`; regra «Menu de ações: um só ícone (⋯) e uma só posição»
   (`components/actions-button.tsx`). O «Archive» vive dentro da janela (`contact-dialog.tsx:157-171`).
   O que está mal: noutros sítios do OS as ações de um registo estão no ⋯; aqui há um botão à parte.
   Proposta: perguntar ao Manel se o cartão de contacto segue a mesma regra (⋯ com Edit e Archive).

8. **Baixa — cartões em vez da peça de lista, com exceção escrita no teste sem decisão registada.**
   Onde: `web/src/app/pieces.test.ts:43-46` («the contact cards are content, not a page»);
   regra «Listas: sempre com caixa e contorno… (`components/list.tsx`)».
   Proposta: confirmar com o Manel e escrever a decisão em CLAUDE.md; se não houver decisão, é uma variante
   criada só para um ecrã.

9. **Baixa — ecrãs importam `components/ui/` diretamente.**
   Onde: `contacts.tsx:9` (`ui/input`), `contact-card.tsx:1,3-10` (`ui/badge`, `ui/card`),
   `contact-dialog.tsx:5-12` (`ui/checkbox`, `ui/field`, `ui/input`).
   O que está mal: CLAUDE.md diz «`components/ui/` — nenhum ecrã o importa diretamente». As outras áreas
   fazem o mesmo (`pages/people.tsx`, `pages/role.tsx`…), e o teste das peças só trava botões, janelas e cartões.
   Proposta: o Manel decide se a regra é mesmo para todas as peças; se for, alargar o teste.

10. **Baixa — `normalize` (regra geral de pesquisa) vive em `lib/contacts.ts` e é usado pela Organization.**
    Onde: `web/src/lib/contacts.ts:5-10`; usado em `web/src/areas/organization/edit-table.tsx:43` e `pages/people.tsx:147`.
    Proposta: mudar para um `lib/` geral (ex.: `lib/text.ts`), para uma área não depender de outra.

11. **Baixa — texto explicativo no rótulo da caixa «Private».**
    Onde: `web/src/i18n/en.ts:92` («Private: only for people who can edit contacts»).
    O que está mal: está muito perto de um texto de ajuda (regra: nada de textos de ajuda).
    Proposta: rótulo só «Private».

12. **Baixa — campo «Order» aceita decimais e dá uma mensagem enganadora.**
    Onde: `contact-dialog.tsx:93` e `:140` (`Number(form.order)`; coluna inteira na base de dados).
    O que está mal: «1.5» é recusado pela base de dados e aparece «It was not saved. Check your connection…».
    Também a emergência nova não sugere o número seguinte, como fazia a página antiga (`contactos.html:1114-1116`).
    Proposta: aceitar só números inteiros no campo; pré-preencher o seguinte (se o Manel quiser).

13. **Baixa — arquivar fecha a confirmação antes de saber se correu bem.**
    Onde: `contact-dialog.tsx:163-166` (`() => void write(...)`), enquanto `components/confirm.tsx:16`, `:44-47`
    permite devolver a recusa para aparecer na própria janela de confirmação.
    Proposta: devolver o erro ao `ask`, como as outras confirmações.

14. **Baixa — campos sem limite de tamanho; ordenação com língua fixa.**
    Onde: `contact-dialog.tsx:104-110` (sem `maxLength`, ao contrário de `components/field-input.tsx:135`);
    `lib/contacts.ts:97` (`localeCompare(..., "pt")` fixo, apesar de o produto ser em inglês com `locale()`).

15. **Baixa — nota em `docs/decisoes-administrador.md:21` («A página Contactos está parada: não mexer»).**
    A área foi mexida e o inventário diz «feito»; a nota está desatualizada ou a área não devia estar a mudar.
    Proposta: o Manel confirma e atualiza a nota.

16. **Baixa — testes cobrem pouco.**
    Onde: `web/src/areas/contacts/contacts.test.tsx` (só criar um serviço e as regras de texto).
    Faltam: privados escondidos para quem não edita, botões escondidos sem permissão, arquivar com confirmação,
    erro «não tem permissão».

## Confirmação

Verificado contra o commit `157ab03` (12/12/2026), só a ler. `npx vitest run src/areas/contacts src/app/pieces.test.ts`
(19 testes, passam) e `npx tsc -b` (sem erros).

1. **Fica para o Manel.** A base de dados não mudou: só os administradores veem dados. Mas o inventário passou a dizê-lo
   (`docs/inventory.md:97`, «à espera: decisão de quem vê/edita»). Falta uma coisa: a linha do menu
   (`docs/inventory.md:23`) ainda diz «Todos veem». Deve dizer o mesmo que a linha 97.
2. **Corrigido.** A leitura esconde os contactos com `arquivado` (`web/src/lib/contacts.ts:99`, com `true` ou `"true"`).
   Há um teste que confirma que nunca aparecem. A cópia (`copia-firebase.mjs`) não mudou. Isto chega, porque a página
   filtra ao ler.
3. **Fica para o Manel.** A função continua fora, mas agora está escrita no inventário (`docs/inventory.md:98`, «à espera»),
   como a regra pede. Resolvido do lado do inventário.
4. **Fica para o Manel.** A base de dados não mudou. Ver o relatório privado. Tem de ficar resolvido antes de a área
   abrir a quem não é administrador.
5. **Fica para o Manel.** Faz parte da decisão sobre quem edita contactos (`docs/inventory.md:92`, `:106`, «à espera»).
   Ver o relatório privado.
6. **Corrigido.** Agora há uma só peça de pesquisa, `components/search.tsx`, usada em Contacts e em People. O teste
   `pieces.test.ts` («uma só peça de pesquisa») impede que apareça uma segunda.
7. **Corrigido.** «Edit» e «Archive» estão no ⋯ (`components/actions-button.tsx`), no fim do cartão
   (`contact-card.tsx:91-108`).
8. **Não corrigido.** A exceção do `ui/card` continua em `pieces.test.ts:43-44` e não há decisão do Manel escrita sobre ela.
   Isto é aspeto, por isso pela regra de 12/12 não se pergunta. Mesmo assim, a exceção devia ficar registada em
   `docs/decisoes-administrador.md`.
9. **Já não é um problema.** A regra do CLAUDE.md mudou: as bases sem peça comum usam-se diretamente.
   `ui/input`, `ui/checkbox`, `ui/field` e `ui/badge` não têm peça comum, por isso podem ser usadas assim.
10. **Corrigido.** `normalize` passou para `web/src/lib/text.ts`, e as duas áreas importam-na de lá.
11. **Corrigido.** O rótulo diz agora só «Private» (`contacts.private`).
12. **Corrigido.** O campo só aceita números inteiros: os outros caracteres são tirados e há a mensagem
    `contacts.invalidOrder`. Uma emergência nova já vem com o número seguinte (`nextOrder`).
13. **Corrigido.** A confirmação de arquivar espera pela resposta da base de dados. Se esta recusar, a recusa aparece
    na mesma janela (`contacts.tsx:59-67`, `archiveContact`). Há um teste para isto.
14. **Corrigido.** Todos os campos têm `maxLength` (`contact-dialog.tsx`, `MAX`) e a ordenação usa `locale()`.
15. **Corrigido.** A nota de `docs/decisoes-administrador.md:21` foi atualizada (ronda 6). Ficou uma ponta pequena: a linha
    153 do mesmo ficheiro ainda fala de «confirmação com janela do browser nos Contactos», e isso já não existe.
16. **Corrigido.** Há 4 testes novos: privados só para quem edita e arquivados nunca; sem permissão (sem privados, sem
    criar, sem ⋯); arquivar com confirmação; recusa da base de dados mostrada.

Reparo novo, pequeno: a janela das emergências passou a deixar editar o WhatsApp e o Email. Isto fecha a diferença
apontada na secção do inventário. O inventário (`:110`) já o diz.

**Conclusão:** do lado do código, a área está limpa. Continuam abertos os achados 1, 3, 4 e 5 (decisões do Manel sobre
quem vê e quem edita, e sobre os campos dos fornecedores) e o 8 (exceção sem decisão escrita). Há ainda duas linhas de
documentação por acertar (`inventory.md:23`, `decisoes-administrador.md:153`).
