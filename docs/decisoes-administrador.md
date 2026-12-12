# Página de administrador: decisões do Manel (11/12/2026)

**Ler sempre este ficheiro antes de continuar o trabalho da página de administrador**, e atualizá-lo a cada decisão nova. Se contradisser a memória da conversa, vale este ficheiro; uma mensagem mais recente do Manel vale mais do que ele.

## Onde estamos

- **Parte A (funções e acessos): construída e no ar** (`/app/people`, `/app/person?id=`, `/app/roles`, `/app/role?id=`). As páginas Accounts e Access saíram; os ficheiros estão em `_apagar/web-acessos/`.
- **Permissões: construídas e APROVADAS pelo Manel** (11/12/2026). O botão "Juntar pessoas" de cada função só aparece quando há alguém para juntar.
- **Parte B (Pessoas): passos 1 (lista) e 2 (Add person) e campos personalizados construídos a 11/12/2026, à espera do sim do Manel** (ver "Parte B: decisões"). O passo 3 (página da pessoa) ainda está a ser decidido com o Manel: **não lhe mexer**.
- Cópias de segurança: o agendamento voltou a correr sozinho a 11/12; a cópia diária à mão parou.

## Regras de trabalho

1. **Não inventamos a roda, e nunca nos baseamos num só software.** Para cada ecrã comparam-se vários de referência dessa área e junta-se o que cada um faz melhor. É sobre o funcionamento; o design decide-o o Manel à parte.
2. **Antes de construir cada ecrã:** dizer em português simples o que se tira de cada software, **com a fonte**, e o que se adapta; esperar pelo sim. Depois mostrar o ecrã e esperar pelo sim. Uma parte (A a F) de cada vez.
3. Consultar a ajuda oficial do software e dizer o que não se conseguiu confirmar.
4. **Sem textos explicativos no ecrã.** As regras aplicam-se sem estarem escritas; o que não é permitido não aparece como escolha. Nada de tabelas largas com uma coluna por área.
5. Sempre que houver várias formas razoáveis de fazer uma coisa, o sistema deixa escolher.
6. Só o aspeto de base do shadcn/ui. Ecrã em inglês, com tradução portuguesa. Relatórios ao Manel em português simples.
7. O produto vai ser vendido a outros restaurantes: nada fica preso à GIOCO.
8. A área Fornecedores fica como está. Contactos: na ronda 6 (12/12/2026) o Manel pediu o mesmo tratamento da administração (bases comuns, inventário, limpeza, revisão); o resto continua parado.

## Modelo de permissões: a combinação (11/12/2026)

### Pedido pelo Manel
- **Estrutura (Factorial e Personio):** funções com separadores Employees, Permissions, Visibility e External users; permissões como ações concretas agrupadas por tema, ligadas ou desligadas, com "Save changes"; menu ⋮ com Duplicate. Na lista de funções, uma coluna com quantas pessoas e outra com quantas permissões ligadas.
- **Funções de origem (Deputy):** Employee, Supervisor, Store Manager e Administrator, com permissões de origem sensatas. Administrator tem tudo ligado e não se edita (Factorial). Quem não tem outra função fica Employee, que só vê os próprios dados.
- **Âmbito (Rippling e Deputy):** separar de que pessoas (a própria, as suas lojas, a empresa toda), que dados e o que pode fazer. Visibility com: The whole company, Dynamic group, Their own stores, Manual selection.
- **Antes de gravar (Rippling):** quando muda os acessos de alguém, mostrar o que essa pessoa ganha e perde, e pedir confirmação.
- **Histórico (BambooHR):** registar cada mudança de acessos (função editada, pessoa adicionada ou removida, exceção dada ou tirada), com quem fez e quando.
- **Mantém-se:** exceções por pessoa e "ninguém dá o que não tem" (Toast); lojas por pessoa; quem entra só com PIN não chega às áreas sensíveis; só o tema Employees para já: Add new employees · Import employees (exige Add) · Export employees · See personal info · Edit personal info (exige See) · Edit profile email · Edit employees in bulk · See former employees · Terminate employees · Can add or remove admins (sensível). Uma permissão que depende de outra liga a outra. Os temas das outras áreas entram com cada área.
- **Adaptações aceites:** só se apaga uma função sem ninguém, e fica guardada; cada pessoa está numa só função, com "Move to another group" em Employees; a empresa nunca fica sem administrador; as outras áreas só abrem a administradores até serem construídas.
- **A lista People e a página da pessoa ficam como estão.**

