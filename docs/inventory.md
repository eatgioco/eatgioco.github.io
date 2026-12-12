# Inventário de funcionalidades — OS novo (backhouse-os.pages.dev/app)

Atualizado em cada trabalho. Nada sai do OS sem uma linha na secção «Removidas».

Atualizado: 12/12/2026 (correções das revisões independentes e do auditor)

Estrutura (o mapa em `/app/map` é gerado daqui em cada publicação, nunca à mão): `## Área: …` → `### página` → linhas.
Numa página, as linhas do tipo «separador» viram ramos e as linhas cuja coluna «Onde está» nomeia esse separador ficam dentro dele.
Estado de cada linha (obrigatório; a publicação falha sem ele): `feito` · `à espera: motivo` · `ponta solta: motivo` · `sai na troca`.

Como ler: os nomes dos botões estão em inglês, tal como aparecem no ecrã; entre parênteses retos vai o nome em português da primeira vez que aparecem. «(inativo — ainda não funciona)» quer dizer que se vê mas não se pode carregar.

## Área: Frame [Moldura]

### Menu lateral e moldura (em todas as páginas com sessão)

Endereço: todas as páginas depois de entrar (`/app/...`) · Quem vê: quem tem sessão iniciada · Ficheiro: `web/src/app/layout.tsx` (+ `web/src/components/language.tsx`, `web/src/app/app.tsx`)

| Função | Tipo | Onde está | O que faz | Estado |
|---|---|---|---|---|
| Logótipo ou nome da empresa | cabeçalho | topo do menu lateral | Mostra o logótipo da empresa; se não houver, o nome | feito |
| General [Geral] | grupo do menu | menu lateral | Título do grupo | feito |
| Contacts [Contactos] | entrada do menu | grupo General | Abre a página Contacts. Aparece no menu a todos; os dados, por agora, só a administradores (ver «Quem vê os contactos») | feito |
| Administrator [Administrador] | grupo do menu | menu lateral | Título do grupo; só aparece se houver pelo menos uma entrada visível | feito |
| Organization [Organização] | entrada do menu | grupo Administrator | Abre a lista de pessoas. Só para quem pode ver outras pessoas. Fica marcada também nas páginas Person, Roles, Role e History | feito |
| Custom fields [Campos personalizados] | entrada do menu | grupo Administrator | Abre os campos personalizados. Só administradores | feito |
| Botão do menu (ícone) | botão | barra do topo de cada página | Abre ou fecha o menu lateral | feito |
| Nome e função da pessoa | menu | fundo do menu lateral | Abre o menu da pessoa com as três opções seguintes | feito |
| My page [A minha página] | item de menu | menu da pessoa | Abre a página da própria pessoa | feito |
| My language [O meu idioma] | submenu | menu da pessoa | Escolhe o idioma da pessoa: «Same as the company» [O da empresa] ou um idioma; grava e volta a desenhar o OS | feito |
| Company language [Idioma da empresa] | submenu | menu da pessoa | Muda o idioma da empresa. Só aparece a quem pode mudar as definições da empresa | feito |
| Sign out [Sair] | item de menu | menu da pessoa | Termina a sessão | feito |
| Aviso «sem acesso» + Sign out | ecrã + botão | em vez do OS | Se a conta não tem acesso a nenhuma empresa: mostra «This account has no access…» e um botão Sign out | feito |
| Erro ao carregar + Try again [Tentar de novo] | aviso + botão | em vez do OS | Se não foi possível carregar os acessos; volta a tentar | feito |
| Endereços antigos | reencaminhamento | — | `entrar`, `contactos`, `acessos`, `contas`, `accounts`, `access` levam à página nova certa; um endereço que não existe leva a Contacts | feito |
| Proteção das páginas de administrador | reencaminhamento | — | Quem não é administrador e abre Roles, Role, History ou Custom fields vai parar a Contacts; quem não vê pessoas e abre People ou Person também | feito |

## Área: Entry pages [Páginas de entrada]

### Sign in

Endereço: `/app/sign-in` · Quem vê: quem ainda não entrou (quem já entrou é levado para dentro) · Ficheiro: `web/src/pages/sign-in.tsx`

| Função | Tipo | Onde está | O que faz | Estado |
|---|---|---|---|---|
| Email | separador | cartão | Mostra a entrada com email e palavra-passe (aberto por omissão) | feito |
| PIN | separador | cartão | Mostra a entrada com nome e PIN | feito |
| Email / Password [Palavra-passe] | campos | separador Email | Email e palavra-passe | feito |
| Sign in [Entrar] | botão | separador Email | Entra; mostra o erro (email ou palavra-passe errados, demasiadas tentativas…) | feito |
| I forgot my password [Esqueci-me da palavra-passe] | botão (link) | separador Email | Envia o email para escolher palavra-passe nova; pede primeiro o email se estiver vazio | feito |
| Name [Nome] / PIN (6 digits) [PIN (6 números)] | campos | separador PIN | Nome e PIN (só aceita números) | feito |
| Sign in | botão | separador PIN | Entra com PIN; mostra o erro (nome ou PIN errados, bloqueado 15 min, esta pessoa entra com email…) | feito |
| Language [Idioma] | lista | por baixo do cartão | Escolhe o idioma da página; fica como idioma da pessoa depois de entrar | feito |

### Password (escolher palavra-passe)

Endereço: `/app/palavra-passe` · Quem vê: quem chega pelo link do email de convite ou de «I forgot my password»; quem entrou com PIN é mandado para o início · Ficheiros: `web/src/pages/password.tsx`, `web/src/components/password-form.tsx`

| Função | Tipo | Onde está | O que faz | Estado |
|---|---|---|---|---|
| Continue [Continuar] | botão | cartão | Só aparece com um link novo (que ainda não foi gasto): confirma o link e passa ao formulário | feito |
| Aviso de link inválido + Go to sign in [Ir para a entrada] | aviso + botão | cartão | Quando o link já foi usado ou passou do prazo; leva à entrada | feito |
| New password [Palavra-passe nova] / Repeat the password [Repete a palavra-passe] | campos | cartão | Mínimo 10 caracteres; as duas iguais | feito |
| Save [Guardar] | botão | cartão | Grava a palavra-passe e entra no OS; avisa se é fraca ou igual à antiga | feito |

