# Inventário de funcionalidades — OS novo (backhouse-os.pages.dev/app)

Atualizado em cada trabalho. Nada sai do OS sem uma linha na secção «Removidas».

Atualizado: 12/12/2026 (revisão independente)

Como ler: os nomes dos botões estão em inglês, tal como aparecem no ecrã; entre parênteses retos vai o nome em português da primeira vez que aparecem. «(inativo — ainda não funciona)» quer dizer que se vê mas não se pode carregar.

## Menu lateral e moldura (em todas as páginas com sessão)

Endereço: todas as páginas depois de entrar (`/app/...`) · Quem vê: quem tem sessão iniciada · Ficheiro: `web/src/app/layout.tsx` (+ `web/src/components/language.tsx`, `web/src/app/app.tsx`)

| Função | Tipo | Onde está | O que faz |
|---|---|---|---|
| Logótipo ou nome da empresa | cabeçalho | topo do menu lateral | Mostra o logótipo da empresa; se não houver, o nome |
| General [Geral] | grupo do menu | menu lateral | Título do grupo |
| Contacts [Contactos] | entrada do menu | grupo General | Abre a página Contacts. Todos veem |
| Administrator [Administrador] | grupo do menu | menu lateral | Título do grupo; só aparece se houver pelo menos uma entrada visível |
| Organization [Organização] | entrada do menu | grupo Administrator | Abre a lista de pessoas. Só para quem pode ver outras pessoas. Fica marcada também nas páginas Person, Roles, Role e History |
| Custom fields [Campos personalizados] | entrada do menu | grupo Administrator | Abre os campos personalizados. Só administradores |
| Botão do menu (ícone) | botão | barra do topo de cada página | Abre ou fecha o menu lateral |
| Nome e função da pessoa | menu | fundo do menu lateral | Abre o menu da pessoa com as três opções seguintes |
| My page [A minha página] | item de menu | menu da pessoa | Abre a página da própria pessoa |
| My language [O meu idioma] | submenu | menu da pessoa | Escolhe o idioma da pessoa: «Same as the company» [O da empresa] ou um idioma; grava e volta a desenhar o OS |
| Company language [Idioma da empresa] | submenu | menu da pessoa | Muda o idioma da empresa. Só aparece a quem pode mudar as definições da empresa |
| Sign out [Sair] | item de menu | menu da pessoa | Termina a sessão |
| Aviso «sem acesso» + Sign out | ecrã + botão | em vez do OS | Se a conta não tem acesso a nenhuma empresa: mostra «This account has no access…» e um botão Sign out |
| Erro ao carregar + Try again [Tentar de novo] | aviso + botão | em vez do OS | Se não foi possível carregar os acessos; volta a tentar |
| Endereços antigos | reencaminhamento | — | `entrar`, `contactos`, `acessos`, `contas`, `accounts`, `access` levam à página nova certa; um endereço que não existe leva a Contacts |
| Proteção das páginas de administrador | reencaminhamento | — | Quem não é administrador e abre Roles, Role, History ou Custom fields vai parar a Contacts; quem não vê pessoas e abre People ou Person também |

## Sign in

Endereço: `/app/sign-in` · Quem vê: quem ainda não entrou (quem já entrou é levado para dentro) · Ficheiro: `web/src/pages/sign-in.tsx`

| Função | Tipo | Onde está | O que faz |
|---|---|---|---|
| Email | separador | cartão | Mostra a entrada com email e palavra-passe (aberto por omissão) |
| PIN | separador | cartão | Mostra a entrada com nome e PIN |
| Email / Password [Palavra-passe] | campos | separador Email | Email e palavra-passe |
| Sign in [Entrar] | botão | separador Email | Entra; mostra o erro (email ou palavra-passe errados, demasiadas tentativas…) |
| I forgot my password [Esqueci-me da palavra-passe] | botão (link) | separador Email | Envia o email para escolher palavra-passe nova; pede primeiro o email se estiver vazio |
| Name [Nome] / PIN (6 digits) [PIN (6 números)] | campos | separador PIN | Nome e PIN (só aceita números) |
| Sign in | botão | separador PIN | Entra com PIN; mostra o erro (nome ou PIN errados, bloqueado 15 min, esta pessoa entra com email…) |
| Language [Idioma] | lista | por baixo do cartão | Escolhe o idioma da página; fica como idioma da pessoa depois de entrar |

