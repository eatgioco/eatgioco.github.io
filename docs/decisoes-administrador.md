# Página de administrador: decisões do Manel (11/12/2026)

**Ler sempre este ficheiro antes de continuar o trabalho da página de administrador**, e atualizá-lo a cada decisão nova. Se contradisser a memória da conversa, vale este ficheiro; uma mensagem mais recente do Manel vale mais do que ele.

## Onde estamos

- **Parte A (funções e acessos): construída e no ar** (`/app/people`, `/app/person?id=`, `/app/roles`, `/app/role?id=`). As páginas Accounts e Access saíram; os ficheiros estão em `_apagar/web-acessos/`.
- **Permissões: construídas e APROVADAS pelo Manel** (11/12/2026). O botão "Juntar pessoas" de cada função só aparece quando há alguém para juntar.
- **Parte B: proposta feita ao Manel, ESPERA O SIM DELE** (ver "Proposta da parte B"). Ainda não construir.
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

### Proposta da parte B (11/12/2026, à espera do sim)
1. **People:** botão Add person; estado com "Invited · expires…" ou "Invite failed"; escolher várias pessoas e Send invites (Factorial); ⋮ com Resend invite. Colunas iguais.
2. **Add person:** Employee ou External user; Copy access from (Oracle); nome, email e/ou telefone, função, lojas, exceções; interruptor Send invite (Factorial, Connecteam).
3. **Página da pessoa:** contactos (com a permissão respetiva) e o convite: enviado, expira, Resend, Copy link, Send by WhatsApp, Cancel invite (Deputy, 7shifts).
4. **Aceitar o convite:** email → escolhe a palavra-passe e vê o PIN uma vez; só telefone → vê o PIN uma vez. O PIN nasce nesse momento, não fica escrito em lado nenhum.
5. **Forgot PIN** na entrada (Deputy): por email; sem email, o responsável abre a pessoa e envia um link por WhatsApp ou gera um PIN.
6. Quem só tem a permissão de adicionar só dá funções até à sua e as suas lojas. Validade do convite: 7 dias (Deputy), alterável num menu de People. WhatsApp: abre a conversa já escrita, quem envia é a pessoa. Importar, exportar e edição em massa ficam para a parte D.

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