### Invitation (aceitar convite)

Endereço: `/app/invite#código` · Quem vê: quem abre o link de um convite (não precisa de sessão) · Ficheiro: `web/src/pages/invite.tsx`

| Função | Tipo | Onde está | O que faz | Estado |
|---|---|---|---|---|
| Aviso «This invitation is no longer valid» [Este convite já não é válido] | aviso | cartão | Quando o convite já não serve | feito |
| Try again | botão | cartão | Quando falhou a ligação; volta a abrir o convite | feito |
| Passo «HR details» [Ficha de RH] | formulário | cartão | Só se quem convidou escolheu «a pessoa preenche»: nº de identificação, NIF, NISS, IBAN, morada, contacto de emergência | feito |
| Next [Seguinte] | botão | passo HR details, à esquerda | Passa ao passo de aceitar | feito |
| Back [Anterior] | botão | passo de aceitar, à esquerda | Volta à ficha de RH. Só se houver ficha de RH; o botão final (Save / Accept invitation) fica isolado à direita | feito |
| Password + Accept invitation [Aceitar convite] | campo + botão | passo de aceitar | Só se o email já tem conta: entra com a palavra-passe dessa conta e aceita | feito |
| New password / Repeat the password + Save | campos + botão | passo de aceitar | Só se tem email e ainda não tem conta: escolhe a palavra-passe e aceita | feito |
| Accept invitation | botão | passo de aceitar | Só se não tem email (só PIN): aceita | feito |
| Your PIN [O teu PIN] | ecrã | cartão | Mostra o PIN uma única vez («Keep it now: it is not shown again» [Guarda-o agora: não volta a aparecer]) | feito |
| Continue | botão | ecrã do PIN | Entra no OS (ou vai para a entrada, se não ficou com sessão) | feito |

## Área: Contacts [Contactos]

### Contacts

Endereço: `/app/contacts` · Quem vê: todos os que entraram · Ficheiros: `web/src/pages/contacts.tsx` (+ `web/src/areas/contacts/contact-card.tsx`, `contact-dialog.tsx`, `web/src/lib/contacts.ts`)

| Função | Tipo | Onde está | O que faz | Estado |
|---|---|---|---|---|
| Search [Pesquisar] (lupa) + «Search by name, category or job» [Pesquisar por nome, categoria ou função] | botão + campo | barra de cima, à direita (a mesma peça da lista de pessoas, `components/search.tsx`) | Abre o campo e filtra os quatro separadores ao mesmo tempo; os números nos separadores acompanham | feito |
| New service [Novo serviço] / New emergency [Nova emergência] | botão | barra de cima, à direita (no mesmo sítio do «Add person»); muda com o separador aberto (Services / Emergencies) | Abre a janela para criar um serviço / uma emergência. Só para quem pode editar contactos | à espera: decisão de quem edita contactos |
| Suppliers [Fornecedores] (n) | separador | topo | Cartões dos fornecedores, favoritos primeiro. Só leitura | feito |
| Team [Equipa] (n) | separador | topo | Cartões das pessoas ativas da equipa. Só leitura | ponta solta: lê a lista antiga de pessoas (tabela `people`, vinda do Firebase), não as pessoas da Organization |
| Services [Serviços] (n) | separador | topo | Cartões dos serviços. Os privados só aparecem a quem edita contactos; os arquivados no sistema antigo (`arquivado`) nunca aparecem | feito |
| Emergencies [Emergências] (n) | separador | topo | Cartões das emergências, pela ordem | feito |
| Quem vê os contactos | regra | — | Hoje só administradores veem a página com dados (a base de dados só deixa ler a quem tem Fornecedores) | à espera: hoje só administradores veem os contactos — abrir aos outros espera pela decisão de quem vê/edita |
| Campos dos fornecedores | regra | cartão de fornecedor | Hoje o cartão mostra nome, categoria, contacto, telefone, email de encomendas e WhatsApp | à espera: prazo, mínimo, condições de pagamento e plataforma de encomenda dos fornecedores — o Manel decide se voltam aqui ou na área Fornecedores |
| Linha «Orders» [Encomendas] | texto | cartão de fornecedor | Mostra o email de encomendas | feito |
| Favourite [Favorito] / Private [Privado] | etiqueta | cartão | Marca um fornecedor favorito / um serviço privado | feito |
| Call [Ligar] | botão | cartão | Abre a chamada para o telefone. Só se houver telefone | feito |
| Email | botão | cartão | Abre o email (nos fornecedores, o email de encomendas). Só se houver email | feito |
| WhatsApp | botão | cartão | Abre o WhatsApp numa janela nova. Só se o número de WhatsApp for válido (senão o botão não aparece) | feito |
| «No contacts to show.» [Sem contactos para mostrar.] | aviso | cada separador vazio | Quando não há contactos (ou a pesquisa não encontra nenhum) | feito |
| Erro ao carregar + Try again [Tentar de novo] | aviso + botão | em vez dos separadores | Quando não foi possível ler os contactos; volta a tentar | feito |
| ⋯ | menu | fim do cartão de serviço ou emergência | Menu do contacto (Edit, Archive). Só para quem pode editar contactos | à espera: decisão de quem edita contactos |
| Edit [Editar] | item de menu | ⋯ do cartão | Abre a janela «Edit contact» [Editar contacto] | feito |
| Archive [Arquivar] | item de menu + janela | ⋯ do cartão | Pergunta numa janela do OS («Archive this contact?…»), espera pela resposta da base de dados e só então tira o contacto da lista; se não for possível mostra o erro na mesma janela | feito |
| Cancel [Cancelar] / Archive | botões | janela de confirmação do Archive | Desiste / arquiva | feito |
| Janela New service / New emergency / Edit contact | janela | — | Campos (todos com tamanho máximo): Name * [Nome *], Category [Categoria]; nos serviços Contact [Contacto] e Phone [Telefone]; nas emergências Phone * e Order [Ordem] (só números inteiros; num contacto novo já vem o número a seguir ao último); em todos WhatsApp, Email e Notes [Notas]; nos serviços a caixa Private [Privado] (caixa de seleção do shadcn) | feito |
| Cancel / Save | botões | rodapé da janela de contacto | Desiste / grava; avisa se faltam campos obrigatórios, se a ordem não é um número inteiro ou se não tem permissão | feito |