## Password (escolher palavra-passe)

Endereço: `/app/palavra-passe` · Quem vê: quem chega pelo link do email de convite ou de «I forgot my password»; quem entrou com PIN é mandado para o início · Ficheiros: `web/src/pages/password.tsx`, `web/src/areas/organization/password-form.tsx`

| Função | Tipo | Onde está | O que faz |
|---|---|---|---|
| Continue [Continuar] | botão | cartão | Só aparece com um link novo (que ainda não foi gasto): confirma o link e passa ao formulário |
| Aviso de link inválido + Go to sign in [Ir para a entrada] | aviso + botão | cartão | Quando o link já foi usado ou passou do prazo; leva à entrada |
| New password [Palavra-passe nova] / Repeat the password [Repete a palavra-passe] | campos | cartão | Mínimo 10 caracteres; as duas iguais |
| Save [Guardar] | botão | cartão | Grava a palavra-passe e entra no OS; avisa se é fraca ou igual à antiga |

## Invitation (aceitar convite)

Endereço: `/app/invite#código` · Quem vê: quem abre o link de um convite (não precisa de sessão) · Ficheiro: `web/src/pages/invite.tsx`

| Função | Tipo | Onde está | O que faz |
|---|---|---|---|
| Aviso «This invitation is no longer valid» [Este convite já não é válido] | aviso | cartão | Quando o convite já não serve |
| Try again | botão | cartão | Quando falhou a ligação; volta a abrir o convite |
| Passo «HR details» [Ficha de RH] | formulário | cartão | Só se quem convidou escolheu «a pessoa preenche»: nº de identificação, NIF, NISS, IBAN, morada, contacto de emergência |
| Next [Seguinte] | botão | passo HR details | Passa ao passo de aceitar |
| Back [Anterior] | botão | passo de aceitar | Volta à ficha de RH. Só se houver ficha de RH |
| Password + Accept invitation [Aceitar convite] | campo + botão | passo de aceitar | Só se o email já tem conta: entra com a palavra-passe dessa conta e aceita |
| New password / Repeat the password + Save | campos + botão | passo de aceitar | Só se tem email e ainda não tem conta: escolhe a palavra-passe e aceita |
| Accept invitation | botão | passo de aceitar | Só se não tem email (só PIN): aceita |
| Your PIN [O teu PIN] | ecrã | cartão | Mostra o PIN uma única vez («Keep it now: it is not shown again» [Guarda-o agora: não volta a aparecer]) |
| Continue | botão | ecrã do PIN | Entra no OS (ou vai para a entrada, se não ficou com sessão) |

## Contacts

Endereço: `/app/contacts` · Quem vê: todos os que entraram · Ficheiro: `web/src/pages/contacts.tsx`

