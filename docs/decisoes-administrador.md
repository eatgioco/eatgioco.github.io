# Página de administrador: decisões do Manel (11/12/2026)

**Ler sempre este ficheiro antes de continuar o trabalho da página de administrador**, e atualizá-lo a cada decisão nova. Se contradisser a memória da conversa, vale este ficheiro; uma mensagem mais recente do Manel vale mais do que ele.

## Onde estamos

- **Parte A (funções e acessos): construída e no ar** (`/app/people`, `/app/person?id=`, `/app/roles`, `/app/role?id=`). As páginas Accounts e Access saíram; os ficheiros estão em `_apagar/web-acessos/`.
- **A parte A vai mudar** para o modelo de permissões da Factorial (abaixo). A proposta foi feita ao Manel e **ESPERA O SIM DELE: ainda não construir**.
- Depois do sim: construir as permissões, mostrar o ecrã e esperar pelo sim. **Só depois** descrever os ecrãs da parte B.
- Cópias de segurança: o agendamento voltou a correr sozinho a 11/12; a cópia diária à mão parou.

## Regras de trabalho

1. **Não inventamos a roda.** Para cada ecrã escolhe-se o software de referência dessa área (anos de uso, muitos utilizadores) e copia-se o funcionamento praticamente igual: mesma organização, mesmos passos, mesmas opções. Ajustes só para melhorar a experiência ou juntar uma função de outro software. É sobre o funcionamento; o design decide-o o Manel à parte.
2. **Antes de construir cada ecrã:** descrever em português simples o que se copia, de que software, e o que se adapta; esperar pelo sim. Depois mostrar o ecrã e esperar pelo sim. Uma parte (A a F) de cada vez.
3. Consultar a ajuda oficial do software e dizer o que não se conseguiu confirmar.
4. **Sem textos explicativos no ecrã.** As regras aplicam-se sem estarem escritas; o que não é permitido não aparece como escolha. Nada de tabelas largas com uma coluna por área.
5. Sempre que houver várias formas razoáveis de fazer uma coisa, o sistema deixa escolher.
6. Só o aspeto de base do shadcn/ui. Ecrã em inglês, com tradução portuguesa. Relatórios ao Manel em português simples.
7. O produto vai ser vendido a outros restaurantes: nada fica preso à GIOCO.
8. A área Fornecedores fica como está. A página Contactos está parada: não mexer.

## Modelo de permissões: copiar a Factorial (Settings > Permissions)

### Pedido pelo Manel
- **Lista de grupos de permissões** (as nossas funções): dois de origem, **Administrators** (poder total) e **Default employees**, e os criados com **Create group**. Menu ⋮ em cada grupo, com **Duplicate**.
- **Página do grupo, com separadores:**
  - **Employees:** quem está no grupo.
  - **Permissions:** agrupadas por tema; cada permissão é uma ação concreta que se liga ou desliga; botão **Save changes**.
  - **Visibility:** que pessoas e que informação os membros do grupo veem.
  - **External users:** utilizadores externos atribuídos ao grupo.
- **Para já só o tema Employees:** Add new employees · Import employees (exige Add) · Export employees · See personal info · Edit personal info (exige See) · Edit profile email · Edit employees in bulk · See former employees · Terminate employees · Can add or remove admins (sensível). Uma permissão que depende de outra liga a outra automaticamente. Os temas das outras áreas entram quando cada área for construída, copiados do software de referência dessa área.
- **Âmbito**, onde a Factorial o tem: a própria pessoa, as suas lojas, a empresa toda. O que depende de equipas e chefias fica para quando existirem.
- **Mantém-se:** exceções por pessoa (como na Toast) e lojas por pessoa. Quem entra só com PIN não chega às áreas sensíveis.
- **A lista People e a página da pessoa ficam como estão.**

### Proposto por nós, à espera do sim
1. No menu, "Roles" passa a "Permissions". Create group pede só o nome. O ⋮ do grupo tem Duplicate, Visibility e, nos criados pelo utilizador, Delete (só com o grupo vazio; sai da lista mas fica guardado).
2. Cada pessoa está num só grupo; em Employees, "+" junta uma ou várias e o ⋮ tem "Move to another group".
3. Âmbito (For themselves / For their stores / For the whole company) em: ver e editar dados pessoais, email, edição em massa, antigos empregados, dar saída. Sem âmbito: adicionar, importar, exportar, administradores.
4. Visibility: The whole company · Dynamic group (todos os de certos grupos) · Their own stores · Manual selection. Diz que pessoas se veem; as permissões dizem que dados (a ajuda da Factorial não esclarece a parte da informação).
5. Owner, Manager e Staff (vazios) saem da lista.
6. Edit profile email exige See personal info (na Factorial exige "Share email", que não está na lista).
7. Exceções por pessoa passam a ser sobre estas permissões ("Export employees · Group: Off · This person: On").
8. Todos os administradores podem fazer e tirar outros; sai a escolha pessoa a pessoa (`can_grant_admin`). Nunca fica a empresa sem nenhum.
9. Só PIN: nenhuma destas permissões, exceto ver os próprios dados.
10. Até cada área ser construída, só os administradores lá chegam. Permissões cujo ecrã ainda não existe ficam guardadas e notam-se depois.
11. Default employees começa só com "ver os próprios dados".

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