## Área: Administrator [Administrador]

### Organization › People (lista de pessoas)

Endereço: `/app/people` · Quem vê: quem pode ver outras pessoas · Ficheiro: `web/src/pages/people.tsx` (+ `web/src/areas/organization/organization.tsx`, `people-views.tsx`, `person-actions.tsx`, `move-dialog.tsx`, `access-change.tsx`, `invite-link.tsx`)

| Função | Tipo | Onde está | O que faz | Estado |
|---|---|---|---|---|
| People [Pessoas] | separador | por baixo do título Organization | Esta lista | feito |
| Roles [Funções] | separador | por baixo do título | Abre a lista de funções. Só administradores | feito |
| Filter [Filtrar] (ícone, com o nº de filtros ativos) | filtro | barra de cima, à esquerda | Abre os filtros Role [Função], Stores [Lojas] e Access status [Estado do acesso] (Any status [Qualquer estado], Active [Ativa], Inactive [Inativa], Not invited [Por convidar], Invited [Convidada], Deactivated [Desativada]). Por omissão, quem saiu (Deactivated) não aparece | feito |
| Clear [Limpar] | botão | dentro dos filtros | Tira os três filtros. Só aparece com filtros ativos | feito |
| View [Vista] («All people» [Todas as pessoas] ou o nome da vista) | menu | barra de cima | Escolhe uma vista guardada (filtros e colunas); a vista por defeito tem a marca «Default» [Por defeito] | feito |
| Save as new view [Guardar como vista nova] | item de menu + janela | menu View | Abre a janela com o Name [Nome] da vista, Cancel e Save; grava os filtros e colunas atuais | feito |
| Set as default view [Pôr como vista por defeito] | item de menu | menu View | Torna a vista aberta a vista com que todos começam. Só quem pode editar pessoas, e só se a vista aberta ainda não é a por defeito | feito |
| Delete view [Apagar vista] | item de menu | menu View | Pergunta «Delete the view …?» numa janela do OS e, se sim, apaga a vista aberta e volta a «All people». Só nas vistas da própria pessoa (a vista por defeito só quem pode editar pessoas) | feito |
| Search [Pesquisar] (lupa) | botão + campo | barra de cima, à direita | Abre o campo «Search by name» [Pesquisar por nome] e filtra a lista (peça única `components/search.tsx`, a mesma de Contacts e de Add employees) | feito |
| Columns [Colunas] | menu | barra de cima | Liga e desliga as colunas Role, Stores, Hired [Entrada], Access status | feito |
| Export data [Exportar dados] | botão | barra de cima | Descarrega a lista à vista (com as colunas à vista) numa folha de cálculo. Só quem pode exportar | feito |
| Add person [Adicionar pessoa] | botão | barra de cima | Abre a janela Add person (ver secção própria). Só quem pode adicionar pessoas | feito |
| Caixa de escolha de cada linha / Select all [Escolher todas] | caixas | primeira coluna | Escolhe pessoas; mostra a faixa de ações em massa | feito |
| Faixa «n selected» [n escolhidas] | faixa | por cima da tabela | Aparece com pelo menos uma pessoa escolhida | feito |
| Edit in table [Editar em tabela] | botão | faixa das escolhidas | Abre a edição em tabela só com as escolhidas que se podem editar. Só quem tem a permissão «Edit in table»; fica inativo se nenhuma das escolhidas se pode editar | feito |
| ⋯ (Actions [Ações]) | menu | faixa das escolhidas, no fim | Menu de ações em massa (linhas seguintes) — o mesmo botão ⋯ do OS. Cada ação vai só para quem ela serve; fica inativa se não serve a nenhuma | feito |
| Send invitation [Enviar convite] | item de menu | menu Actions | Cria o convite das escolhidas que ainda não foram convidadas e abre a janela com os links. Só quem pode adicionar pessoas | à espera: o Manel decide se o convite fica no ⋯ e no menu em lote (a decisão da Ronda 3 tirava-o) |
| Change role [Mudar a função] | item de menu | menu Actions | Abre a janela de mudar a função, só com as escolhidas que se podem mudar (nunca a própria pessoa, administradores nem externos). Só quem pode editar pessoas | feito |
| Add to store [Juntar a uma loja] | item de menu | menu Actions | Abre a janela de juntar a uma loja, só com as escolhidas que se podem mudar (nunca a própria pessoa, administradores nem externos). Só quem pode editar pessoas | feito |
| Export selected [Exportar as escolhidas] | item de menu | menu Actions | Descarrega só as escolhidas. Só quem pode exportar | feito |
| Deactivate [Desativar] | item de menu | menu Actions | (inativo — ainda não funciona). Só aparece se alguma das escolhidas se pode desativar | à espera: decisão do Manel sobre como funciona (parte C) |
| Clear | botão | faixa das escolhidas | Tira todas as escolhas | feito |
| Linha da pessoa (nome com iniciais) | ação | tabela | Clicar na linha ou no nome abre a página da pessoa | feito |
| Estado + datas do convite | etiqueta | coluna Access status | Mostra o estado; nos convidados, «Sent» [Enviado] e «Expires» [Expira] / «Expired» [Expirou] / «Failed» [Falhou] com a data | feito |
| ⋯ | menu | fim de cada linha | Menu da pessoa. Só aparece se houver alguma opção | feito |
| Send invitation | item de menu | ⋯ da linha | Cria o convite e abre a janela com o link. Só se a pessoa pode ser convidada e ainda não está convidada | à espera: o Manel decide se o convite fica no ⋯ e no menu em lote (a decisão da Ronda 3 tirava-o) |
| Change role | item de menu | ⋯ da linha | Abre a janela de mudar a função. Só quem pode editar pessoas, nunca na própria linha | feito |
| Janela «nome: Change role» | janela | — | Lista Choose a role [Escolhe uma função] (só as funções possíveis; Administrator só se todas estão ativas e entram com email), Cancel, Save | feito |
| Janela Add to store | janela | — | Lista das lojas (Choose [Escolher]), Cancel, Save | feito |
| Janela Confirm the changes [Confirmar as mudanças] | janela | depois de Save nas janelas de função/loja | Se a mudança altera o que alguém pode fazer: mostra por pessoa o que Gains [Ganha] e Loses [Perde]; Cancel ou Confirm. Só grava depois de Confirm | à espera: o Manel decide se é uma segunda peça de confirmação do OS |
| Janela Invitation for … [Convite de …] / Invitations [Convites] | janela | depois de enviar convites ou de adicionar com convite | Mostra o link de cada convite (só se vê agora) | feito |
| Copy link [Copiar link] | botão | janela do convite | Copia o link; passa a dizer «Copied» [Copiado] | feito |
| Send by WhatsApp [Enviar por WhatsApp] | botão | janela do convite | Abre o WhatsApp com a mensagem e o link. Só se a pessoa tem telefone | feito |

