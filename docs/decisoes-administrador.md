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
8. A área Fornecedores fica como está. A página Contactos está parada: não mexer.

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

**Como ficou (a confirmar pelo Manel):** quem não é administrador só adiciona pessoas com acessos iguais ou menores do que os seus, nas suas lojas; Administrator não se dá no Add person; exceções copiadas só por administradores; convite de 7 dias, mudado no ⋮ (1 a 60); o PIN nasce ao aceitar e vê-se uma vez; um email que já tem conta só aceita entrando com a sua palavra-passe; o tipo de um campo não muda depois de criado.

**Ainda por fazer na parte B:** página da pessoa (passo 3), utilizadores externos, recuperar palavra-passe e PIN.

### Parte B: correções e passo 3 (decisões do Manel, 11/12/2026)

Os **15 desenhos aprovados** (OneDrive, "Backhouse OS - desenhos aprovados 11-12", só leitura) são a especificação: organização, títulos, números, subtítulos, campos, controlos, ordem, botões e tamanho das janelas. Cores e letras continuam as de base do shadcn/ui. Se algo nos desenhos não for possível ou não fizer sentido, perguntar antes de mudar. Substitui o que acima disser o contrário.

**Add person (desenhos 03a a 03e):** título "Add person" no topo da coluna das secções; secções numeradas, cada uma com título e subtítulo ("Required to create the person"; as outras "Optional"; Access: "How the person gets into the OS"); "Copy from another person" sempre em General information (preenche função, lojas e acessos, que se podem mudar); "Phone (if no email)" sem asterisco; Stores numa caixa com etiquetas, como Role; janela mais larga e arejada, sempre do mesmo tamanho. **Os campos de HR details e Agreement fazem-se já** (não na parte D): HR details = ID number, NIF, NISS, IBAN, Address, Emergency contact (aparecem com "Me, now"); Agreement = Contract type, Weekly hours, Gross pay, Meal allowance. Com "The person, when accepting", a pessoa preenche a ficha de RH na página do convite.

**Lista (02a, 02b):** pesquisa é um ícone que abre a caixa; People e Roles são separadores sublinhados; sai "Validade do convite" do ⋮ (o convite dura **7 dias fixos**); o ⋮ não aparece enquanto não tiver nada. As datas do convite ficam por baixo do estado; quem saiu (Deactivated) não aparece na lista normal.

**Regras confirmadas:** quem não é administrador só dá acessos iguais ou menores do que os seus, e só nas suas lojas; a função Administrator não se dá no Add person, só depois na página da pessoa; o tipo de um campo personalizado não muda depois de criado.

**Edição em massa (base: Factorial "Bulk Edit"; menu: Personio e Deputy; desenhos 02a, 02b, 04):** ao escolher pessoas, barra por cima da tabela com "N selected", "Edit in table", menu "Actions" e "Clear". Actions: Send invitation, Resend invitation, Change role, Add to store, Export selected e, separado no fim, Deactivate (inativo até à parte C). "Edit in table" abre uma grelha tipo Excel: Filter, Sort e Columns; colar de outra folha de cálculo; arrastar um valor para as células de baixo; células mudadas em destaque até gravar; "Cancel" e "Save changes"; a coluna Employee é só de leitura. Columns agrupadas pelas secções do Add person (General, HR details, Agreement, Custom fields), só com campos que existem. **Sem "Find and replace".**

**Página de cada pessoa (base: Factorial; comparados Personio, Deputy, 7shifts e BambooHR; desenhos 06a a 06e e 07):**
- Topo: "Organization › Nome ▾" (salta para outra pessoa) e, à direita, setas anterior/seguinte com "3/12".
- Cabeçalho: iniciais, nome, "função · lojas"; à direita "Enter as this person" (Personio) e ⋯ com as mesmas ações do ⋯ da lista.
- Se não aceitou o convite: aviso com a data do último envio, a data em que expira e "Resend invitation".
- Separadores, por esta ordem: Overview, HR details, Agreement, Documents, Items handed over, Login and security (7shifts), Notes (Deputy). "Custom fields" só com pelo menos um campo. Todos aparecem, mesmo vazios.
- Overview vazio por agora (monta-se mais tarde com o Manel; sem cartões).
- Coluna "Details" à direita: email (com copiar), telefone, função, lojas, data de entrada.
- Editar (Factorial): lápis em cada campo → editável com "Cancel" e "Save"; o lápis só aparece a quem pode mudar esse campo.
- Documents: "Upload" e lista com data. Os ficheiros ficam no **SharePoint** e abrem dentro do OS pelo Worker. **Antes de criar ou ligar qualquer coisa, propor ao Manel a pasta e a permissão mínima do programa e esperar pelo sim** (ainda sem resposta: Upload inativo).
- Items handed over: "Add item"; cada item com a data de entrega e "Mark as returned"; devolvido mostra "Returned" e a data.
- Login and security: Change email, Resend invitation, Force new password, Generate new PIN, Sign out everywhere, Deactivate. Enter as this person, Force new password, Sign out everywhere e Deactivate aparecem já, inativos, até à parte C.
- Notes: "Add note" e lista com autor e data.
- **Na própria página:** tudo sobre si, exceto Notes e os controlos da conta; muda os seus dados de HR details (Factorial); o resto só quem gere; em vez de Login and security, só muda a sua palavra-passe e o seu PIN.

**Permissões novas (base: Factorial e Personio), na página de funções:** ver e carregar documentos; ver e escrever notas; registar itens entregues; editar em tabela (já existia como "Edit employees in bulk"). Administrator: tudo. Employee: só os seus documentos e os seus itens, e não vê notas. Supervisor e Store Manager: começam desligados.

**Como ficou (a confirmar pelo Manel):**
- O ⋯ não aparece na linha da própria pessoa: ninguém muda os seus próprios acessos (nem se desativa a si próprio).
- As exceções de cada pessoa passaram para o ⋯ (lista e página), como "Exceptions"; tornar alguém administrador é mudar a função para Administrator (lápis da função na página, ou Change role).
- Tipos de contrato: Permanent, Fixed term, Uncertain term, Internship, Service provider (sem termo, termo certo, termo incerto, estágio, prestação de serviços).
- Os separadores que a pessoa não tem permissão para ver não aparecem (ex.: Notes para quem não tem a permissão; HR details para quem não vê dados pessoais).
- O email com que se entra é mudado por quem tem a permissão, nunca o da própria pessoa (um erro deixava-a sem entrar).
- Cada pessoa chega à sua página pelo menu do seu nome ("My page").
- O convite antigo deixa de valer quando muda o email (ou o telefone, se não tiver email).
- NIF (9 dígitos), NISS (11) e IBAN (com dígito de controlo) são validados.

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