### Proposto por nós, aceite a 11/12/2026
1. Permissões de origem. Employee: ver os próprios dados. Supervisor: vê quem trabalha nas suas lojas, dados pessoais só os seus. Store Manager: nas suas lojas, adicionar, ver e editar dados pessoais, mudar o email, ver antigos e dar saída; não importa, não exporta, não edita em massa.
2. Visibility ganha "Only themselves" (a Factorial não a tem e o Employee precisa). O âmbito de uma permissão nunca passa de quem a função vê.
3. "Can add or remove admins" e editar funções: só o Administrator, como na Personio; não aparece nas outras funções.
4. Ganha/perde: uma linha por pessoa afetada; função sem ninguém grava logo; vale também para mudar de função, lojas, exceções e administrador.
5. Histórico: botão History na lista de funções, só administradores, com filtros por data, função, pessoa e tipo de mudança, e "See details". Não se edita nem apaga.
6. External users: quem entra no sistema sem ser empregado (ex.: contabilista). Não aparece em People e não tem PIN. Só se podem juntar quando houver convites (parte B).
7. Owner, Manager e Staff (vazios) saem da lista e ficam guardados. Todos os administradores podem fazer e tirar outros (sai `can_grant_admin`).

### Fontes
Lido: rippling.com/products/it/platform/permissions · bamboohr.com/product-updates/access-level-history · ajuda da Factorial e da Toast. Só por resumo da pesquisa (as páginas recusam leitura automática): ajuda da Deputy (artigos 4658199944847, 12348480901647, 4788507735183) e da Personio (29339334542109, 115005971085, 35246604125853). As colunas de contagem na Personio: o Manel confirmou-as na ajuda deles. Por confirmar: na Deputy, a função de origem de quem entra.

## Já decidido e construído na parte A (mantém-se)

- **People:** só nome, função, lojas e estado; pesquisa por nome e filtros por função, loja e estado. Clicar abre a página da pessoa.
- **Página da pessoa:** função, lojas e só as exceções; cada exceção mostra o que a função dá e o que a pessoa tem, com Reset. O administrador mostra só **Full access**. Dar ou tirar o estatuto de administrador está no menu ⋯, com confirmação.
- **All stores** inclui sozinho as lojas criadas no futuro; quem tem só algumas não ganha as novas.
- Ninguém dá o que não tem, nem muda os seus próprios acessos, nem os de quem tem mais.
- Uma mudança na função vale logo para todos os que a têm.
- Um restaurante nunca vê outro. A área pessoal do Manel não aparece a mais ninguém.
- "Criar e gerir pessoas" e "dar ou tirar administrador" são acessos à parte.

## Estados das pessoas (lista)

- **Active:** quem já entra no sistema, sem subcategorias.
- **Inactive**, com três subcategorias: **Not invited**, **Invited** e **Deactivated**.

## Emails

Saem da caixa partilhada **os@eatgioco.com**, com o remetente **"GIOCO"** (substitui backhouse@ e o Resend). **É o Manel que cria a caixa**; nós pedimos depois a permissão da app já existente, limitada só a essa caixa (passos exatos, com os nomes dos botões, na parte B). O aviso de falha lê as devoluções que chegarem à caixa. Quando houver empresa para vender o produto, muda para um serviço próprio.

## Recuperar palavra-passe e PIN (várias formas)

- **Palavra-passe:** "Forgot password" na entrada, com link por email; ou o administrador obriga a escolher uma nova.
- **PIN, quem tem email:** "Forgot PIN" na entrada, com link para escolher um novo.
- **PIN, quem só tem telefone:** link de recuperação por WhatsApp; ou o administrador gera um novo.