### Add person (janela da lista de pessoas)

Endereço: `/app/people` (janela grande) · Quem vê: quem pode adicionar pessoas · Ficheiro: `web/src/areas/organization/add-person.tsx` (+ `components/field-input.tsx`, `components/stores-input.tsx`, `components/contract-dialog.tsx`)

| Função | Tipo | Onde está | O que faz | Estado |
|---|---|---|---|---|
| 1 General information [Informação geral] | separador (passo) | coluna da esquerda | Mostra o passo | feito |
| 2 HR details | separador (passo) | coluna da esquerda | Mostra o passo (opcional) | feito |
| 3 Agreement [Contrato] | separador (passo) | coluna da esquerda | Mostra o passo. Só para quem pode editar dados pessoais | feito |
| 4 Items handed over [O que se entrega] | separador (passo) | coluna da esquerda | Mostra o passo (opcional) | feito |
| Custom fields | separador (passo) | coluna da esquerda | Só se a empresa tem campos personalizados | feito |
| Access [Acesso] | separador (passo) | coluna da esquerda | Mostra o passo | feito |
| First name * [Nome] / Last name * [Apelido] / Email / Phone (if no email) [Telefone (se não tiver email)] | campos | General information | Nome obrigatório; email ou telefone obrigatório | feito |
| Copy from another person [Copiar de outra pessoa] | lista | General information | Copia a função, as lojas e as exceções de outra pessoa (só pessoas que não saíram). Inativa se não houver ninguém para copiar | feito |
| Role * [Função] | lista | General information | Só as funções que quem adiciona pode dar | feito |
| Stores * [Lojas] | lista de escolha | General information | Escolhe lojas ou All stores [Todas as lojas] («All stores» só para quem tem todas as lojas) | feito |
| Exceptions [Exceções] | lista + Reset [Repor] | General information | Só aparece quando se copiou uma pessoa com exceções: muda o valor de cada uma ou repõe o da função | ponta solta: as exceções só se acrescentam copiando de outra pessoa |
| Start date [Data de entrada] | campo | General information | Data | feito |
| Who fills it [Quem preenche] | escolha (botões de opção do shadcn) | HR details | The person, when accepting [A pessoa, ao aceitar] / Me, now [Eu, agora] (só para quem pode editar dados pessoais) / Later [Mais tarde] | feito |
| Campos da ficha de RH | campos | HR details | Só com «Me, now»: ID number, NIF, NISS, IBAN, Address, Emergency contact | feito |
| Contract type [Tipo de contrato] | lista | Agreement | Os três de origem e os da empresa | feito |
| + Add contract type [+ Acrescentar tipo de contrato] | opção da lista + janela | fim da lista Contract type | Abre a janela «Add contract type» (Name, Cancel, Save) e escolhe logo o novo tipo. Só administradores | feito |
| Weekly hours / Gross pay / Meal allowance | campos | Agreement | Horas por semana, salário bruto (€), subsídio de refeição (€ por dia) | feito |
| Add item [Adicionar item] | botão | Items handed over | Acrescenta uma linha (vazia) para escrever o item | feito |
| X (Remove item [Tirar item]) | botão | cada item | Tira a linha | feito |
| Campos personalizados | campos | Custom fields | Um campo por cada campo da empresa (texto, texto longo, data, número, escolha); se a base de dados recusar um valor, a janela volta a este passo | feito |
| Email invitation [Convite por email] | escolha (botões de opção do shadcn) | Access | (inativo — ainda não funciona) | à espera: caixa os@eatgioco.com |
| Invitation link [Link de convite] | escolha | Access | Escolhida por omissão quando a pessoa tem email ou telefone; cria o convite e mostra o link (com «Send by WhatsApp» se houver telefone). Inativa sem email nem telefone | feito |
| Don't invite yet [Não convidar ainda] | escolha | Access | Cria a pessoa sem convite | feito |
| Back / Next | botões | rodapé, à esquerda | Passo anterior / seguinte (inativos no primeiro / último) | feito |
| Add and create link [Adicionar e criar link] / Add person | botão final | rodapé, à direita | Cria a pessoa; se faltar algo, volta ao passo do erro e mostra-o. Com link, abre a janela do link | feito |
| Fechar a janela | ação | × ou Esc | Fecha sem gravar (clicar fora não fecha) | feito |

### Edit in table (edição de várias pessoas)