| Função | Tipo | Onde está | O que faz |
|---|---|---|---|
| Search by name, category or job [Pesquisar por nome, categoria ou função] | campo de pesquisa | topo | Filtra os quatro separadores ao mesmo tempo; os números nos separadores acompanham |
| Suppliers [Fornecedores] (n) | separador | topo | Cartões dos fornecedores, favoritos primeiro. Só leitura |
| Team [Equipa] (n) | separador | topo | Cartões das pessoas ativas da equipa. Só leitura |
| Services [Serviços] (n) | separador | topo | Cartões dos serviços |
| Emergencies [Emergências] (n) | separador | topo | Cartões das emergências |
| Favourite [Favorito] / Private [Privado] | etiqueta | cartão | Marca um fornecedor favorito / um serviço privado |
| Call [Ligar] | botão | cartão | Abre a chamada para o telefone. Só se houver telefone |
| Email | botão | cartão | Abre o email (nos fornecedores, o email de encomendas). Só se houver email |
| WhatsApp | botão | cartão | Abre o WhatsApp numa janela nova. Só se houver número de WhatsApp |
| Edit [Editar] | botão | cartão de serviço ou emergência | Abre a janela «Edit contact». Só para quem pode editar contactos (fornecedores em escrita) |
| New service [Novo serviço] | botão | separador Services | Abre a janela para criar um serviço. Só para quem pode editar contactos |
| New emergency [Nova emergência] | botão | separador Emergencies | Abre a janela para criar uma emergência. Só para quem pode editar contactos |
| Janela New service / New emergency / Edit contact [Editar contacto] | janela | — | Campos: Name * [Nome *], Category [Categoria]; nos serviços Contact [Contacto], Phone [Telefone], WhatsApp, Email e a caixa «Private: only for people who can edit contacts» [Privado: só para quem pode editar contactos]; nas emergências Phone * e Order [Ordem]; Notes [Notas] |
| Save | botão | janela de contacto | Grava; avisa se faltam campos obrigatórios ou se não tem permissão |
| Archive [Arquivar] | botão | janela de contacto | Só ao editar: pede confirmação numa janela («Archive this contact?…») e tira o contacto da lista |
| Cancel [Cancelar] / Confirm [Confirmar] | botões | janela de confirmação do Archive | Desiste / arquiva |

## Organization › People (lista de pessoas)

Endereço: `/app/people` · Quem vê: quem pode ver outras pessoas · Ficheiro: `web/src/pages/people.tsx` (+ `web/src/areas/organization/organization.tsx`, `people-views.tsx`, `person-actions.tsx`, `move-dialog.tsx`, `access-change.tsx`, `invite-link.tsx`)