## O que fica para cada parte

**A. Funções e acessos** — falta o modelo da Factorial (acima).

**B. Pessoas**
- As contas começam do zero: ninguém é importado da base antiga, e nada dos dados copiados se apaga.
- Um só botão **Add person**: nome, email e/ou telefone, função e lojas. Os acessos vêm da função, com exceções opcionais.
- **Copiar outra pessoa** (mesma função, lojas e exceções).
- **Utilizadores externos** (ex.: contabilista): sem ficha de funcionário, sem picar o ponto nem pedir férias, com acessos dados pela função.
- Interruptor **Send invite**: guardar e convidar mais tarde. A pessoa escolhe a sua palavra-passe; o Manel nunca as define nem vê.
- O convite expira (7 dias, alterável); a lista mostra quando foi enviado e quando expira, com botão para reenviar. Aviso **"Falha no envio do convite"**. Quem só tem telefone recebe um link para enviar por WhatsApp.
- **PIN gerado automaticamente**; a pessoa vê-o uma vez e pode mudá-lo. Quem não tem email entra só com PIN, sem áreas sensíveis.
- Recuperação de palavra-passe e PIN (acima).

### Parte B: decisões do Manel (11/12/2026)

Substituem o que acima disser o contrário. Dos desenhos combinados só contam a organização, a ordem, os textos e o comportamento; o design decide-o o Manel à parte. Interface em inglês. Se faltar alguma coisa, perguntar antes.

**Passo 1, lista (base: Factorial; vistas e colunas: Personio; menu por linha: Deputy)**
- Cabeçalho "Organization" com os separadores People e Roles (Roles sai da barra lateral). Teams e Org chart só quando existirem. Sem cartão de resumo.
- À esquerda: filtro e vista guardada (o administrador define a vista por defeito). À direita: pesquisa, colunas, ⋮, Export data (só com a permissão) e Add person. A seta com Import people só aparece na parte D.
- Colunas: caixa de seleção, Employee (iniciais e nome), Role, Stores, Hired (data relativa), Access status. "Agreement status" na parte D.
- Access status: Active, ou Inactive com Not invited, Invited ou Deactivated; por baixo, as datas do convite (enviado, expira, falhou). Quem saiu só se vê pelo filtro.
- Menu ⋯: Resend invitation, Enter as this person, Change role, Deactivate. Só as que já existem; hoje Enter as e Deactivate não existem (parte C).
- "Convidar várias pessoas de uma vez" fica para o futuro.
- Carregar numa pessoa abre a página que já existia.