Endereço: `/app/people` (substitui a lista depois de «Edit in table») · Quem vê: quem tem a permissão «Edit in table» · Ficheiro: `web/src/areas/organization/edit-table.tsx`

| Função | Tipo | Onde está | O que faz | Estado |
|---|---|---|---|---|
| Organization › Edit in table | cabeçalho | topo | Mostra «n people · n changes» [n pessoas · n alterações] | feito |
| Organization | link | cabeçalho | Volta à lista; com alterações por gravar pergunta primeiro numa janela do OS («Leave without saving the changes?» — Cancel / Discard changes [Descartar alterações]) | feito |
| Cancel | botão | cabeçalho, à direita | Volta à lista; com alterações por gravar pergunta primeiro (a mesma janela) | feito |
| Save | botão | cabeçalho, à direita | Grava todas as alterações de uma vez (tudo ou nada); se mudar acessos abre «Confirm the changes». Inativo sem alterações | feito |
| Filter (ícone, com o nº de filtros ativos) | filtro | barra | Role e Stores — o mesmo botão da lista de pessoas | feito |
| Sort [Ordenar] | menu | barra | Ordena por pessoa ou por uma das colunas à vista; Ascending [Crescente] / Descending [Decrescente] | feito |
| Columns (ícone) | menu | barra | Liga e desliga colunas, em grupos General [Geral], HR details, Agreement, Custom fields — o mesmo menu da lista de pessoas | feito |
| Célula | campo | tabela | Edita o valor; células que a pessoa não pode mudar ficam cinzentas; as mudadas ficam marcadas | feito |
| Colar | ação | tabela | Cola várias células vindas de outra folha de cálculo, para a direita e para baixo | feito |
| Copiar | ação | tabela | Copia o valor da célula | feito |
| Quadradinho de preencher | ação | canto da célula ativa | Arrastar para baixo copia o valor para as linhas de baixo | feito |

### Person (página de uma pessoa)

Endereço: `/app/person?id=…` · Quem vê: quem pode ver outras pessoas (cada separador e botão depende do que se pode ver ou mudar dessa pessoa) · Ficheiros: `web/src/pages/person.tsx` e `web/src/areas/organization/person-page.tsx` (+ `person-permissions.tsx`, `permission-list.tsx`, `person-actions.tsx`, `components/field-input.tsx`, `access-change.tsx`)

| Função | Tipo | Onde está | O que faz | Estado |
|---|---|---|---|---|
| Organization | link | cabeçalho «Organization › nome ⌄» | Volta à lista de pessoas | feito |
| nome ⌄ | menu | cabeçalho | Abre a lista das pessoas (sem externos nem desativadas) para saltar para outra | feito |
| Função · lojas | texto | por baixo do nome | Só leitura | feito |
| Enter as this person [Entrar como esta pessoa] | botão | cabeçalho, à direita | (inativo — ainda não funciona). Só para quem pode mudar acessos dessa pessoa | à espera: decisão do Manel sobre como funciona (parte C) |
| Overview [Resumo] | separador | separadores | Abre por omissão; hoje é uma caixa vazia | à espera: o Manel decide o que mostra |
| HR details | separador | separadores | Campos da ficha de RH, cada um com lápis. Só para quem pode ver os dados pessoais | feito |
| Agreement | separador | separadores | Contract type (com «+ Add contract type» para administradores), Weekly hours, Gross pay, Meal allowance. Só para quem pode ver os dados pessoais | feito |
| Custom fields | separador | separadores | Os campos personalizados, com lápis. Só se a empresa os tem | feito |
| Documents [Documentos] | separador | separadores | Lista de documentos (hoje sempre «No documents.» [Sem documentos.]). Só com a permissão de documentos | à espera: chave do programa do SharePoint |
| Upload [Carregar] | botão | separador Documents | (inativo — ainda não funciona). Só com a permissão de carregar documentos | à espera: chave do programa do SharePoint |
| Items handed over | separador | separadores | Itens entregues, com data de entrega e de devolução. Só com a permissão de itens | feito |
| Add item [Adicionar item] | botão + janela | separador Items | Janela com Item, Handed over on [Entregue em], Cancel, Save. A data não pode ser no futuro. Só quem pode registar itens | feito |
| Mark as returned [Marcar como devolvido] | botão | cada item não devolvido | Marca o item como devolvido (a data não pode ser antes da entrega nem no futuro); os devolvidos mostram «Returned» [Devolvido]. Só quem pode registar itens | feito |
| Login and security [Entrada e segurança] | separador | separadores | Lista de linhas com um botão cada (abaixo) | feito |
| Email · Change email [Mudar o email] | botão + janela | Login and security | Janela com o email novo, Cancel, Save (pode pedir «Confirm the changes»). Só administradores; a mudança fica no History | feito |
| Invitation [Convite] · Send invitation / Resend [Reenviar] | botão | Login and security | Linha só para quem ainda não está ativa nem desativada; mostra «Not invited» ou «Invited · Expires …». O botão cria (ou volta a criar) o convite e abre a janela do link. Só quem pode convidar | à espera: o Manel decide se o convite fica no ⋯ e no menu em lote (a decisão da Ronda 3 tirava-o) |
| Password · Force new password [Obrigar a nova palavra-passe] | botão | Login and security | (inativo — ainda não funciona). Só para quem pode mudar acessos, e se a pessoa não entra só com PIN | à espera: decisão do Manel sobre como funciona (parte C) |
| PIN · Generate new PIN [Gerar novo PIN] | botão + janela | Login and security | Pergunta primeiro numa janela do OS (o PIN atual deixa de funcionar); depois gera um PIN novo e mostra-o numa janela «New PIN of …» [Novo PIN de …] uma única vez, com o botão Close [Fechar] no rodapé. Só para quem pode mudar acessos; inativo se não se pode dar PIN a esta pessoa | feito |
| All devices [Todos os aparelhos] · Sign out everywhere [Terminar sessão em todo o lado] | botão | Login and security | (inativo — ainda não funciona). Só para quem pode mudar acessos | à espera: decisão do Manel sobre como funciona (parte C) |
| Account [Conta] · Deactivate | botão | Login and security | (inativo — ainda não funciona). Só para quem pode desativar | à espera: decisão do Manel sobre como funciona (parte C) |
| Notes [Notas] | separador | separadores | Notas com autor e data. Só com a permissão de notas | feito |
| Add note [Adicionar nota] | botão + janela | separador Notes | Janela com o texto, Cancel, Save (Save inativo e «Saving…» enquanto grava) | feito |
| Permissions [Permissões] | separador | separadores | Lista de permissões igual à da função, com o que difere marcado «Different from role» [Diferente da função] e «Sensitive» [Sensível]; interruptor e «for whom» [de quem] por permissão. Só para quem pode editar pessoas, nunca na própria página nem num administrador | feito |
| Save | botão | separador Permissions | Grava as exceções (pode pedir «Confirm the changes»). Inativo sem mudanças | feito |
| Details [Detalhes] | coluna | à direita | Email (com botão de copiar), Phone, Role, Stores, Start date, e o nº de Exceptions (só leitura, só se houver) | feito |
| Lápis (Edit) | botão | cada campo dos Details e dos separadores (no Email de outra pessoa não há: muda-se em «Login and security») | Torna o campo editável com Cancel e Save; depois de gravar mostra um visto. Só nos campos que se podem mudar (Role e Stores: quem muda acessos; Stores nunca num administrador) | feito |
| Copy [Copiar] | botão | campo Email dos Details | Copia o email | feito |
| Janelas de convite e Confirm the changes | janelas | — | As mesmas da lista de pessoas | feito |