| Função | Tipo | Onde está | O que faz |
|---|---|---|---|
| People [Pessoas] | separador | por baixo do título Organization | Esta lista |
| Roles [Funções] | separador | por baixo do título | Abre a lista de funções. Só administradores |
| Filter [Filtrar] (ícone, com o nº de filtros ativos) | filtro | barra de cima, à esquerda | Abre os filtros Role [Função], Stores [Lojas] e Access status [Estado do acesso] (Any status [Qualquer estado], Active [Ativa], Inactive [Inativa], Not invited [Por convidar], Invited [Convidada], Deactivated [Desativada]). Por omissão, quem saiu (Deactivated) não aparece |
| Clear [Limpar] | botão | dentro dos filtros | Tira os três filtros. Só aparece com filtros ativos |
| View [Vista] («All people» [Todas as pessoas] ou o nome da vista) | menu | barra de cima | Escolhe uma vista guardada (filtros e colunas); a vista por defeito tem a marca «Default» [Por defeito] |
| Save as new view [Guardar como vista nova] | item de menu + janela | menu View | Abre a janela com o Name [Nome] da vista, Cancel e Save; grava os filtros e colunas atuais |
| Set as default view [Pôr como vista por defeito] | item de menu | menu View | Torna a vista aberta a vista com que todos começam. Só quem pode editar pessoas, e só se a vista aberta ainda não é a por defeito |
| Delete view [Apagar vista] | item de menu | menu View | Pergunta «Delete the view …?» numa janela do OS e, se sim, apaga a vista aberta e volta a «All people». Só nas vistas da própria pessoa (a vista por defeito só quem pode editar pessoas) |
| Search [Pesquisar] (lupa) | botão + campo | barra de cima, à direita | Abre o campo «Search by name» [Pesquisar por nome] e filtra a lista |
| Columns [Colunas] | menu | barra de cima | Liga e desliga as colunas Role, Stores, Hired [Entrada], Access status |
| Export data [Exportar dados] | botão | barra de cima | Descarrega a lista à vista (com as colunas à vista) numa folha de cálculo. Só quem pode exportar |
| Add person [Adicionar pessoa] | botão | barra de cima | Abre a janela Add person (ver secção própria). Só quem pode adicionar pessoas |
| Caixa de escolha de cada linha / Select all [Escolher todas] | caixas | primeira coluna | Escolhe pessoas; mostra a faixa de ações em massa |
| Faixa «n selected» [n escolhidas] | faixa | por cima da tabela | Aparece com pelo menos uma pessoa escolhida |
| Edit in table [Editar em tabela] | botão | faixa das escolhidas | Abre a edição em tabela só com as escolhidas que se podem editar. Só quem tem a permissão «Edit in table»; fica inativo se nenhuma das escolhidas se pode editar |
| Actions [Ações] | menu | faixa das escolhidas | Menu de ações em massa (linhas seguintes). Cada ação vai só para quem ela serve; fica inativa se não serve a nenhuma |
| Send invitation [Enviar convite] | item de menu | menu Actions | Cria o convite das escolhidas que ainda não foram convidadas e abre a janela com os links. Só quem pode adicionar pessoas |
| Change role [Mudar a função] | item de menu | menu Actions | Abre a janela de mudar a função (nunca a própria pessoa). Só quem pode editar pessoas |
| Add to store [Juntar a uma loja] | item de menu | menu Actions | Abre a janela de juntar a uma loja (nunca a própria pessoa). Só quem pode editar pessoas |
| Export selected [Exportar as escolhidas] | item de menu | menu Actions | Descarrega só as escolhidas. Só quem pode exportar |
| Deactivate [Desativar] | item de menu | menu Actions | (inativo — ainda não funciona). Só aparece se alguma das escolhidas se pode desativar |
| Clear | botão | faixa das escolhidas | Tira todas as escolhas |
| Linha da pessoa (nome com iniciais) | ação | tabela | Clicar na linha ou no nome abre a página da pessoa |
| Estado + datas do convite | etiqueta | coluna Access status | Mostra o estado; nos convidados, «Sent» [Enviado] e «Expires» [Expira] / «Expired» [Expirou] / «Failed» [Falhou] com a data |
| ⋯ | menu | fim de cada linha | Menu da pessoa. Só aparece se houver alguma opção |
| Send invitation | item de menu | ⋯ da linha | Cria o convite e abre a janela com o link. Só se a pessoa pode ser convidada e ainda não está convidada |
| Change role | item de menu | ⋯ da linha | Abre a janela de mudar a função. Só quem pode editar pessoas, nunca na própria linha |
| Janela «nome: Change role» | janela | — | Lista Choose a role [Escolhe uma função] (só as funções possíveis; Administrator só se todas estão ativas e entram com email), Cancel, Save |
| Janela Add to store | janela | — | Lista das lojas (Choose [Escolher]), Cancel, Save |
| Janela Confirm the changes [Confirmar as mudanças] | janela | depois de Save nas janelas de função/loja | Se a mudança altera o que alguém pode fazer: mostra por pessoa o que Gains [Ganha] e Loses [Perde]; Cancel ou Confirm. Só grava depois de Confirm |
| Janela Invitation for … [Convite de …] / Invitations [Convites] | janela | depois de enviar convites ou de adicionar com convite | Mostra o link de cada convite (só se vê agora) |
| Copy link [Copiar link] | botão | janela do convite | Copia o link; passa a dizer «Copied» [Copiado] |
| Send by WhatsApp [Enviar por WhatsApp] | botão | janela do convite | Abre o WhatsApp com a mensagem e o link. Só se a pessoa tem telefone |

## Add person (janela da lista de pessoas)

Endereço: `/app/people` (janela grande) · Quem vê: quem pode adicionar pessoas · Ficheiro: `web/src/areas/organization/add-person.tsx` (+ `field-input.tsx`, `custom-input.tsx`, `stores-input.tsx`, `contract-dialog.tsx`)