**Passo 2, Add person (base: Factorial; comparados Personio, Deputy e 7shifts)**
- Janela sempre do mesmo tamanho, larga, com as secções à esquerda; salta-se para qualquer uma; o que não cabe desliza por dentro.
- Secções: 1. General information (First name*, Last name*, Email, Phone [obrigatório sem email], Copy from another person, Role*, Stores*, Start date). 2. HR details ("Who fills it": a pessoa ao aceitar, eu agora, mais tarde; campos na parte D). 3. Agreement (campos na parte D). 4. Items handed over ("Add item"). 5. Custom fields (só se existir algum). 6. Access (Email invitation, WhatsApp link, Don't invite yet).
- Back e Next à esquerda (Back inativo na primeira); à direita, sempre visível, "Add and invite" ou "Add person", conforme a escolha em Access.
- Enquanto os@eatgioco.com não existir, o convite é por link. A página de aceitar fica preparada para a ficha de RH.

**Campos personalizados (base: Factorial):** página Custom fields (Title, Type, Required, ⋯); janela com Title, Field type (Text, Long text, Date, Number, Single choice), Options (só em Single choice), Required e "Create custom field". Aparecem no Add person e na página da pessoa (isto só no passo 3). Só o Administrador os cria e edita.

**Confirmado pelo Manel (11/12/2026):** a linha da própria pessoa não tem ⋯ (ninguém muda os seus próprios acessos nem se desativa a si próprio); cada pessoa chega à sua página pelo menu do seu nome, em "My page"; quem não tem permissão para um separador não o vê; as exceções de cada pessoa mudam-se no ⋯, em "Exceptions". Também ficou assim: tornar alguém administrador é mudar a função para Administrator; o email com que se entra é mudado por quem tem a permissão, nunca o da própria pessoa; o convite antigo deixa de valer quando muda o email; NIF (9 dígitos), NISS (11) e IBAN são validados.

**Correções e acrescentos (11/12/2026):**
- **Botões numa lista: todos com a mesma largura e alinhados** (regra para todo o OS). Na página da pessoa, "Login and security" e "Password and PIN" usam a mesma linha (`Row` em `person.tsx`), com a coluna dos botões de largura fixa.
- **Add person, Access e botão final:** sem email nem telefone, fica "Don't invite yet" e o botão diz "Add person"; com email passa sozinho a "Email invitation"; só com telefone, a "WhatsApp link"; nos dois o botão diz "Add and invite". A escolha muda-se sempre à mão (e a escolha à mão fica).
- **Página da pessoa:** na coluna "Details", uma linha "Exceptions: N" quando a pessoa tem exceções aos acessos da função. Só se vê; muda-se no ⋯.
- **Tipos de contrato (base: Factorial):** três de origem — Permanent, Fixed term, Uncertain term (sem termo, a termo certo, a termo incerto). O administrador acrescenta outros numa lista "Contract types" no menu de administrador, ao lado de "Custom fields", com o botão "Add contract type". Saíram Internship e Service provider (ninguém os tinha).
- **Add custom field:** por baixo dos campos, "Preview": o campo tal como vai aparecer na ficha da pessoa, que muda enquanto se escreve.
- **Nada de textos de ajuda ou explicação por baixo de campos ou botões** (regra para todo o OS). Saíram a linha dos tipos por baixo do seletor de tipo e a da palavra-passe ("pelo menos N caracteres": o erro continua a dizê-lo quando falha).

**Documentos das pessoas — decisão final:** um único site do SharePoint, **"Backhouse OS"**, com tudo o que é do OS: "People" (documentos das pessoas, que o OS arruma por pessoa), "Invoices" (quando fizermos as faturas) e "Project" (o nosso material de trabalho). Nada de site só para os documentos nem pasta no OneDrive do Manel. O programa do OS, **"Backhouse OS Files"**, só tem acesso a esse site (`Sites.Selected`, como nas cópias de segurança no "GIOCO Copias"). Passos para o Manel em `docs/sharepoint-backhouse-os.md`. **Nada se liga antes do sim do Manel.** Depois de o site existir, copia-se para lá a pasta do OneDrive "Backhouse OS › Project" (sem apagar a original; quem apaga é o Manel). **Criado a 11/12/2026** (a pedido do Manel): o site, as pastas People/Invoices/Project (cópia; a original ficou no OneDrive) e o programa "Backhouse OS Files" só com acesso a este site. Ainda sem segredo do programa, por isso nada está ligado ao OS. Até lá, "Upload" fica inativo. Os desenhos aprovados estão no OneDrive em "Backhouse OS › Project › Approved mockups".

### Regra daqui para a frente (Manel, 11/12/2026)

As imagens que o Manel dá mostram **o que existe, onde fica e por que ordem**. As peças são as de base do shadcn/ui; o design decide-o o Manel mais tarde. **Quando o Manel decide como uma coisa funciona ou está arrumada, usa-se sempre a mesma peça para essa coisa, em todos os ecrãs**, e a decisão fica registada aqui. Tudo o que é do produto é em inglês (ecrãs, código, pastas, ficheiros e nomes), com tradução portuguesa nos textos do ecrã.

Peças já decididas (usar sempre estas):
- Lista com um botão por linha: `Row` (largura fixa da coluna dos botões).
- Campo que se edita no sítio: lápis → campo com "Cancel" e "Save" (`EditField`).
- Escolha entre poucas opções: botões lado a lado ou empilhados com ícone (`Choice`).
- Lojas: caixa com etiquetas (`StoresInput`).
- Menu de ações de uma linha ou pessoa: ⋯ (`PersonMenu`).
- Separadores: sublinhados (`Tabs variant="line"`).
- Lista de configuração do administrador: título, botão "Add …" à direita, tabela (Custom fields, Contract types).

**C. Controlo**
- Desativar na hora (sai de todos os aparelhos), obrigar a escolher palavra-passe nova, gerar PIN novo, mudar função, lojas, acessos e email.
- **Entrar na conta da pessoa** sem saber a palavra-passe, com barra visível só para o administrador. A pessoa não é avisada; fica registado "Manel, em nome de X". Nesse modo não se muda a palavra-passe, o PIN nem o email dela. Convém as regras internas dizerem que isto existe.

**D. Ficha de RH**
- Completa, mas não obrigatória: preenche-se na criação, ao aceitar o convite ou mais tarde.
- **Campos personalizados:** acrescentar campos e alterar os de origem.
- **Importar fichas:** modelo Excel para descarregar, preencher e carregar; erros linha a linha antes de gravar.

**E. Dono do produto**
- Dois papéis separados: administrador da GIOCO e **dono do produto**, acima dos restaurantes. Usa **o mesmo email e a mesma conta**; o Manel escolhe se está como "GIOCO" ou como "dono do produto".
- Vê a lista de restaurantes, não os dados. Só entra se o restaurante ligar o **acesso do suporte** (desligado de origem). Tudo fica registado.

**F.** Estado do sistema, configuração da empresa e registo de alterações.

## Ronda 3 (12/12/2026)

- Tipos de contrato: sem página nem entrada no menu; "+ Add contract type" no fim da lista "Contract type" (Add person e página da pessoa), só para administradores. Ficam os três de origem.
- Convite: reenvia-se só na linha "Invitation" de "Login and security" (saiu a faixa do topo, o ⋯ e a barra de ações em lote). Ronda 6: no código o convite ainda está no ⋯ e no menu em lote, que é o único sítio para convidar várias pessoas de uma vez — à espera do Manel.
- Permissões de uma pessoa: separador "Permissions" na página dela, com a mesma lista dos Roles (`components/permission-list.tsx`), marcada com as da função; o que muda fica com "Different from role". Saiu "Exceptions" do ⋯. Referência: Toast e 7shifts.
- Peças únicas: separadores sublinhados (`components/page-tabs.tsx`), cabeçalho com percurso (`components/page-header.tsx`), botões (`components/button.tsx`). Os Roles e o histórico passaram a usar o percurso "Organization › Roles › …". Testes em `web/src/app/pieces.test.ts`.
- À espera do Manel (base por decidir): títulos dos cartões de entrada (Sign in, Password, Invitation); tamanhos das janelas; ícone do menu de ações (⋯ e ⋮); texto de gravar ("Save" e "Save changes"); caixas das listas; confirmação com janela do browser nos Contactos. (Resolvido na ronda 4: tudo pelo que vem no shadcn/ui; os Contactos usam a confirmação do OS desde a ronda 6.)

## Ronda 4 (12/12/2026)
- Diferenças só de aspeto: usa-se o que vem no shadcn/ui, igual em todo o OS, sem perguntar.
- Opções repetidas saem sem perguntar; só se pergunta quando tirar elimina uma função real.
- Peças únicas novas, cada uma com teste: cartão de entrada, janela (pequena e grande), confirmação do OS, botão do menu de ações (⋯), lista e tabela com caixa na largura toda, botão "Save".
- Páginas de detalhe: "[secção] › [nome ⌄]"; nas funções "Organization › Supervisor ⌄".
- Tirado por ser repetido: "Visibilidade" no menu da função; setas anterior/seguinte da pessoa (o nome ⌄ já salta); menu ⋯ da página da pessoa ("Mudar a função" = lápis da Função; "Enviar convite" = linha "Invitation").

## Ronda 5 (12/12/2026) — inventário, limpeza e revisão independente
- Regras novas no CLAUDE.md: inventário (`docs/inventory.md`), código limpo, lógica de pastas, revisão independente antes de fechar uma área.
- Pastas: peças únicas em `components/`; o que só a administração usa em `areas/organization/`.
- Peças únicas novas: botão de filtro (`components/filter-button.tsx`) e escolha de colunas (`components/columns-menu.tsx`), iguais na lista e na edição em tabela.
- Segurança (migração 20261219090000_admin_review): sem «editar dados pessoais» não se grava salário/contrato ao adicionar; uma conta de PIN não vale com palavra-passe.
- Por fechar (à espera do Manel): ver a resposta da ronda 5.

## Ronda 6 (12/12/2026) — princípio do OS, mapa, código limpo, auditor
- Princípio para todo o software: Fase 1 "raw" (todas as funções, shadcn simples, código limpo, sem pontas soltas); Fase 2 design. Nenhuma função se perde: tudo no `docs/inventory.md`, com o estado.
- Mapa em `/app/map`, só para o Manel (`gioco.platform_owners`), gerado do inventário em cada publicação; atualiza-se sozinho a cada minuto; instalável como app.
- Código limpo com 5 critérios medidos por `npm run check` (estrutura, knip, tipos e eslint, peças únicas, testes por área).
- Revisão independente com rasto em `docs/reviews/`; auditor automático depois de cada publicação, com as correções em `docs/audits/open.md` (a vermelho no mapa). Achados de segurança só em relatório privado, fora do git.
- Contactos: peças comuns (pesquisa única, ⋯), partes na pasta da área, leituras em `lib/`.
- Parte C (Enter as this person, Force new password, Sign out everywhere, Deactivate): não construída; proposta abaixo, à espera do Manel.

### Parte C — o que fazem os softwares de referência e o que proponho (por confirmar)
| Ação | Factorial | Personio | Deputy | 7shifts | Toast | Proposta |
|---|---|---|---|---|---|---|
| Entrar como a pessoa | "Log in as employee", pede motivo, fica registado como o admin, algumas ações bloqueadas | não encontrado | não encontrado | não encontrado | não encontrado | Só o Factorial tem. Proposta: "Ver como" só de leitura (vê o OS como a pessoa, não grava nada), com motivo obrigatório e registo. Ou não fazer por agora. |
| Forçar nova palavra-passe | sem reposição por pessoa (só política da empresa) | envia email de reposição ou define a palavra-passe; fecha todas as sessões | "Send password reset email" | "Send password reset", link válido 24 h | o gerente não muda a palavra-passe de uma conta ativa | Enviar um link de reposição (como Deputy, 7shifts e Personio); ao usá-lo, todas as sessões da pessoa fecham. Nunca escolhemos a palavra-passe por ela. Depende da caixa os@eatgioco.com. |
| Terminar todas as sessões | sem botão | só através da reposição | só ao arquivar | sem botão | sem botão | Nenhum tem botão próprio. Proposta: não haver botão; acontece sozinho ao desativar e ao repor a palavra-passe. |
| Desativar | data de fim de acesso; reativar pelo filtro "Terminated"; apagar só por pedido ao suporte | estado "Inactive" (manual ou no dia a seguir ao fim do contrato); perfil e relatórios ficam; apagar à parte, escrevendo DELETE | arquivar bloqueia todos os dispositivos, guarda as horas; reativar pede o email de novo; apagar só o administrador do sistema | desativar guarda contactos, picagens e turnos; reativar pede novo convite; apagar só pelo suporte | arquivar no salário; acesso ao POS sai em 2 h; fica acesso limitado aos recibos; não se apaga | Desativar corta logo a entrada (email e PIN) e fecha as sessões; os dados ficam todos (histórico, documentos, notas, itens entregues) e a pessoa aparece no filtro "Former"; reativar exige novo convite; apagar é uma decisão à parte, mais tarde, por causa dos prazos legais de guarda. |