### My page (a minha página)

Endereço: `/app/my-page` · Quem vê: todos os que entraram (a própria pessoa) · Ficheiros: `web/src/pages/my-page.tsx` e `web/src/areas/organization/person-page.tsx`

| Função | Tipo | Onde está | O que faz | Estado |
|---|---|---|---|---|
| Organization › nome ⌄ | cabeçalho | topo | Só para quem pode ver outras pessoas; os outros veem só o nome | feito |
| Separadores e Details | separadores | — | Os mesmos da página Person, conforme o que a pessoa pode ver de si própria; Permissions nunca aparece | feito |
| Password and PIN [Palavra-passe e PIN] | separador | separadores | Substitui «Login and security» na própria página | feito |
| Password · Change password [Mudar a palavra-passe] | botão + janela | Password and PIN | Janela com New password, Repeat the password e o rodapé Cancel / Save; depois mostra «Saved» [Guardado]. Só para quem não entrou com PIN | feito |
| PIN · Change PIN [Mudar o PIN] | botão + janela | Password and PIN | Janela com New PIN [Novo PIN], Repeat the PIN [Repete o PIN] e o rodapé Cancel / Save (o mesmo da palavra-passe); depois mostra «Saved». Só para quem tem PIN | feito |

### Organization › Roles (lista de funções)

Endereço: `/app/roles` · Quem vê: só administradores · Ficheiro: `web/src/pages/roles.tsx` (+ `role-menu.tsx`)

| Função | Tipo | Onde está | O que faz | Estado |
|---|---|---|---|---|
| People / Roles | separadores | por baixo do título Organization | Saltam entre as duas listas | feito |
| History [Histórico] | botão | por cima da tabela, à direita | Abre o histórico de acessos | feito |
| New role [Nova função] | botão + janela | barra por cima da tabela, à direita (o mesmo sítio do «Add person») | Janela com Name, Cancel, Save; depois abre a função nova no separador Permissions | feito |
| Linha da função | ação | tabela (Role, People, Permissions) | Clicar na linha ou no nome abre a página da função | feito |
| ⋯ | menu | fim de cada linha | Menu da função | feito |
| Rename [Mudar o nome] | item de menu + janela | ⋯ | Janela com o nome, Cancel, Save. Não aparece na função Administrator | feito |
| Duplicate [Duplicar] | item de menu + janela | ⋯ | Janela com «Copy of …» [Cópia de …], Cancel, Save; abre a cópia | feito |
| Delete [Apagar] | item de menu + janela | ⋯ | Janela «Delete the role …?» com Cancel e Delete. Só em funções sem pessoas que não sejam Administrator nem Employee | feito |

### Role (página de uma função)

Endereço: `/app/role?id=…&tab=…` · Quem vê: só administradores · Ficheiro: `web/src/pages/role.tsx` (+ `permission-list.tsx`, `move-dialog.tsx`, `access-change.tsx`)

| Função | Tipo | Onde está | O que faz | Estado |
|---|---|---|---|---|
| Organization | link | cabeçalho «Organization › nome ⌄» | Volta à lista de funções | feito |
| nome ⌄ | menu | cabeçalho | Lista das funções para saltar para outra | feito |
| Employees [Pessoas] | separador | separadores | Pessoas com esta função (colunas Employee [Pessoa] e Access status, como na lista de pessoas; o nome abre a pessoa) | feito |
| Add employees [Juntar pessoas] | botão + janela | separador Employees, barra de cima à direita | Janela com pesquisa (lupa, a peça única), filtro de função («Any role») dentro do botão de filtro (peça única), Select all [Escolher todas], lista com caixas, Cancel e Add (n) [Juntar (n)]. Só aparece se houver pessoas que possam entrar nesta função | feito |
| ⋯ · Change role [Mudar a função] | menu + janela | cada linha de Employees | Janela com a lista de funções, Cancel, Save — o mesmo nome e a mesma janela da lista de pessoas. Nunca na própria pessoa | feito |
| Permissions | separador | separadores | Lista de permissões por tema, com interruptor, «for whom» e «Sensitive». Na função Administrator fica só de leitura | feito |
| Save | botão | separador Permissions | Grava (pode pedir «Confirm the changes»). Não aparece na função Administrator; inativo sem mudanças | feito |
| Visibility [Visibilidade] | separador | separadores | Quem esta função vê (botões de opção do shadcn): The whole company [Toda a empresa], Dynamic group [Grupo dinâmico] (escolher funções), Their own stores [As suas lojas], Manual selection [Escolha manual] (escolher pessoas), Only themselves [Só os próprios] | feito |
| Save | botão | separador Visibility | Grava; pede pelo menos uma escolha nos grupos e escolha manual. Não aparece na função Administrator | feito |
| External users [Utilizadores externos] | separador | separadores | Lista dos externos com esta função (só leitura) | feito |
| Janela Confirm the changes | janela | — | A mesma da lista de pessoas | feito |