| Função | Tipo | Onde está | O que faz |
|---|---|---|---|
| 1 General information [Informação geral] | separador (passo) | coluna da esquerda | Mostra o passo |
| 2 HR details | separador (passo) | coluna da esquerda | Mostra o passo (opcional) |
| 3 Agreement [Contrato] | separador (passo) | coluna da esquerda | Mostra o passo. Só para quem pode editar dados pessoais |
| 4 Items handed over [O que se entrega] | separador (passo) | coluna da esquerda | Mostra o passo (opcional) |
| Custom fields | separador (passo) | coluna da esquerda | Só se a empresa tem campos personalizados |
| Access [Acesso] | separador (passo) | coluna da esquerda | Mostra o passo |
| First name * [Nome] / Last name * [Apelido] / Email / Phone (if no email) [Telefone (se não tiver email)] | campos | General information | Nome obrigatório; email ou telefone obrigatório |
| Copy from another person [Copiar de outra pessoa] | lista | General information | Copia a função, as lojas e as exceções de outra pessoa. Inativa se não houver ninguém para copiar |
| Role * [Função] | lista | General information | Só as funções que quem adiciona pode dar |
| Stores * [Lojas] | lista de escolha | General information | Escolhe lojas ou All stores [Todas as lojas] («All stores» só para quem tem todas as lojas) |
| Exceptions [Exceções] | lista + Reset [Repor] | General information | Só aparece quando se copiou uma pessoa com exceções: muda o valor de cada uma ou repõe o da função |
| Start date [Data de entrada] | campo | General information | Data |
| Who fills it [Quem preenche] | escolha | HR details | The person, when accepting [A pessoa, ao aceitar] / Me, now [Eu, agora] (só para quem pode editar dados pessoais) / Later [Mais tarde] |
| Campos da ficha de RH | campos | HR details | Só com «Me, now»: ID number, NIF, NISS, IBAN, Address, Emergency contact |
| Contract type [Tipo de contrato] | lista | Agreement | Os três de origem e os da empresa |
| + Add contract type [+ Acrescentar tipo de contrato] | opção da lista + janela | fim da lista Contract type | Abre a janela «Add contract type» (Name, Cancel, Save) e escolhe logo o novo tipo. Só administradores |
| Weekly hours / Gross pay / Meal allowance | campos | Agreement | Horas por semana, salário bruto (€), subsídio de refeição (€ por dia) |
| Add item [Adicionar item] | botão | Items handed over | Acrescenta uma linha para escrever o item |
| X (Remove item [Tirar item]) | botão | cada item | Tira a linha |
| Campos personalizados | campos | Custom fields | Um campo por cada campo da empresa (texto, texto longo, data, número, escolha) |
| Email invitation [Convite por email] | escolha | Access | Inativa sem email |
| WhatsApp link [Link por WhatsApp] | escolha | Access | Inativa sem telefone |
| Don't invite yet [Não convidar ainda] | escolha | Access | Cria a pessoa sem convite |
| Back / Next | botões | rodapé, à esquerda | Passo anterior / seguinte (inativos no primeiro / último) |
| Add and invite [Adicionar e convidar] / Add person | botão final | rodapé, à direita | Cria a pessoa; se faltar algo, volta ao passo do erro e mostra-o. Com convite, abre a janela do link |
| Fechar a janela | ação | × ou Esc | Fecha sem gravar (clicar fora não fecha) |

## Edit in table (edição de várias pessoas)

Endereço: `/app/people` (substitui a lista depois de «Edit in table») · Quem vê: quem tem a permissão «Edit in table» · Ficheiro: `web/src/areas/organization/edit-table.tsx`

| Função | Tipo | Onde está | O que faz |
|---|---|---|---|
| Organization › Edit in table | cabeçalho | topo | Mostra «n people · n changes» [n pessoas · n alterações] |
| Organization | link | cabeçalho | Sai da edição em tabela e volta à lista, sem gravar |
| Cancel | botão | cabeçalho, à direita | Volta à lista sem gravar |
| Save | botão | cabeçalho, à direita | Grava todas as alterações de uma vez (tudo ou nada); se mudar acessos abre «Confirm the changes». Inativo sem alterações |
| Filter (ícone, com o nº de filtros ativos) | filtro | barra | Role e Stores — o mesmo botão da lista de pessoas |
| Sort [Ordenar] | menu | barra | Ordena por pessoa ou por uma das colunas à vista; Ascending [Crescente] / Descending [Decrescente] |
| Columns (ícone) | menu | barra | Liga e desliga colunas, em grupos General [Geral], HR details, Agreement, Custom fields — o mesmo menu da lista de pessoas |
| Célula | campo | tabela | Edita o valor; células que a pessoa não pode mudar ficam cinzentas; as mudadas ficam marcadas |
| Colar | ação | tabela | Cola várias células vindas de outra folha de cálculo, para a direita e para baixo |
| Copiar | ação | tabela | Copia o valor da célula |
| Quadradinho de preencher | ação | canto da célula ativa | Arrastar para baixo copia o valor para as linhas de baixo |

## Person (página de uma pessoa)

Endereço: `/app/person?id=…` · Quem vê: quem pode ver outras pessoas (cada separador e botão depende do que se pode ver ou mudar dessa pessoa) · Ficheiro: `web/src/pages/person.tsx` (+ `person-permissions.tsx`, `permission-list.tsx`, `person-actions.tsx`, `field-input.tsx`, `access-change.tsx`)

| Função | Tipo | Onde está | O que faz |
|---|---|---|---|
| Organization | link | cabeçalho «Organization › nome ⌄» | Volta à lista de pessoas |
| nome ⌄ | menu | cabeçalho | Abre a lista das pessoas (sem externos nem desativadas) para saltar para outra |
| Função · lojas | texto | por baixo do nome | Só leitura |
| Enter as this person [Entrar como esta pessoa] | botão | cabeçalho, à direita | (inativo — ainda não funciona). Só para quem pode mudar acessos dessa pessoa |
| Overview [Resumo] | separador | separadores | Abre por omissão; hoje é uma caixa vazia |
| HR details | separador | separadores | Campos da ficha de RH, cada um com lápis. Só para quem pode ver os dados pessoais |
| Agreement | separador | separadores | Contract type (com «+ Add contract type» para administradores), Weekly hours, Gross pay, Meal allowance. Só para quem pode ver os dados pessoais |
| Custom fields | separador | separadores | Os campos personalizados, com lápis. Só se a empresa os tem |
| Documents [Documentos] | separador | separadores | Lista de documentos (hoje sempre «No documents.» [Sem documentos.]). Só com a permissão de documentos |
| Upload [Carregar] | botão | separador Documents | (inativo — ainda não funciona). Só com a permissão de carregar documentos |
| Items handed over | separador | separadores | Itens entregues, com data de entrega e de devolução. Só com a permissão de itens |
| Add item [Adicionar item] | botão + janela | separador Items | Janela com Item, Handed over on [Entregue em], Cancel, Save. Só quem pode registar itens |
| Mark as returned [Marcar como devolvido] | botão | cada item não devolvido | Marca o item como devolvido; os devolvidos mostram «Returned» [Devolvido]. Só quem pode registar itens |
| Login and security [Entrada e segurança] | separador | separadores | Lista de linhas com um botão cada (abaixo) |
| Email · Change email [Mudar o email] | botão + janela | Login and security | Janela com o email novo, Cancel, Save (pode pedir «Confirm the changes»). Só quem pode mudar o email |
| Invitation [Convite] · Send invitation / Resend [Reenviar] | botão | Login and security | Linha só para quem ainda não está ativa nem desativada; mostra «Not invited» ou «Invited · Expires …». O botão cria (ou volta a criar) o convite e abre a janela do link. Só quem pode convidar |
| Password · Force new password [Obrigar a nova palavra-passe] | botão | Login and security | (inativo — ainda não funciona). Só para quem pode mudar acessos, e se a pessoa não entra só com PIN |
| PIN · Generate new PIN [Gerar novo PIN] | botão + janela | Login and security | Pergunta primeiro numa janela do OS (o PIN atual deixa de funcionar); depois gera um PIN novo e mostra-o numa janela «New PIN of …» [Novo PIN de …] uma única vez. Só para quem pode mudar acessos; inativo se não se pode dar PIN a esta pessoa |
| All devices [Todos os aparelhos] · Sign out everywhere [Terminar sessão em todo o lado] | botão | Login and security | (inativo — ainda não funciona). Só para quem pode mudar acessos |
| Account [Conta] · Deactivate | botão | Login and security | (inativo — ainda não funciona). Só para quem pode desativar |
| Notes [Notas] | separador | separadores | Notas com autor e data. Só com a permissão de notas |
| Add note [Adicionar nota] | botão + janela | separador Notes | Janela com o texto, Cancel, Save |
| Permissions [Permissões] | separador | separadores | Lista de permissões igual à da função, com o que difere marcado «Different from role» [Diferente da função] e «Sensitive» [Sensível]; interruptor e «for whom» [de quem] por permissão. Só para quem pode editar pessoas, nunca na própria página nem num administrador |
| Save | botão | separador Permissions | Grava as exceções (pode pedir «Confirm the changes»). Inativo sem mudanças |
| Details [Detalhes] | coluna | à direita | Email (com botão de copiar), Phone, Role, Stores, Start date, e o nº de Exceptions (só leitura, só se houver) |
| Lápis (Edit) | botão | cada campo dos Details e dos separadores (no Email de outra pessoa não há: muda-se em «Login and security») | Torna o campo editável com Cancel e Save; depois de gravar mostra um visto. Só nos campos que se podem mudar (Role e Stores: quem muda acessos; Stores nunca num administrador) |
| Copy [Copiar] | botão | campo Email dos Details | Copia o email |
| Janelas de convite e Confirm the changes | janelas | — | As mesmas da lista de pessoas |