### History (histórico de acessos)

Endereço: `/app/access-history` · Quem vê: só administradores · Ficheiro: `web/src/pages/access-history.tsx`

| Função | Tipo | Onde está | O que faz | Estado |
|---|---|---|---|---|
| Organization | link | cabeçalho «Organization › History» | Volta à lista de funções | feito |
| Filter (ícone, com o nº de filtros ativos) | filtro | topo | O mesmo botão de filtro do OS; abre os filtros seguintes | feito |
| From [Desde] / To [Até] | filtros (data) | dentro de Filter | Limita as datas | feito |
| Role | filtro | dentro de Filter | Any role [Qualquer função] ou uma função | feito |
| Person [Pessoa] | filtro | dentro de Filter | Any person [Qualquer pessoa] ou uma pessoa | feito |
| Change [Mudança] | filtro | dentro de Filter | Any change [Qualquer mudança] ou um tipo (função criada, editada, apagada, entrada/saída da função, exceção dada/tirada, lojas mudadas, conta ativada/desativada, email mudado) | feito |
| Tabela When / Changed by / Change [Quando / Quem mudou / Mudança] | lista | centro | Uma linha por mudança | feito |
| See details [Ver detalhes] | botão + janela | fim da linha | Janela com Before [Antes] e After [Depois] e o botão Close [Fechar] no rodapé. Só se a mudança tem detalhes | feito |
| Show more [Mostrar mais] | botão | por baixo da tabela | Carrega as 50 seguintes. Só se houver mais | feito |

### Custom fields (campos personalizados)

Endereço: `/app/custom-fields` · Quem vê: só administradores · Ficheiro: `web/src/pages/custom-fields.tsx`

| Função | Tipo | Onde está | O que faz | Estado |
|---|---|---|---|---|
| Add custom field [Adicionar campo] | botão + janela | barra por baixo do cabeçalho, à direita (o mesmo sítio do «Add person») | Abre a janela do campo novo | feito |
| Tirar um campo | regra | — | Hoje um campo não se pode tirar | à espera: o Manel decide se um campo se pode tirar |
| Tabela Title / Type / Required [Título / Tipo / Obrigatório] | lista | centro | Um campo por linha | feito |
| ⋯ · Edit | menu + janela | fim de cada linha | Abre a janela «Edit custom field» [Editar campo] | feito |
| Title | campo | janela do campo | Nome do campo | feito |
| Field type [Tipo de campo] | lista | janela do campo | Text, Long text, Date, Number, Single choice [Texto, Texto longo, Data, Número, Escolha única]. Inativa ao editar um campo que já existe | feito |
| Options [Opções] · Add option [Adicionar opção] / × (Remove option [Tirar opção]) | campo + botões | janela do campo | Só no tipo Single choice: acrescenta e tira opções (Enter também acrescenta) | feito |
| Required | interruptor | janela do campo | Torna o campo obrigatório no Add person | feito |
| Preview [Pré-visualização] | caixa | janela do campo | Mostra o campo tal como vai aparecer, a mudar enquanto se escreve | feito |
| Cancel / Save | botões | rodapé da janela | Desiste / grava | feito |

## Área: Owner tools [Ferramentas do dono]

### Map (mapa do OS)

Endereço: `/app/map` · Quem vê: só o dono da plataforma (o Manel); não está em nenhum menu e os clientes nunca o veem · Ficheiros: `web/src/pages/map.tsx`, `web/src/lib/inventory.ts` (lê este inventário em cada publicação), `web/public/map.webmanifest`

| Função | Tipo | Onde está | O que faz | Estado |
|---|---|---|---|---|
| Resumo | texto | topo | Quantos itens feitos, à espera, pontas soltas e que saem na troca | feito |
| Data da publicação | texto | topo | Quando o mapa foi publicado | feito |
| Legenda | texto | topo | O que quer dizer cada cor | feito |
| Árvore | lista | página | O OS, as áreas, as páginas, os separadores e as ações, com a cor do estado | feito |
| Atualização sozinha | ação | — | A cada minuto vai buscar o mapa e só redesenha se mudou | feito |
| Instalar como app | ação | Chrome | Abre numa janela própria | feito |

## Área: Old HTML pages [Páginas antigas em HTML]

### Páginas do OS antigo copiadas para o site novo

Endereço: `backhouse-os.pages.dev/<nome>.html` · Quem vê: quem tiver o endereço (no site novo só leem o Firebase, nunca gravam) · Ficheiros: `*.html` na raiz do repositório