## My page (a minha página)

Endereço: `/app/my-page` · Quem vê: todos os que entraram (a própria pessoa) · Ficheiro: `web/src/pages/person.tsx`

| Função | Tipo | Onde está | O que faz |
|---|---|---|---|
| Organization › nome ⌄ | cabeçalho | topo | Só para quem pode ver outras pessoas; os outros veem só o nome |
| Separadores e Details | separadores | — | Os mesmos da página Person, conforme o que a pessoa pode ver de si própria; Permissions nunca aparece |
| Password and PIN [Palavra-passe e PIN] | separador | separadores | Substitui «Login and security» na própria página |
| Password · Change password [Mudar a palavra-passe] | botão + janela | Password and PIN | Janela com New password, Repeat the password, Save; depois mostra «Saved» [Guardado]. Só para quem não entrou com PIN |
| PIN · Change PIN [Mudar o PIN] | botão + janela | Password and PIN | Janela com New PIN [Novo PIN], Repeat the PIN [Repete o PIN], Save; depois mostra «Saved». Só para quem tem PIN |

## Organization › Roles (lista de funções)

Endereço: `/app/roles` · Quem vê: só administradores · Ficheiro: `web/src/pages/roles.tsx` (+ `role-menu.tsx`)

| Função | Tipo | Onde está | O que faz |
|---|---|---|---|
| People / Roles | separadores | por baixo do título Organization | Saltam entre as duas listas |
| History [Histórico] | botão | por cima da tabela, à direita | Abre o histórico de acessos |
| New role [Nova função] | botão + janela | por cima da tabela, à direita | Janela com Name, Cancel, Save; depois abre a função nova no separador Permissions |
| Linha da função | ação | tabela (Role, People, Permissions) | Clicar na linha ou no nome abre a página da função |
| ⋯ | menu | fim de cada linha | Menu da função |
| Rename [Mudar o nome] | item de menu + janela | ⋯ | Janela com o nome, Cancel, Save. Não aparece na função Administrator |
| Duplicate [Duplicar] | item de menu + janela | ⋯ | Janela com «Copy of …» [Cópia de …], Cancel, Save; abre a cópia |
| Delete [Apagar] | item de menu + janela | ⋯ | Janela «Delete the role …?» com Cancel e Delete. Só em funções sem pessoas que não sejam Administrator nem Employee |

## Role (página de uma função)

Endereço: `/app/role?id=…&tab=…` · Quem vê: só administradores · Ficheiro: `web/src/pages/role.tsx` (+ `role-menu.tsx`, `permission-list.tsx`, `move-dialog.tsx`, `access-change.tsx`)

| Função | Tipo | Onde está | O que faz |
|---|---|---|---|
| Organization | link | cabeçalho «Organization › nome ⌄» | Volta à lista de funções |
| nome ⌄ | menu | cabeçalho | Lista das funções para saltar para outra |
| ⋯ (Rename / Duplicate / Delete) | menu | cabeçalho, à direita | O mesmo menu da lista de funções; depois de apagar volta à lista |
| Employees [Pessoas] | separador | separadores | Pessoas com esta função (nome e estado; o nome abre a pessoa) |
| Add employees [Juntar pessoas] | botão + janela | separador Employees | Janela com pesquisa, filtro de função («Any role»), Select all [Escolher todas], lista com caixas, Cancel e Add (n) [Juntar (n)]. Só aparece se houver pessoas que possam entrar nesta função |
| ⋯ · Move to another role [Mudar para outra função] | menu + janela | cada linha de Employees | Janela com a lista de funções, Cancel, Save. Nunca na própria pessoa |
| Permissions | separador | separadores | Lista de permissões por tema, com interruptor, «for whom» e «Sensitive». Na função Administrator fica só de leitura |
| Save | botão | separador Permissions | Grava (pode pedir «Confirm the changes»). Não aparece na função Administrator; inativo sem mudanças |
| Visibility [Visibilidade] | separador | separadores | Quem esta função vê: The whole company [Toda a empresa], Dynamic group [Grupo dinâmico] (escolher funções), Their own stores [As suas lojas], Manual selection [Escolha manual] (escolher pessoas), Only themselves [Só os próprios] |
| Save | botão | separador Visibility | Grava; pede pelo menos uma escolha nos grupos e escolha manual. Não aparece na função Administrator |
| External users [Utilizadores externos] | separador | separadores | Lista dos externos com esta função (só leitura) |
| Janela Confirm the changes | janela | — | A mesma da lista de pessoas |

## History (histórico de acessos)

Endereço: `/app/access-history` · Quem vê: só administradores · Ficheiro: `web/src/pages/access-history.tsx`

| Função | Tipo | Onde está | O que faz |
|---|---|---|---|
| Organization | link | cabeçalho «Organization › History» | Volta à lista de funções |
| From [Desde] / To [Até] | filtros (data) | topo | Limita as datas |
| Role | filtro | topo | Any role [Qualquer função] ou uma função |
| Person [Pessoa] | filtro | topo | Any person [Qualquer pessoa] ou uma pessoa |
| Change [Mudança] | filtro | topo | Any change [Qualquer mudança] ou um tipo (função criada, editada, apagada, entrada/saída da função, exceção dada/tirada, lojas mudadas, conta ativada/desativada) |
| Tabela When / Changed by / Change [Quando / Quem mudou / Mudança] | lista | centro | Uma linha por mudança |
| See details [Ver detalhes] | botão + janela | fim da linha | Janela com Before [Antes] e After [Depois]. Só se a mudança tem detalhes |
| Show more [Mostrar mais] | botão | por baixo da tabela | Carrega as 50 seguintes. Só se houver mais |

## Custom fields (campos personalizados)

Endereço: `/app/custom-fields` · Quem vê: só administradores · Ficheiro: `web/src/pages/custom-fields.tsx`

| Função | Tipo | Onde está | O que faz |
|---|---|---|---|
| Add custom field [Adicionar campo] | botão + janela | cabeçalho, à direita | Abre a janela do campo novo |
| Tabela Title / Type / Required [Título / Tipo / Obrigatório] | lista | centro | Um campo por linha |
| ⋯ · Edit | menu + janela | fim de cada linha | Abre a janela «Edit custom field» [Editar campo] |
| Title | campo | janela do campo | Nome do campo |
| Field type [Tipo de campo] | lista | janela do campo | Text, Long text, Date, Number, Single choice [Texto, Texto longo, Data, Número, Escolha única]. Inativa ao editar um campo que já existe |
| Options [Opções] · Add option [Adicionar opção] / × (Remove option [Tirar opção]) | campo + botões | janela do campo | Só no tipo Single choice: acrescenta e tira opções (Enter também acrescenta) |
| Required | interruptor | janela do campo | Torna o campo obrigatório no Add person |
| Preview [Pré-visualização] | caixa | janela do campo | Mostra o campo tal como vai aparecer, a mudar enquanto se escreve |
| Cancel / Save | botões | rodapé da janela | Desiste / grava |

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