| Função | Tipo | Onde está | O que faz | Estado |
|---|---|---|---|---|
| index.html | página | `/index.html` | Início do OS antigo: cartões para as páginas | sai na troca |
| abanca-callback.html | página | `/abanca-callback.html` | Regresso da ligação ao banco ABANCA (autorização da sincronização) | sai na troca |
| caixa.html | página | `/caixa.html` | Caixa física: movimentos, troco, contagens, cofre | sai na troca |
| calendario.html | página | `/calendario.html` | Agenda pessoal do Manel, pagamentos e Outlook | sai na troca |
| centro-de-controlo.html | página | `/centro-de-controlo.html` | Painel da loja: câmaras, ar condicionado, música, vendas do dia | sai na troca |
| compras.html | página | `/compras.html` | Fornecedores, ingredientes e encomenda sugerida | sai na troca |
| conta-bancaria.html | página | `/conta-bancaria.html` | Movimentos e saldo de uma conta bancária | sai na troca |
| contabilidade.html | página | `/contabilidade.html` | Página vazia (por fazer) | sai na troca |
| contactos.html | página | `/contactos.html` | Contactos antigos (já há a página Contacts no OS novo) | sai na troca |
| contagens.html | página | `/contagens.html` | Contagens físicas de stock | sai na troca |
| custos.html | página | `/custos.html` | Custos por mês (nó canónico), analisar e validar | sai na troca |
| dashboard.html | página | `/dashboard.html` | Painel privado novo do Manel (em teste) | sai na troca |
| equipa.html | página | `/equipa.html` | Escala, pessoas, recibos de vencimento e admissões | sai na troca |
| estilo.html | página | `/estilo.html` | Montra do design system antigo | sai na troca |
| foodcost.html | página | `/foodcost.html` | Mapa de produtos ZoneSoft → fichas e variância de food cost | sai na troca |
| gestao.html | página | `/gestao.html` | Folha de cálculo de ingredientes e produtos | sai na troca |
| horario.html | página | `/horario.html` | Horário semanal da equipa da loja | sai na troca |
| jarvis.html | página | `/jarvis.html` | Reencaminha para as Obrigações | sai na troca |
| leitura-faturas.html | página | `/leitura-faturas.html` | Leitura de faturas (OCR) e fornecedores | sai na troca |
| loja-app-teste.html | página | `/loja-app-teste.html` | App do staff em teste (PIN, temperaturas, checklists) | sai na troca |
| loja-sao-bento.html | página | `/loja-sao-bento.html` | Loja: planta, checklists, HACCP, pedidos, faltas, semana | sai na troca |
| mrn-dashboard.html | página | `/mrn-dashboard.html` | Dashboard privado do Manel | sai na troca |
| obrigacoes.html | página | `/obrigacoes.html` | Obrigações e projetos, com o Jarvis | sai na troca |
| padroes.html | página | `/padroes.html` | Vendas × contexto externo (meteo, feriados) | sai na troca |
| pagamentos.html | página | `/pagamentos.html` | Pedidos de pagamento | sai na troca |
| privacidade.html | página | `/privacidade.html` | Política de privacidade (página de suporte) | sai na troca |
| prototipo-barra-mobile.html | página | `/prototipo-barra-mobile.html` | Protótipo descartável | sai na troca |
| receitas.html | página | `/receitas.html` | Fichas técnicas e food cost | sai na troca |
| reconciliacao.html | página | `/reconciliacao.html` | Reconciliação POS ↔ TPA ↔ banco | sai na troca |
| resultados.html | página | `/resultados.html` | P&L mensal | sai na troca |
| social.html | página | `/social.html` | Instagram e calendário de conteúdo | sai na troca |
| tarefas.html | página | `/tarefas.html` | Tarefas do Manel | sai na troca |
| termos.html | página | `/termos.html` | Termos (página de suporte) | sai na troca |
| tesouraria.html | página | `/tesouraria.html` | Compromissos, calendário de saídas e reconciliação bancária | sai na troca |
| vendas-v2.html | página | `/vendas-v2.html` | Redesenho da Vendas (teste) | sai na troca |
| vendas.html | página | `/vendas.html` | Importador de SAF-T e análise de vendas | sai na troca |
| menu-en.html | página pública | `/menu-en.html` | Menu em inglês aberto pelo QR code impresso na loja | à espera: decidir onde fica depois da troca (o endereço impresso não pode mudar) |

## Removidas (e onde a função continua)

| Função removida | Onde estava | Onde a função continua | Data |
|---|---|---|---|
| "Contract types" page and menu entry | menu lateral | lista "Contract type" (Contrato) no Add person e na página da pessoa, opção "+ Add contract type" | 11/12/2026 |
| "Resend invitation" no menu ⋯ da pessoa, na faixa do topo e no menu em massa da lista | página da pessoa e lista de pessoas | linha "Invitation" de "Login and security" na página da pessoa | 11/12/2026 |
| "Exceptions" no menu ⋯ e na lista de pessoas | menu ⋯ | separador "Permissions" da página da pessoa | 11/12/2026 |
| "Visibility" no menu ⋯ da função | menu ⋯ da função | separador "Visibility" da página da função | 12/12/2026 |
| Setas anterior/seguinte da pessoa | cabeçalho da página da pessoa | "nome ⌄" no cabeçalho, que abre a lista para saltar | 12/12/2026 |
| Menu ⋯ da página da pessoa ("Change role", "Send invitation") | cabeçalho da página da pessoa | lápis da "Role" nos Details; linha "Invitation" de "Login and security"; e o ⋯ de cada linha na lista de pessoas | 12/12/2026 |
| Lápis do Email nos Details (de outra pessoa) | Details da página da pessoa | «Change email» na linha Email de «Login and security» (fazia o mesmo) | 12/12/2026 |
| Janela própria de «Delete» da função | menu ⋯ da função | o mesmo «Delete» no ⋯, agora com a janela de confirmação única do OS | 12/12/2026 |
| Textos por baixo dos títulos no Add person («Optional», «Required to create the person», «How the person gets into the OS») e exemplos no botão «Add item» | Add person | nada se perde: eram só textos de ajuda (regra: sem textos de ajuda) | 12/12/2026 |
| Menu ⋯ do cabeçalho da página da função (Rename / Duplicate / Delete) | cabeçalho da página da função | o ⋯ de cada linha da lista de funções (Roles), com as mesmas três opções | 12/12/2026 |
| «Archive» dentro da janela do contacto | janela Edit contact | «Archive» no ⋯ do cartão do contacto | 12/12/2026 |
| Nome «Move to another role» | ⋯ das linhas de Employees da função | a mesma ação, agora com o nome único «Change role» | 12/12/2026 |
| Exemplos no campo do item («Add item») | página da pessoa | nada se perde: eram só texto de ajuda | 12/12/2026 |
