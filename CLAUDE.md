# REGRAS DO MANEL PARA O OS NOVO — ler no início de cada trabalho

Valem para o OS novo (pasta `web/`, backhouse-os.pages.dev) e mandam sobre tudo o resto deste ficheiro.
Cada decisão nova do Manel entra aqui numa linha.

- Produto em inglês; sem identidade GIOCO.
- Peças = base do shadcn/ui tal como vem; não se desenham peças novas; design só no passo de design, decidido pelo Manel.
- Não ir além do pedido nem inventar regras, páginas ou opções; menos é mais.
- Cada ecrã baseia-se em softwares de referência; dizer sempre em quais.
- Homogeneidade em todo o OS (na mesma secção e entre secções): a mesma coisa usa sempre a mesma peça única. Peças já decididas:
  separadores sublinhados (`components/page-tabs.tsx`); cabeçalho com percurso (`components/page-header.tsx`);
  botões (`components/button.tsx`); numa lista, botões da mesma largura e alinhados; janelas de tamanho fixo;
  "Back" e "Next" juntos à esquerda, por extenso, botão final isolado à direita; ações que ainda não funcionam aparecem
  inativas; nada de textos de ajuda por baixo de campos ou botões.
- Se um pedido ou ecrã precisar de algo diferente da base: PARAR e perguntar ao Manel se quer mudar a base para todo o OS.
  Nunca criar uma variante só para um ecrã.
- Nunca apagar ficheiros; nunca pagar nada; palavras-passe e chaves mete-as o Manel.
- Os testes de `web/src/app/pieces.test.ts` garantem as peças únicas e bloqueiam a publicação se falharem.
- Depois de cada construção: fotografias de TODAS as páginas para o SharePoint "Backhouse OS", em
  Project › Screenshots › AAAA-MM-DD.
- Tipos de contrato: os três de origem e "+ Add contract type" no fim da própria lista (sem página própria). (11/12/2026)
- O convite reenvia-se só na linha "Invitation" de "Login and security". (11/12/2026)
- Permissões de uma pessoa: separador "Permissions" na página dela, igual ao dos Roles, com o que difere da função assinalado (modelo Toast e 7shifts). (11/12/2026)
- Diferenças só de aspeto (ícones, tamanhos, contornos, textos de botões): não perguntar; usar o que vem por defeito no shadcn/ui, igual em todo o OS. Só perguntar quando a diferença muda o funcionamento. (12/12/2026)
- Por agora tudo simples: opções repetidas, ou que só levam a um sítio já à vista, saem sem perguntar. Só perguntar quando tirar uma coisa elimina uma função real. (12/12/2026)
- Páginas de entrada (Sign in, Password, Invitation) em cartão (`components/entry-card.tsx`). (12/12/2026)
- Janelas: dois tamanhos fixos, pequeno e grande (`components/window.tsx`); confirmações sempre numa janela do OS (`components/confirm.tsx`), nunca na do browser. (12/12/2026)
- Menu de ações: um só ícone (⋯) e uma só posição, no fim da linha (`components/actions-button.tsx`). Botão de gravar: sempre "Save". (12/12/2026)
- Listas: sempre com caixa e contorno, na largura toda (`components/table.tsx`, `components/list.tsx`). (12/12/2026)
- Páginas de detalhe: cabeçalho "[secção] › [nome ⌄]"; a secção volta à lista, o nome abre a lista para saltar; sem níveis intermédios. (12/12/2026)
- Inventário: `docs/inventory.md` tem uma linha por ecrã e por função (botões, separadores, menus, janelas, ações): o que faz e onde está. Atualiza-se em cada trabalho. Quando uma opção sai, escreve-se onde a função continua; nenhuma função desaparece sem ficar escrito. (12/12/2026)
- Código limpo: uma área só fica fechada sem pontas soltas (opções repetidas, botões sem função, coisas por decidir, código morto, peças duplicadas). O que deixa de se usar vai para `_apagar/`. Antes de dizer que uma área está fechada, revisão do código por um revisor independente (agente novo, que não escreveu o código) e correção do que ele encontrar. Só se passa à área seguinte com a anterior fechada. (12/12/2026)
- Princípio do OS, em TODO o software (12/12/2026): Fase 1 "raw" = todas as funcionalidades presentes, na versão simples do shadcn, código limpo e estruturado, sem pontas soltas; Fase 2 = design, sobre uma tela branca sem nada por resolver. Nenhuma função se perde: tudo o que existe está em `docs/inventory.md`, com o sítio onde está e o estado (`feito` · `à espera: motivo` · `ponta solta: motivo` · `sai na troca`).
- Mapa do software (12/12/2026): `/app/map`, só para o Manel (tabela `gioco.platform_owners`), fora de qualquer menu; gerado do inventário em cada publicação (`web/src/lib/inventory.ts`, chamado pelo `vite.config.ts`). Uma linha do inventário sem estado válido bloqueia a publicação.
- Estrutura do `web/src` (sempre esta; nomes de ficheiros em inglês, minúsculas com hífen) (12/12/2026):
  `config/areas.json` — cada área e os seus endereços; cada endereço pertence a uma só área;
  `pages/<endereço>.tsx` — um ficheiro por endereço de `config/routes.json`, com o mesmo nome (`palavra-passe` → `password.tsx`);
  `areas/<área>/` — a mesma organização em todas: `<área>.test.tsx` (os testes da área) e as partes que só essa área usa (ex.: `areas/organization/add-person.tsx`). Só as páginas e ficheiros dessa área as importam;
  `components/<peça>.tsx` — as peças comuns, usadas por mais de uma área ou únicas em todo o OS (cabeçalho, separadores, botões, janela, confirmação, menu ⋯, lista, tabela, filtro, colunas, cartão de entrada, estados, campo de formulário, palavra-passe…); uma peça que passa a servir duas áreas muda-se para aqui;
  `components/ui/` — o shadcn/ui tal como vem. Quando há peça comum para uma base (separadores, botões, janela, tabela), só essa peça a usa; as outras bases (campo, lista de escolha, menu…) usam-se diretamente;
  `lib/<assunto>.ts` — dados e regras sem ecrã (leituras e escritas no Supabase, cálculos, o leitor do inventário);
  `app/` — o esqueleto (endereços, menu, acessos), os testes da moldura (`app.test.tsx`), das peças (`pieces.test.ts`) e o Supabase de ensaio dos testes (`test-kit.tsx`, `test-setup.ts`);
  `i18n/en.ts` e `pt.ts` — textos, chaves `<ecrã-ou-área>.<coisa>`; `theme/tokens.css` — cores e letras.
- Código limpo, com critérios que se medem; `npm run check` (em `web/`) corre-os todos e a publicação falha se algum falhar (12/12/2026):
  1. Estrutura fixa: `pieces.test.ts` confirma pastas, nomes, uma página por endereço, cada endereço numa área, cada área com a sua pasta e os seus testes, e as partes de uma área usadas só por ela.
  2. Zero código não usado: `knip` (`npm run unused`) — ficheiros, exportações, dependências.
  3. Zero erros de tipos (`tsc -b`, na montagem) e zero avisos do verificador (`eslint --max-warnings 0`).
  4. Zero peças duplicadas: `pieces.test.ts` confirma que cada peça comum é a única a usar a sua base e que todas as peças comuns são usadas.
  5. Cada área tem os seus testes: `areas/<área>/<área>.test.tsx`.
- Revisão independente com rasto (12/12/2026): para fechar uma área, um agente novo (que não escreveu o código) lê o código e o ecrã contra o CLAUDE.md e o inventário, confirma que o inventário corresponde ao código, e escreve `docs/reviews/<área>-<AAAA-MM-DD>.md`. Corrige-se o que ele encontrar e ele confirma no mesmo relatório.
- Auditor independente automático (12/12/2026): depois de CADA publicação (push do ramo `supabase-migracao`) corre sozinho,
  em segundo plano e sem bloquear o trabalho, um agente novo que só lê código e site e revê o OS INTEIRO contra este
  ficheiro e o `docs/inventory.md` (homogeneidade, opções repetidas, pontas soltas, funções perdidas, código morto ou
  duplicado, inventário igual ao código). Instruções: `scripts/auditor-prompt.md`; gatilho: `scripts/auditor-hook.sh`,
  ligado em `.claude/settings.json` (local). Escreve `docs/audits/open.md` (uma linha por correção: o quê, onde, regra;
  aparece a vermelho no mapa) e `docs/audits/<data-hora>.md`. Só o auditor mexe em `docs/audits/`: é ele que confirma e
  tira o que ficou resolvido. No INÍCIO de cada trabalho novo corrige-se primeiro o que está em `docs/audits/open.md`.
  O relatório final ao Manel leva uma linha: "Auditor: sem correções em aberto" ou quantas estão em aberto.

# GIOCO OS — contexto para o Claude Code

## O projecto
Sistema de gestão interno da GIOCO, uma focacciaria italiana de balcão em Lisboa (Rua de São Bento 154). Stack: HTML puro + Firebase Realtime Database, alojado em GitHub Pages.

- **Repo:** github.com/eatgioco/eatgioco.github.io (PÚBLICO)
- **Site:** https://eatgioco.github.io/
- **Firebase RTDB:** https://gioco-fornecedores-default-rtdb.europe-west1.firebasedatabase.app
- **Firebase modo de teste** — sem autenticação activa. Firebase Auth adiado.

## Identidade visual
- Fundo: `#F5F2EC` | Vermelho: `#D91124` | Preto: `#141414`
- Fontes: Space Mono (títulos/labels) + Inter (texto corrido)
- Header vermelho com `● GIOCO®`, botão `🏠 Home` em todas as páginas internas
- **Shell desktop-first.** O shell é desenhado para o computador: `.page` SEM `max-width`
  (desde Set/2026 o conteúdo usa a largura toda, com 32px de margem lateral; o limite de
  leitura vive no elemento — `.table-panel` a 1440px e os `max-width` próprios das páginas —
  e as grelhas de cartões usam `repeat(auto-fill, minmax(…))` para ganhar colunas em vez de
  esticar), sidebar lateral, e a maioria das páginas com `<meta name="viewport" content="width=1200">`
  (no telemóvel aparecem reduzidas, não reorganizadas). **Páginas com uso móvel real podem usar
  um único `@media (max-width:768px)` próprio**, documentado aqui com a justificação — o limite
  é de LARGURA de viewport, escolhido por página, e quando o JS também depende dele lê o MESMO
  número de um `matchMedia` (os dois mudam juntos). Fora disso continua a valer o critério do
  hover (`shell-mobile`/`shell-touch`, abaixo) e o `@media print`. Páginas que hoje têm
  `@media` de largura próprio:
  · `calendario.html` — `@media (max-width:767px)`: ao telemóvel segue o esqueleto do Outlook
    mobile (Agenda / Dia / Mês, bottom sheets); um calendário não se reorganiza só com
    `shell-touch`. Detalhe na linha da tabela abaixo.
  · `social.html` — `@media (max-width:700px)` (+ um `(max-width:360px)` de ajuste fino), o
    mesmo limite de `MQ_MOBILE` no JS: filtros atrás de botão, Mês em pontos com painel do dia.
  · `loja-sao-bento.html` — `@media (min-width:900px)` para o `.topo-grid` e a grelha semanal
    (limite de viewport, porque o PC da loja a 150 % de escala dava ~950px), mais dois
    `(max-width:700px)`/`(max-width:480px)` das secções antigas.
  · `compras.html` — um `@media (max-width:640px)` das abas.
  · `dashboard.html` — `@media (max-width:768px)` (Set/2026, spec do Manel): uma coluna e
    barra inferior fixa só nesta página; acima disso é o shell normal com sidebar.
- **Páginas de `device-width` e o menu ao toque.** `equipa.html` (grelha de
  turnos), `contagens.html` e `tesouraria.html` usam
  `<meta name="viewport" content="width=device-width, initial-scale=1">` porque são usadas
  ao telemóvel. Adaptam-se sem `@media` próprios: `overflow-x:auto` + coluna sticky e
  grelhas `minmax(min(Xpx,100%),1fr)`.
  O menu ao toque é do shell e é **opt-in**: o `gioco-shell.css` tem um
  `@media (hover: none)` inteiro prefixado por `body.shell-mobile`, e o `gioco-shell.js` tem
  o `giocoToggleMenu()`. Uma página adere com três coisas: `<body class="shell-mobile">`,
  `<div class="nav-overlay" id="navOverlay"></div>` e `onclick="giocoToggleMenu()"` no
  `#sidebarPinBtn`. Aí a sidebar deixa de ser lateral e passa a barra fixa no fundo, e o
  `#sidebarPinBtn` abre um painel para cima em vez de fixar a barra fechada — ao toque não
  há hover, e os itens do menu são `<a>`, por isso tocar neles navegava em vez de abrir.
  O critério é a existência de hover, **nunca a largura** — e é por isso que tem de ser
  opt-in: sem a classe, uma página desktop-only (`width=1200`) aberta no telemóvel ficava
  com uma barra de 52px desenhada a 1200px e reduzida a zoom out, inutilizável.
  Aderem hoje: `equipa.html`, `horario.html` (Nov/2026: a equipa altera o horário ao
  telemóvel), `contagens.html`, `tesouraria.html`, `gestao.html`,
  `caixa.html` (desde Set/2026: fotografar o talão no Devolver Troco),
  `custos.html` (desde Set/2026: a vista Analisar consultada ao telemóvel),
  `loja-sao-bento.html` (desde 1 Set/2026: no computador da loja, que tem rato,
  nada muda — o critério é o hover), `centro-de-controlo.html` (desde Set/2026:
  câmaras, controlo do A/C e música a partir do telemóvel) e `calendario.html`
  (desde Set/2026: agenda ao telemóvel — ver a excepção logo a seguir).
  **Classe `shell-touch`.** O `gioco-shell.js` (`initShellTouch`) põe
  `body.shell-touch` quando o body tem `shell-mobile` E `matchMedia('(hover: none)')`
  casa; caso contrário tira-a. Corre no arranque do shell e volta a correr no
  `change` do matchMedia (iPad com rato ligado/desligado). É opt-in como o resto
  (sem `shell-mobile` não faz nada) e o critério é o hover, nunca a largura. Serve
  para uma página **reorganizar o layout** (grelha em coluna única, `order` de
  cartões, alvos de toque maiores) com regras `body.shell-touch …` no seu
  `<style>`, sem escrever `@media` próprios — que continuam a viver só no shell.
  Com rato a classe não existe e o layout desktop fica intacto.
- **`calendario.html` ao telemóvel** (Set/2026; 2.ª versão — a 1.ª, com pontos coloridos nas
  células do mês, foi rejeitada por não se ler o que há em cada dia). Um calendário não se reorganiza só com `shell-touch`: ao telemóvel segue o esqueleto de navegação do Outlook mobile, com o design system GIOCO (2.ª versão, Set/2026 — a 1.ª, com pontos coloridos nas células do mês, foi rejeitada por não se ler o que há em cada dia). Tudo vive num só bloco `@media (max-width: 767px)` no fim do `<style>` da página, e **só nesse bloco** — o `gioco-shell.css` e o `gioco-eventos.css` não foram tocados. Regras: o limite é de LARGURA (767px) e o JS lê o MESMO limite do `matchMedia('(max-width: 767px)')` a cada chamada de `ehMobile()` (constante `MQ_MOBILE`, sem o número repetido em mais lado nenhum) e volta a desenhar no `change` (rotação do ecrã) — os dois têm de mudar juntos; acima de 768px a página é byte a byte o que era (verificado com diff de píxeis das três vistas, do painel lateral e do modal); as peças de telemóvel (`.mob-bar`, `.mob-bg`, `.mob-sheet`, `.fab`, `.cal-camadas-btn`) nascem `display:none` fora da media query, para nunca aparecerem em desktop por descuido. O que existe abaixo de 768px: a `.cal-bar`, a legenda e a vista Semana desaparecem; o cabeçalho é uma **cópia estrutural do Outlook mobile** (`.mob-bar`, sticky): linha 1 = mês + ano com chevron (toca para abrir/fechar o mês), ícone de camadas, ícone de vistas (abre um menu curto Agenda / Dia / Mês com visto na activa — não há segmented control) e Hoje; linha 2 = iniciais dos dias. Nas vistas Agenda e Dia segue-se a faixa com os 7 dias da semana de `dataRef` (hoje = círculo cheio `--red`; seleccionado = contorno `--ink`; pontinho quando o dia tem itens — só na faixa, nunca nas células do mês) e o puxador fino. A faixa e a grelha do mês são o MESMO componente em dois estados, nunca os dois ao mesmo tempo: arrastar o puxador/faixa para baixo abre o mês (= `setVista('mes')`), arrastar as iniciais ou a grelha para cima volta à vista anterior (`vistaAntesMes`); na vista Mês não há faixa nem puxador. `vistaEfetiva()` traduz a vista guardada na guardada. A **Agenda** (por omissão ao telemóvel) é uma lista contínua a partir de `dataRef` só com os dias que têm itens, cabeçalhos sticky, linhas do MESMO `itemDiaHtml()`/`pagDiaHtml()` em modo `{agenda:true}` (hora + duração, ponto de 8px da camada, título, segunda linha), a crescer 30 dias de cada vez com um IntersectionObserver (tecto 366; `datasVisiveis()` é a única definição do intervalo, partilhada pela fonte de pagamentos e pela camada Outlook). O **Mês** é a grelha do Outlook: sem cartões nem margens, só linhas de 1px `--line`, exactamente as semanas que o mês ocupa (5 ou 6, `--nlinhas`), a encher a altura que sobra do ecrã (`ajustarAlturaMes()`), "1 Set" no dia 1, coluna do dia seleccionado com fundo subtil de alto a baixo, chips de altura fixa (16px) numa linha com ellipsis — os que não cabem por inteiro na célula ficam `.escondido` pelo JS, nunca cortados, e NÃO há "+N"; o **Dia** é a grelha horária numa coluna, a abrir 1 h antes da hora actual em hoje. O painel do dia abre em bottom sheet (`renderPainelDia()` tal e qual), os `giocoModal` passam a ecrã inteiro e o `#calCamadas` (os toggles das camadas) é MOVIDO para o `<body>` ao abrir como folha e devolvido à barra ao fechar: são os mesmos elementos e os mesmos handlers, mas o `.cal-bar` é `.glass-light` (backdrop-filter) e prende lá dentro qualquer `position:fixed` filho. Os toques nos dias da faixa resolvem-se no `pointerup` (com o ponteiro capturado, o `click` é retargetado para a faixa e o botão do dia nunca era encontrado); o `click` fica só para o teclado. Nenhuma leitura ou escrita no Firebase mudou. 
## Ficheiros do repositório

| Ficheiro | Módulo | Audiência |
|---|---|---|
| `index.html` | Home / menu do OS | Equipa |
| `compras.html` | Base de dados de fornecedores + encomendas + ingredientes (abas "Por fornecedor" / "Por ingrediente" / "Encomenda sugerida") | Equipa |
| `pagamentos.html` | Ciclo de pedidos de pagamento (numeração N/MM/AA, anulação) | Equipa |
| `caixa.html` | Movimentos de dinheiro físico. Layout (Set/2026): resumo no topo ("Saldo hoje" e "Por acertar" — o Manel usa estes textos como indicador, não mudar) → **ferramenta de caixa** em duas colunas (registo à esquerda; "Por devolver troco" à direita, com TODOS os movimentos `aberto` sem filtro de data, ordem cronológica, e o único sítio onde vive o botão "↩ Devolver Troco") → **listagem completa** a toda a largura (filtros Hoje/7 dias/Mês/Tudo + motivos, mais "Sem fatura (declarado)" e "Troco não conferiu"; os `aberto` aparecem com badge "Por acertar" mas sem botão). **Histórico com profundidade** (Set/2026): a listagem é ESTRITAMENTE só leitura — não escreve uma única vez, em nó nenhum. Toggle segmentado no topo, acima dos filtros de sempre: **Tudo** (por omissão; movimentos de `caixaMovimentos` E contagens de `caixaContagens` entrelaçados por ordem cronológica) e **Só contagens** (só as contagens; o dropdown de motivos desaparece, que não se aplica). Nos dois modos a lista é **agrupada por dia**, com rótulos "Hoje" / "Ontem" / dd/mm/aaaa — a chave do dia é a data LOCAL (`dayKeyLocal`), nunca a fatia UTC do ISO, senão os movimentos da noite mudavam de grupo. Cada contagem é uma linha `.mov-row.contagem` que expande in-line ao clicar **no cabeçalho** (`.contagem-cabecalho`, nunca a linha toda: com o detalhe aberto, um clique a meio caía dentro do detalhe e não fechava nada) e mostra o desdobramento por denominação, autor + data/hora, o "Porquê?" da diferença, as notas, e a **diferença face ao esperado**: verde se positiva, vermelha se negativa, neutra se 0. `esperado` e `diferenca` são lidos TAL COMO FORAM GRAVADOS no momento da contagem (é lá que vive a comparação com a contagem anterior + os movimentos entre as duas) — a UI NUNCA os recalcula. A contagem mais antiga do nó não tem `esperado` (o `diferenca` dela ficou gravado como `total − 0`, que não quer dizer nada): mostra sempre **"—"**, nunca um número. O filtro **Mês** é um dropdown gerado a partir dos meses que TÊM registos (união de `caixaMovimentos` + `caixaContagens`), mais "Todos os meses"; nada é injectado à força — um mês sem registos nunca aparece — e por omissão fica o mês mais recente com registos. Sem registo nenhum o dropdown fica desactivado ("Sem registos") e a lista mostra o estado vazio. Um registo com `dataHora` em falta, não-string ou impossível de parsear (`null`, `0`, `'ontem'`, `'2026-13-45T…'`) NUNCA inventa uma data nem imprime NaN: fica de fora de Hoje/7 dias/Mês, e aparece só em "Tudo" e em "Todos os meses", num grupo **"Sem data"** no fim da lista (`dataHoraValida()`; o `formatHora`/`formatDataHora` devolvem "—"). ATENÇÃO: o `gioco-caixa.js` ignora `dataHora` vazia mas NÃO uma inválida-mas-truthy — uma contagem assim tornar-se-ia a âncora do saldo vivo, aqui e no cartão do dashboard. **Saldo corrente e símbolo por linha** (Set/2026): cada linha da listagem mostra, por baixo do valor e alinhada à direita (`.mov-saldo`, classe `.num`, menor e mais clara para não competir com o valor do movimento), o **saldo da caixa nesse momento** — ancorado SEMPRE na contagem mais recente que precede a linha, mais os movimentos entre essa contagem e ela, inclusive. A fórmula por movimento é IDÊNTICA à do `gioco-caixa.js` (entrada `+valor`; saída `acertado` `−(valor − valorDevolvido)`; qualquer outra saída `−valor`): o `calcularSaldosPorLinha()` replica-a só porque o `saldoVivoCaixa()` devolve o saldo de AGORA e não o valor histórico linha a linha — se uma mudar, mudam as duas. Numa linha de contagem o saldo É o total contado, que já é o número grande da própria linha: não se repete por baixo. Sem base de cálculo mostra **"—"**, nunca 0 — linhas anteriores à primeira contagem do nó (não há ponto de partida, e não se assume nenhum) e todo o grupo "Sem data", que também não entra no acumulado de mais nenhuma linha (o encadeamento usa a mesma `dataHoraValida()` dos filtros). O saldo da linha mais recente coincide ao cêntimo com o card "Caixa" — é a verificação obrigatória sempre que se mexer nisto. **Três tipos representados, três símbolos**, todos do sprite local do `gioco-shell.js` (zero CDN), à esquerda da etiqueta e NUNCA a única forma de distinguir o tipo (o texto SAÍDA / ENTRADA / CONTAGEM mantém-se): SAÍDA `i-arrow-down` em `--red-ink` e ENTRADA `i-arrow-up` em `--green` (as mesmas cores já dadas aos valores negativos/positivos), CONTAGEM `i-clipboard-check` em `--muted` — de outra natureza de propósito, porque é um evento de verificação e não uma transação. ATENÇÃO: `caixaMovimentos` recebe registos `tipo:'entrada'` por DOIS caminhos de UI vivos — o formulário "Registar movimento" (botão `+ Entrada`; motivos Devolução de depósito bancário / Troco de compra/saída / Reforço de caixa / Outro) e o "Devolver à caixa" da secção Cofre (motivo `Entrada do cofre`). NUNCA assumir que a caixa só tem saídas. Em saídas Compra / Pagamento a fornecedor o registo pergunta "Vai haver troco?" (obrigatório): Não → fechado logo (`temTroco:false`, `estado:'acertado'`, `valorDevolvido:0`); Sim → `aberto` até ao Devolver Troco, que exige fatura carregada (lida via `gioco-faturas.js`, foto arquivada em `caixaFaturasArquivo/{id}`) OU a declaração "Declaro que não tenho fatura deste movimento", e depois o valor devolvido (pré-preenchido com `valor − fatura.montante`; diferença > 0,05 € só avisa). **Valor devolvido** (Set/2026): campo `data-valor` do shell (aceita "4,50" e "4.50", ver `gioco-shell.js`); vazio, texto inválido e **0 são bloqueados** com aviso inline — um troco a zero não se grava por omissão; a ÚNICA excepção é a fatura lida dar troco esperado exactamente 0 (gastou-se tudo), aí o 0 pré-preenchido é o valor conferido. A leitura falhada grava `ocrErro` no movimento (ver o nó) e mostra uma de três mensagens conforme a causa. Depósito bancário e Outro fecham na criação (`semAcerto`), sem pergunta. Usada ao telemóvel para fotografar o talão: viewport `device-width` + opt-in `shell-mobile`. Entrada **Devolução de depósito bancário** (detalhe livre opcional): nasce por alocar (`depositoOrigemId:null`, `alocadoEm:null`) — a caixa não pergunta nem mostra a que levantamento pertence, e nunca expõe estado bancário (`depositado`/`depositadoEm`/`movimentoContaRef`); alocar é só no `mrn-dashboard.html`. Nas saídas de Depósito bancário com `devolvidoDeposito > 0` mostra "Devolvido à caixa X · Depositado Y"; a linha de troco ("Devolvido … · Gasto real") é só de Compra/Pagamento. Escreve só `push()` em `caixaMovimentos` e `update()` por caminho em `caixaMovimentos/{id}` — nunca remove. **Secção Cofre** (Set/2026, ver nó `cofreMovimentos`): saída "Transferência para o cofre" (semAcerto) grava a saída na caixa como qualquer outra e, a seguir, a entrada par em `cofreMovimentos` com o mesmo `transferenciaId`; se o segundo push falhar, alerta explícito sem tentar desfazer nada. Secção própria com saldo do cofre em destaque (CUMULATIVO, nunca só do dia), lista dos movimentos dos últimos 30 dias e formulário in-page "Retirar do cofre" (Depósito bancário | Devolver à caixa — cria o par com entrada em `caixaMovimentos` | Outro); valor limitado ao saldo do cofre. A caixa.html NUNCA lê nem mostra `depositado`/`depositadoEm`/`movimentoContaRef`, nem para `caixaMovimentos` nem para `cofreMovimentos` — esse estado é exclusivo do `mrn-dashboard.html`. **Saldos vivos + Contar caixa** (Set/2026): dois cards no topo, antes do resumo "Saldo hoje" — **Caixa** mostra `saldoVivoCaixa()` (ver nó `caixaContagens`), ancorado na última contagem física confirmada e por isso nunca reseta à meia-noite (ao contrário do "Saldo hoje"), com "Última contagem: dd/mm HH:mm · pessoa" por baixo; sem contagem nenhuma mostra "Sem contagem registada" e o botão fica "Fazer primeira contagem" em destaque. **Cofre** é leitura defensiva de `cofreMovimentos` (o nó pode ainda não existir neste Firebase — só leitura, nunca escreve): `val() === null` na primeira leitura é estado válido, não erro, e mostra "A aguardar módulo do cofre" em vez de 0,00 €. O botão "Contar caixa" abre um painel inline (mesmo padrão do Devolver Troco) com a grelha de denominações (notas depois moedas, chip SVG cor+valor — nunca reprodução realista de numerário), input de quantidade por linha, subtotal e total ao vivo; diferença = total − saldoVivoCaixa() SEM tolerância nenhuma (mesmo 0,01 €), a verde só se for exactamente 0. Diferença ≠ 0 exige um "Porquê?" de texto livre (sem dropdown) antes de "Guardar contagem" destrancar; diferença 0 grava logo. Escreve só `push()` em `caixaContagens` — nunca update()/remove() depois de criado | Equipa |
| `loja-sao-bento.html` | Planta, checklists abertura/fecho, temperaturas HACCP, pedidos da loja e **Faltas** (Set/2026, ver nós `faltas` e `faltasMapa`): card "O que falta" no topo (acabou primeiro, badge vermelho; a acabar, badge amarelo; quem + "há 9h"; linha "Afeta:" com os produtos derivados; secção "Produtos esgotados" = produtos marcados + derivados só dos ingredientes que ACABARAM, sem duplicados), formulário compacto (Ingrediente/Produto, autocomplete de `ingredientes/` não arquivados ou dos produtos distintos de `vendasDiario/` dos últimos 60 dias — lê só os meses precisos com `once`; texto fora da lista fica `refId:null`; "Quem regista" guardado em `localStorage 'faltas.registadoPor'`), `<details>` "Mapa de faltas" e "Histórico" (resolvidas nos últimos 30 dias) no fundo. A derivação "Afeta:" é a união do `faltasMapa` (manual) com a explosão da ficha técnica via `mapaProdutosReceitas` + `gioco-consumo.js` (carregado só para isto) quando esse mapa tem dados — nunca escreve nada a partir dela. Só uma coluna, alvos ≥ 44px, sem `split-grid` (a 375px a coluna fixa de 380px das secções antigas transborda; as novas não a usam). **Topo em duas colunas** (Set/2026, revisto 13 Set): "O que falta" e "Compras físicas" vivem no `.topo-grid`, um `display:grid` com `minmax(0,2fr) minmax(0,3fr)` dentro de UM `@media (min-width:900px)` e uma coluna `minmax(0,1fr)` abaixo (empilhadas na ordem de sempre). Tem `@media` próprio (ver a regra "shell desktop-first" na secção de identidade visual) e a justificação é esta: a 1.ª versão usava o truque do flex `flex-basis: calc((1000px − 100%) × 999)` para não ter `@media`, mas esse limite é medido sobre a largura do CONTENTOR — com a sidebar (104px) e o padding do shell, o PC da loja com escala do Windows a 150 % (~950px CSS de viewport) dava um `.topo-grid` de ~800px e ficava SEMPRE numa coluna, apesar de o ecrã ser largo. Um layout que não funciona é pior do que uma excepção à regra. O limite de 900px é de VIEWPORT, e nesse `@media` vivem só esta regra e, desde 14 Set/2026, a grelha semanal do card "Esta semana na loja" (abaixo) — nada mais da página muda com a largura. Os controlos de cada falta (`.falta-acoes`) ficam POR BAIXO do conteúdo da linha, nunca à direita: Resolvido (principal) · Comprar (contorno) · Anular (texto, secundário). **Botão Comprar** (só faltas `tipo:'ingrediente'`, nunca produto): handoff para a `compras.html` pelo rascunho que ela já tem, `carrinho/{ingredienteId}` — com `refId` de um ingrediente vivo faz `once()` + `update()` nesse registo (qtd 1 se não estava pendente; se já estava, mantém a qtd; `encomendado:false`) e abre `compras.html?origem=falta&faltaId=…&ingrediente=…`, que aí abre a FICHA DE LEITURA na aba "Por ingrediente" (`openIngSheet`, com "Comprar agora" e o fornecedor resolvido — não o modal de edição da gestao.html); texto livre (`refId:null`) ou ingrediente arquivado → nada no carrinho, `compras.html?origem=falta&faltaId=…&pesquisa=nome` põe o nome na pesquisa da mesma aba. Nos dois casos a falta ganha `enviadoParaCompras:true` + `enviadoParaComprasEm` (indicador "enviado para compras" na linha) e CONTINUA ativa — só "Resolvido" a fecha, quando a mercadoria chegar. **Esta semana na loja** (Set/2026, a seguir ao `.topo-grid`, SÓ LEITURA de `eventos/`): carrega o `gioco-eventos.js` só pela normalização (`EV.normalizar`, que já devolve `null` aos anulados) e mostra APENAS os eventos com o sub-objeto `comunicado`, da semana VISÍVEL (segunda a domingo, datas locais; abre sempre na corrente), ordenados por hora — dias passados esbatidos (`.passado`), hoje destacado (`.hoje`), estado vazio "Nada marcado para esta semana.". **Vista de calendário semanal** (14 Set/2026): a partir de 900px de viewport (no MESMO `@media` do `.topo-grid`) o card é uma grelha de 7 colunas segunda a domingo (`.semana-grelha`/`.semana-col`, cabeçalho = dia abreviado + número, colunas sempre visíveis mesmo vazias, altura mínima igual e scroll INTERNO por coluna para o card não crescer sem limite) com chips SEMPRE compactos (`.semana-chip`: hora ou "dia inteiro" | badge | título a 2 linhas com reticências, e um ponto vermelho `.semana-chip-acao` sem texto quando o comunicado tem `acao`; dia inteiro no topo). O chip NUNCA expande in-place (revisto 14 Set/2026: numa coluna de ~200px o texto ficava ilegível) — clicar abre o **modal de detalhe** no `giocoModal` do shell (`modalHtml(ev)`, lido de `porId{}`, a última lista normalizada desenhada), SÓ leitura, ~560px, sem um único botão de escrita: título · data e hora · badge · quem/pessoas · "Fazer:" ação (`.semana-modal-acao`, o bloco mais visível, contorno `--red`) · detalhe (`pre-line`) · nas visitas handle, "Oferta:", "Pede-se:", "Recebe:"; fecha por ×, clique fora e Escape (tudo do shell). Abaixo de 900px a grelha nasce `display:none` e fica a lista empilhada por dia de sempre (`#semanaLista`), com tudo inline (`detalhesHtml`) e SEM modal — lá o espaço chega e um modal só acrescentava um toque. **Navegação de semana**: ‹ › (`.semana-nav-btn`, sprite `i-chevron-left/right`) e "Hoje" (desactivado na corrente) mudam `deslocamento` (semanas a contar da corrente) nas duas vistas; o `<h2>` diz "Esta semana" só na corrente, "Semana" nas outras. O motor `gioco-eventos.js` NÃO tem render de semana (a vista Semana da `calendario.html` é uma grelha horária acoplada ao estado e ao modal de edição da página), por isso a loja tem este renderizador próprio, só de leitura. A categoria do evento (incluindo `loja`) NUNCA é critério. Cada linha: hora | badge do tipo | título | quem · handle · subtipo · pessoas | detalhe | "Fazer:" ação; nas visitas um bloco com **"Oferta:"** (`.semana-oferta`, o campo que evita dúvidas ao balcão — o mais visível da linha), "Pede-se:" e "Recebe:". Nenhum outro campo do evento aparece, e não há botão nenhum de editar/anular/concluir. Botão **Copiar semana** → copia a semana VISÍVEL (o cabeçalho leva as datas dessa semana) em texto simples para WhatsApp (`GIOCO · SB154 · semana de 14 a 20 set`, uma entrada por evento `QUA 16, 09h00 — ENTREGA · título · quem (handle) · subtipo · N pax` com as linhas indentadas de detalhe/Oferta/Pede-se/Recebe/Fazer; sem comunicados, "Nada marcado para esta semana."), com `navigator.clipboard` e recurso a `execCommand('copy')`, feedback "Copiado ✓" 2 s no botão. CSS `.semana-*` no padrão do `.faltas-card`; `window.__semanaTexto` exposto só para testes | Equipa |
| `centro-de-controlo.html` | Painel da loja (`?loja=sb154`): câmaras go2rtc, A/C, cartão **Música** (Sonos via `lojas/sb154/sonos`, no padrão do A/C desde Set/2026 —
essencial no cartão, resto no `giocoModal`; ver secção "Loja SB154 — música"), e o cartão **Consumo** ligado a `contasBancarias/{abanca,revolut}/movimentos` — € mensal/anual dos débitos de eletricidade (despesa de `classificacaoMovimentos`/`classificacaoRegras` a casar `/eletric|edp|ibelectra/i`, fallback `IBELECTRA`, mesma normalização da `resultados.html`; só leitura). kWh pendente de um futuro nó `consumoEnergia/{AAAA-MM}`. Cartão **Vendas hoje** ligado a `vendasDiario/{AAAA-MM}/{AAAA-MM-DD}/resumo` (lê só os nós dos dias precisos, `bruto` c/ IVA): mostra hoje se o nó existir (selo "Hoje"), senão o mesmo dia da semana a −7/−14/−21/−28 dias, o primeiro que exista (selo "Ref. …", neutro); sem nenhum, placeholder. Comparação = a N.ª ocorrência do mesmo dia da semana no mês anterior (N = posição do dia no seu mês; sem N.ª, a última), chave AAAA-MM derivada de cada data — só a variação % na linha, valor absoluto no title. Resumo do mês (Faturação/Ticket/Média por dia) de `vendas/{AAAA-MM}/resumo` do mês corrente, senão o anterior rotulado "(fechado)". Usa o mesmo `.cc-valor` do cartão Consumo. Por baixo de Média/dia, o acumulado do dia médio até à hora atual (`vendas/{AAAA-MM}/porHora` do mesmo mês; `giocoAcumuladoHoras`, cópia tal e qual da função pura do `vendas.html` — alterar as duas juntas; aproximação linear dentro da hora; refresca a cada 60 s da memória). Restantes cartões em placeholder. **Telemóvel** (Set/2026): viewport `device-width` + opt-in `shell-mobile`; com `body.shell-touch` (sem hover) a `.cc-grid` passa a coluna única, `.cc-col`/`.cc-fila` a `display:contents`, e os cartões ordenam-se por `order`: 1 Câmara `#cam` · 2 A/C `#acCard` · 3 Música `#musicaCard` · 4 Vendas hoje `.vh-card` · 5 Consumo `#consumoCard` · 6 HACCP `#haccpCard` · 7 Equipa `#equipaCard` · 8 Entradas `#entradasCard` · 9 Mensagens `#chatCard`. Critério: ligados a dados primeiro, placeholders "Em breve" no fim — ao ligar um cartão novo, subir a sua `order`. Com rato nada disto aplica | Equipa |
| `contagens.html` | Contagens físicas de stock por data, com navegação ao teclado e conversão de unidades | Equipa |
| `equipa.html` | Quatro separadores: Escala (turnos), Pessoas (registo de colaboradores; criar uma pessoa gera os compromissos de tesouraria dela), Recibos (importação de recibos de vencimento em PDF com pdf.js, conferência com 5 validações e histórico de custo por mês) e **Admissões** (Set/2026, ver nós `admissoes` e `admissoesTemplate`): checklist de entrada de uma pessoa nova, de antes do primeiro dia ao fim do primeiro mês. Cada visto, link ou nota é gravado NO MOMENTO numa folha própria — nunca acumulado em memória como nas checklists da loja, porque uma admissão dura semanas e é retomada em várias sessões. Os itens são copiados do template na criação, e editar o template não mexe nas admissões já abertas. Toda a criação passa por `window.criarAdmissao(pessoaId, pessoaNome, dataInicio, origem, candidaturaId)` — ponto único, preparado para um futuro funil de candidaturas (`origem:'candidatura'`). Item em atraso a vermelho só quando NÃO está feito (`--red-ink` no texto, `--red` na barra); links de ficheiro validados com `new URL()` + https: obrigatório; anular é uma flag, nunca `remove()` | Equipa |
| `horario.html` | **Horário semanal da equipa da loja** (Nov/2026, ver nó `horarioLoja`): a semana tipo em 7 grelhas (SEG a DOM, num SÓ cartão `.semana` separadas por risca fina e com UM só scroll horizontal para a semana — em cartões separados ficavam demasiado afastadas, Manel 10 Nov/2026) × 4 pessoas (Diego, Prabin, Alfredo, Rodrigo) × 12 células horárias (11h–22h, uma hora cada). Estados por célula 0 vazio · 1 trabalha (verde) · 2 pausa (P, amarelo) · 3 folga (F, rosa); células fechadas a preto (por omissão Seg/Ter/Qua às 16h e 22h, Qui 22h, Dom 22h — `FECHADO_DEFAULT` no código é só a SEMENTE; desde 10 Nov/2026 as horas fechadas vivem em `horarioLoja/atual/fechado` e editam-se no modo **«Horas fechadas»**: botão com `aria-pressed`, as células ficam tracejadas e tocar numa hora fecha-a ou abre-a nesse dia, para as 4 pessoas; fechar zera as células dessa hora e escreve `fechado/{d}` + as folhas `grid/d/s/k` no MESMO `update()`; fora do modo as células fechadas continuam não editáveis). Linha «Pessoas» por hora (1 vermelho · 2 verde claro · 3 verde escuro), coluna H por pessoa e dia, cartões de total semanal (Rodrigo marcado se ≠ 40h; qualquer um se > 45h). **Edição ao vivo**: cada toque alterna vazio → trabalha → pausa → vazio e escreve SÓ essa folha (`grid/d/s/k`) com `update()` + `atualizadoEm`; o botão **F** ao lado do nome escreve a linha do dia (folga inteira ou vazio); **Versões, topo tipo «ficheiro»** (11 Nov/2026, 2.ª versão no mesmo dia — a 1.ª, com os botões «Versões»/«Guardar versão» e a lista num modal, foi rejeitada pelo Manel como confusa e escondida): o cartão do topo tem à esquerda o NOME DA VERSÃO ABERTA em grande (`.fich-btn`, ícone `i-calendar` + chevron) com uma linha de estado por baixo (`#estado.fich-meta`: «Versão de 11 nov 2026 · tudo guardado» / «Alterações por guardar · gravado às HH:MM» a âmbar / «Sem versão guardada»), e à direita **Guardar** (grava grid+fechado+totais NA versão aberta com `update()` + `guardadoEm`; desactivado quando não há alterações; sem versão aberta chama o Guardar como), **Guardar como…** (`giocoModal` com o nome → `push()` em `horarioLoja/versoes/` de `{nome, criadoEm, grid, fechado, totais}` e `atual/versaoId` = a chave nova), um separador, Horas fechadas e Imprimir. Clicar no nome abre o **painel de versões** (`#verPanel`): lista mais recente primeiro, cada linha = nome · data hora · totais por pessoa, clicar na linha ABRE (confirm só quando a grelha atual tem alterações por guardar → `update()` de grid+fechado+versaoId em `atual`), ícones `i-pencil` (Renomear, `update({nome})`) e `i-trash-2` (Apagar = flag `apagadaEm`, nunca `remove()`; se era a aberta, `versaoId:null`), e no fundo «+ Guardar a grelha atual como nova versão». O painel é MOVIDO para o `body` no arranque e posicionado em `position:fixed` por baixo do botão (como o `#giocoNavFlyout`): dentro do cartão, o `backdrop-filter` do `.glass-light` cria um stacking context e os cartões seguintes tapavam-no; fecha com clique fora, Esc e scroll. A versão aberta É estado partilhado: `horarioLoja/atual/versaoId` (o «ficheiro aberto», igual em todos os dispositivos); «alterações por guardar» = grid/fechado diferentes dos dessa versão (comparação JSON no cliente). O cabeçalho da impressão leva o nome da versão (+ «(com alterações)»). A legenda das cores e a dica de uso vivem no FUNDO do cartão da grelha (`.legenda`, escondida na impressão), não no topo. «Imprimir» = `window.print()` com um `@media print` próprio (o mesmo truque de `visibility` + área absoluta da `loja-sao-bento.html`) que sai SÓ com as 7 grelhas — sem totais semanais, sem coluna H, sem «Nh de equipa», sem botões F e sem avisos (pedido do Manel, 10 Nov/2026: o papel na loja é para ver quem está a que horas); A4 ao alto, cores a literal claro para o tema escuro não ir para o papel, e as regras de tamanho prefixadas com `#printArea` para ganharem às de `body.shell-touch`. Tudo é lido com `on('value')` — a UI é sempre o reflexo do snapshot e nunca se escreve a partir do listener, por isso duas janelas (ou o Manel e o Alfredo em telemóveis diferentes) veem a mesma grelha ao segundo. **Pintura**: pointer events — com rato, carregar e arrastar pinta várias células com o estado da primeira; ao toque, um toque alterna a célula e arrastar continua a fazer scroll à grelha (não se rouba o gesto: ao telemóvel a grelha é mais larga do que o ecrã e o scroll horizontal é a forma de chegar às horas da noite). **Avisos de regras** (as do Manel, 10 Nov/2026): hora sem ninguém; hora sem Diego nem Prabin; Prabin sozinho; hora sem Alfredo nem Rodrigo; mais de 3 pessoas; 3 pessoas fora do pico (pico = 13h e 14h de Sex a Dom; à quinta nunca são precisas 3); Rodrigo ≠ 40h; alguém > 45h; pessoa com menos de 2 dias de folga (dia de folga = dia sem nenhuma hora a trabalhar; Manel, 11 Nov/2026). Cores dos estados em tokens locais `--h-*` com par `[data-theme="dark"]`, texto literal fixo por cima (padrão dos `.status.ok/.warn`). Uso móvel real: `device-width` + `shell-mobile`, sem `@media` próprio — `overflow-x:auto` + coluna sticky dos nomes, e `body.shell-touch` alarga as células a 38px e os botões a 44px | Equipa |
| `receitas.html` | Fichas técnicas: preparações e artigos, com custo calculado ao vivo e food cost | Equipa |
| `foodcost.html` | Duas secções independentes: (1) **mapa de produtos ZoneSoft → fichas técnicas**, sempre visível, alimentado pelos produtos distintos de `vendasDiario` nas últimas 4 semanas completas — a MESMA janela do painel "Encomenda sugerida" da `compras.html`, de que o mapa é pré-requisito — com sugestão automática, escolha manual, "Ignorar" e progresso "X de Y produtos tratados"; (2) **variância** de food cost: consumo teórico (vendas × ficha técnica) vs. real (contagem inicial + compras − contagem final), por período entre duas contagens fechadas. Só (2) depende das contagens: o estado vazio "ainda não há um período para comparar" está confinado a ela, e (1) continua utilizável com zero ou uma contagem | Equipa |
| `resultados.html` | P&L mensal **em ótica de caixa, valores com IVA** (decisão de 02/09/2026): receita = `vendas/{mes}/resumo.bruto` (o líquido fica informativo no drill-down); custos nos valores brutos das fontes, sem estimar nem deduzir IVA; entregas de IVA/impostos aparecem como saídas bancárias na reconciliação quando ocorrem. Rubricas: CMV (paymentRequests concluídos + saídas bancárias de fornecedores), Pessoal (linha única: recibos + TSU patronal via gioco-compromissos.js + sem recibo como estimativa), Fixos (sem pessoal/TSU). Reconciliação bancária movimento a movimento com "Não classificado" sempre visível. Exclusões reversíveis de linhas via `plAjustes/` (ver nós). Classificação de movimentos em DUAS dimensões: a rubrica do P&L e a despesa concreta ("Meta Ads", "EDP"), ambas aprendidas pelas mesmas regras; a despesa é metadado e nunca mexe em valores | Equipa |
| `custos.html` | **Nó canónico `custos/`** (Set/2026): fonte única dos custos, em ótica de COMPETÊNCIA (mês da data do documento, nunca do pagamento) e com IVA. Selector de mês, botão "Regenerar mês" (`CC.regenerar`), totais por rubrica + total do mês (sem `interno`), contador de porValidar em destaque, lista ordenada (porValidar primeiro, depois valor desc.) com filtros por rubrica e estado; cada porValidar deixa escolher rubrica/despesa e "Validar" (`CC.validar` — escreve só rubrica, despesa, validacao e atualizadoEm). O cartão CMV mostra a decomposição por despesa (Alimentar / Bebidas / Packaging, total à vista) e há filtro por despesa. Lê as fontes uma vez (`once`) e `custos/{mes}` com `on`. Toda a lógica vive no `gioco-custos-canonico.js`; a página só liga dados e desenha. NÃO cria regras em `classificacaoRegras` (fase seguinte). A `resultados.html` ainda não lê `custos/` — migração pendente. **Dois separadores** (Set/2026): **Analisar** (abre por omissão) e **Validar** (a vista descrita acima, intacta, mais um filtro por Entidade). Analisar é SÓ LEITURA — nunca regenera nem escreve (verificado com o shim: zero escritas): tabela rubrica → despesa → entidade (expansível) × os 6 meses até ao corrente, lidos de `custos/{mês}` com `on`, e `vendas/{mês}/resumo.bruto` com `once` (GrossTotal do SAF-T, COM IVA — a mesma base dos custos). Cada célula = € + % das vendas do mês; linhas de destaque Vendas · Total de custos · Prime cost (CMV + Pessoal) · Resultado (vendas − custos); Interno aparece "fora do total"; Sem rubrica só quando existe. O mês corrente é "em curso" (cinzento) e fica FORA da média; um mês sem `custos/{mês}` diz "não gerado" (nunca 0,00 €) e também fica fora. Média = Σ ÷ nº de meses fechados gerados, com a % = Σ custos ÷ Σ vendas desses meses. Barra de fiabilidade por mês = lido (documento+movimento) · orçamentado · por validar, em % do total (€ no hover); por validar tem precedência sobre a fonte. Aritmética em cêntimos inteiros, % com 1 casa arredondada meio-para-cima em inteiros. Clicar numa célula abre o Validar nesse mês com rubrica/despesa/entidade aplicadas (`filtroPendente` até a opção existir no select). Viewport `device-width` + opt-in `shell-mobile` desde Set/2026 (tabela com scroll interno e coluna das rubricas sticky; `body.shell-touch` estreita essa coluna e põe os KPIs do Validar a 2 colunas — sem `@media`). Testes: `scripts/testa-custos-analise.js` (Playwright + `testa-loja-app-shim.js`, relógio fixo em 2099, nunca toca no RTDB) | Equipa |
| `vendas.html` | Importador de SAF-T e análise de vendas. **DIA DE OPERAÇÃO** (Set/2026): cada documento conta para o dia em que o serviço abriu — tudo o que é fechado antes das `CORTE_DIA_OPERACAO_H` (5h, constante no topo do `<script>`) pertence ao DIA ANTERIOR. `diaOperacao({systemEntry, invoiceDate})` usa o SystemEntryDate (o fecho) e, sem ele, o InvoiceDate (que não traz hora e por isso nunca recua); a aritmética é de componentes via `Date.UTC` (`somaDias`), sem fusos nem hora de verão — 01/10 00:30 → 30/09 (muda o mês do nó), 01/01 → 31/12 do ano anterior, e 25/10 não é caso especial. É regra de GESTÃO e só vive dentro da OS: o ficheiro e a data fiscal (`diaFiscal`) não se alteram, e o histórico anterior a esta mudança fica como está (não foi migrado). Toda a agregação — `porDia`, `porDiaSemana`, semanas, homóloga — passa pelo dia de operação. **Horas**: `porHora` continua a ser a hora de relógio do fecho, mas a ORDEM é a do dia de operação (`horasOperacao()`/`posOperacao()`: 5h → 23h → 0h → 4h), por isso a madrugada aparece a seguir às 23h e não no princípio do dia; `giocoAcumuladoHoras` acumula nessa ordem (CÓPIA tal e qual no `centro-de-controlo.html` — alterar as duas juntas) e o corte de turnos do `giocoTurnos` compara POSIÇÕES, o que põe a madrugada no fim do 2.º turno. **Importação idempotente** (o coração disto): cada dia guarda `documentos/{nºdoc saneado}` = bruto (ver o nó `vendasDiario`), e `planearImportOperacao()` — PURA, sem Firebase nem DOM — decide por dia de operação X: com registo, o ficheiro que cobre X por inteiro (tem o dia fiscal X E o X+1) substitui, senão JUNTA só os documentos novos; sem registo (dados antigos, gravados pela data fiscal), o dia fiscal X dentro do ficheiro substitui, senão junta (a madrugada que nos dados antigos estava no dia seguinte, e por isso não duplica). Dias fora do ficheiro nunca são tocados. Reimportar o mesmo ficheiro não muda um cêntimo. **Resumo antes de gravar** (`#resumoCard`): dia a dia, total antes / total depois / acção / documentos reatribuídos, mais a verificação automática — a soma das variações tem de bater certo com o valor dos documentos novos para a OS menos o dos que deixam de contar (numa reimportação de dias já gravados pela data fiscal dá ZERO); falhando, a caixa fica vermelha e o botão de gravar trancado, com um escape explícito por checkbox para o caso legítimo de o ficheiro ter sido corrigido. NADA é escrito antes dessa confirmação — nem o catálogo. Na vista por dia, uma nota discreta diz «inclui X € fechados após a meia-noite (data fiscal DD/MM)». Testes: `scripts/testa-vendas-operacao.js` (Node; extrai as funções puras da página e corre-as com SAF-T sintéticos em memória, nunca toca no Firebase). **Desde Nov/2026 toda esta lógica vive em `gioco-saft.js`** (ver essa linha e a secção "Importação do SAF-T — uma só implementação"): a página carrega-o por `<script>`, lê o ficheiro escolhido e o estado do Firebase, mostra o resumo e aplica as escritas que `GiocoSaft.construirPayload()` devolve. As funções citadas acima (`diaOperacao`, `planearImportOperacao`, `payloadDoMes`, `CORTE_DIA_OPERACAO_H`…) são hoje só nomes (`var x = GiocoSaft.x;`) — a lógica altera-se no `gioco-saft.js`, nunca na página. O JSZip e o `DOMParser` saíram da página (o ZIP, o Windows-1252 e o XML são lidos pelo próprio `gioco-saft.js`) | Equipa |
| `vendas-v2.html` + `gioco-v2.css` | **REDESENHO "Material azul" da Vendas** (Nov/2026, fase 1 do redesenho; canvas aprovado pelo Manel). **PÁGINA ISOLADA**: fora da nav partilhada e de `GIOCO_NAV_*`, sem link a partir de nenhuma página, na lista de excepções do `verifica-shell.sh`; NÃO usa o `gioco-shell.css` (tokens próprios no `gioco-v2.css`: paleta Material 3 azul, claro e escuro) — usa só o `gioco-shell.js` para o sprite, o tema (`body[data-theme]` + `localStorage 'gioco-theme'`, o mesmo das outras páginas) e a lista `GIOCO_NAV_GRUPOS`, com que desenha a sua própria sidebar (sem `giocoNav()`). **Dados: exactamente as leituras da `vendas.html`** — `vendas/` uma vez ao abrir, `vendasDiario/{mês}/{dia}` só ao escolher um dia ou um dia da semana (cache em memória). **A importação do SAF-T é cópia byte a byte da `vendas.html`** (Firebase+auth+import, arrastar/pasta/ZoneSoft e os eventos; também as funções puras de turnos, acumulado por hora e top produtos) e usa o `gioco-saft.js`: grava só nos três caminhos-folha de sempre. **Ao mudar a importação na `vendas.html`, mudar também aqui** (o script de montagem copiou as linhas; não há ligação automática). Estrutura: um seletor de período único (mês inteiro, cada dia, "todas as <dia da semana>", outros meses, todos os meses) + "Importar SAF-T" (modal com o importador inteiro, incluindo migração, classificação, resumo, relatório e "Recarregar dados"); 4 KPIs com a homóloga em chip (abrem o painel Faturação); cartão do gráfico com Por dia / Por hora / Dia da semana / Semanas / **Por mês** (pedido do Manel, 16 Nov/2026: todos os meses lado a lado a partir dos resumos em memória, sem leitura nova; clicar numa barra abre o mês) × Barras / Tabela / Linha (+ Média/Total no Por hora) e "Como ler" com os textos longos; Turnos, Attach, Concentração, Mix, Meios de pagamento e **Top produtos** (os 5 primeiros por valor; decisão do Manel, 16 Nov/2026: é mais importante do que os Pares, que passaram para o rodapé "Mais análise") em cartões que abrem painéis laterais com tudo o que a `vendas.html` mostra; rodapé "Mais análise" (Pares de produtos, Ticket decomposto, FS vs FR, Ritmo do dia, Padrões). Regra do Manel: nada se perde — o que não está no ecrã está a um clique. Preferências de vista em `localStorage 'gioco.vendasV2.ui'` (nunca as chaves da `vendas.html`). Viewport `device-width`, empilha abaixo de 790px. 2.ª passagem (16 Nov/2026): as barras de "Por dia" e "Dia da semana" são botões que abrem esse dia / esse dia da semana (o mesmo caminho do seletor); no dia individual os KPIs comparam com o mesmo dia da semana anterior (sai do `porDia` em memória, sem leitura nova); o período fica no endereço (`#2026-11`, `#2026-11/d:2026-11-11`, `#2026-11/w:3`); esqueleto de carregamento e erro de leitura com "Tentar de novo" na própria página; com painel ou modal aberto o fundo fica `inert`; no telemóvel a sidebar empilha recolhida atrás do botão de menu. 3.ª passagem (16 Nov/2026, depois de o Manel comparar com a `vendas.html`: "há muita coisa boa no design atual que se perdeu"): o gráfico ganhou a vista **Lista** (barras horizontais com valor, talões, variação e nota NA LINHA — a um clique; a vista por omissão é **Barras** em todos os separadores, decisão do Manel); o bloco "agora" (até à hora atual, hora atual, % do dia) está sempre à vista no Por hora; os chips dos turnos têm talões e ticket; o **Top produtos é a tabela completa na página** (três vistas, ordenável, grupos que abrem — a mesma do painel); por baixo dos KPIs há uma linha com a base da comparação e a data da última importação; o título usa Antonio 700 em maiúsculas e os números 700, como no shell. A dica das barras tem no máximo três linhas (o quê · valor e talões · ticket médio). Depois (mesmo dia): a Lista fundiu-se na **Tabela** — uma só vista com rótulo, barra proporcional, colunas numéricas e linha de totais ("Lista e Tabela eram a mesma coisa"); as linhas de dia, dia da semana e mês são botões que abrem esse período. O bloco "agora" aparece SEMPRE, em todos os separadores e vistas (fora do Por hora reescreve-se sozinho a cada minuto, sem redesenhar a página). Regra aprendida: "a um clique" não serve para a leitura do dia a dia — o que se consulta sempre fica na linha. Fase 2 prevista: `hoje-v2.html` (só depois de o Manel aprovar esta) | Só Manel (teste) |
| `padroes.html` | Vendas × contexto externo, **só leitura** (fase b, Set/2026). Calendário do mês com o desvio de cada dia face ao **esperado** = mediana do `bruto` de D-7/D-14/D-21/D-28 em `vendas/{mes}/porDia` (mín. 2 valores; lê também o mês anterior); "Esperado vs. real" (linha 2 séries + colunas com |desvio|, negativos a vermelho porque `barrasVerticais` não desenha negativos); cruzamento por fator sobre todo o histórico (chuva, chuva no horário, tMax, feriado, ponte, férias; dia da semana em média de bruto, não desvio) com regra n ≥ 8; detalhe do dia de `vendasDiario/{mes}/{dia}` (só o nó do dia, cache de sessão) + `contextoDiario/{dia}`. Contexto lido por intervalo `orderByKey().startAt/endAt` por mês. Nunca escreve | Equipa |
| `social.html` | **Instagram** (Números e Posts — só leitura de `social/instagram/`, escrito pelo job `ig_sync.py`) e **calendário de conteúdo** (Set/2026, ver os nós `social/calendario/` e `social/config/`). Três vistas com chips, sobre os MESMOS dados, os mesmos filtros e as mesmas camadas — nunca uma vista com números próprios: **Mês** (grelha, tecto de 4 itens por dia e "+N" que expande, nunca scroll por célula), **Semana** (a vista de trabalho: grelha por LINHAS com goteira de rótulos à esquerda — a faixa horária escreve-se uma vez, não sete —, linha dos eventos da loja no topo e uma linha por faixa `sem hora · manhã · almoço · tarde · noite`) e **Lista** (tabela ordenável por qualquer coluna, um mês de uma vez: é a que substitui a folha de cálculo). Âncora ÚNICA das três (`ancora`, uma Date): Mês e Lista mostram o mês dela, Semana a semana dela, e mudar de vista mantém-se no mesmo sítio do tempo; ‹ › mudam mês ou semana conforme a vista. Vista persistida em `localStorage 'social.calendario.vista'`. **Quatro camadas por dia, SEMPRE nesta ordem**: eventos da loja (só leitura de `eventos/`, linha fina, não clicável) · slots por preencher (da grelha recorrente, clicáveis: criam a entrada já com canal, formato, pilar e hora) · entradas planeadas (as únicas que se editam e se arrastam) · posts publicados (só leitura de `social/instagram/posts/`, miniatura + alcance, abrem o permalink; miniatura do CDN da Meta que expire cai no `i-scan` do sprite, nunca num número solto nem no ícone partido do browser). **Arrastar para mover** (drag & drop HTML5 nativo, zero bibliotecas): só entradas planeadas, e uma entrada em estado `publicado` também NÃO se arrasta — a data dela é um facto, não um plano; na vista de semana a faixa em que se larga define também a hora (a hora representativa da faixa; a exacta continua a editar-se no modal). UMA gravação, no fim do movimento; se falhar, o RTDB desfaz a escrita local e o listener volta a desenhar a entrada na origem, com aviso em `#calAviso`. Ao toque não há drag nativo e não se tenta: abaixo de 700px as duas grelhas dão lugar à lista por dia e o caminho é abrir a entrada e mudar a data no modal. **Filtros** (chips: pilar · canal · formato · estado · camadas), todos ligados por omissão, estado só em memória — um filtro esquecido entre sessões esconderia trabalho. Guardam-se os DESLIGADOS: uma entrada cujo valor ninguém desligou, ou com valor vazio/desconhecido (sem pilar, pilar apagado), NUNCA é escondida. **Resumo do mês**: entradas por estado, slots por preencher e distribuição por pilar em %. **Ligar planeado a publicado**: numa entrada `agendado`/`publicado` o modal lista os posts dos 7 dias à volta da data e grava o `postId` (um `update()` só nessa folha); ligada, mostra os números reais (alcance, likes, guardados, partilhas, comentários) — é isto que fecha o ciclo. Escreve APENAS em `social/calendario/` e `social/config/`: `social/instagram/`, `eventos/` e `pessoas/` são leitura pura. Carrega o `gioco-eventos.js` SÓ pela normalização (`EV.normalizar`), como a `loja-sao-bento.html` — nunca cria, edita nem anula um evento. **PÁGINA ISOLADA** (Set/2026, decisão do Manel): é a ÚNICA página do OS **sem barra de navegação e sem um único link para outra página** — quem a abre não sai dela. O markup da `.sidebar`, o `#navOverlay`, o `#sidebarPinBtn` e a chamada a `giocoNav()` foram removidos DESTE ficheiro; o `gioco-shell.js` e o `gioco-shell.css` não foram tocados (o shell já é defensivo, `if (!sidebarEl) return`), por isso todas as outras páginas mantêm a barra. O `.main` recupera em CSS local o `padding-left` que a sidebar lhe dava, e o `body.shell-mobile .page` perde a folga que o shell reserva para a barra do fundo. O `scripts/verifica-shell.sh` tem a excepção escrita à regra do `giocoNav()` — e a regra INVERSA, que dá erro se a nav partilhada voltar a esta página. **TELEMÓVEL** (Set/2026, `@media (max-width:700px)` + `MQ_MOBILE` no JS, o mesmo limite nos dois): antes disto eram 685px de filtros + resumo + legenda antes de aparecer conteúdo, e o Mês degradava para lista — um calendário que degrada para lista deixa de ser um calendário. Hoje: os grupos de chips canal/formato/estado/camadas vivem atrás do botão **«Filtros · N»**, fechado por omissão, com N = TODOS os desligados (incluindo os que estão fora do painel — nunca esconder sem contar); o grupo do **pilar fica sempre à vista**, porque as células do mês são só pontos coloridos e sem os nomes dos pilares os pontos não querem dizer nada (é por isso que a barra fechada esconde `> .cal-fgrupo:not(.pilar)` em vez de se esconder a si própria — um `display:none` no pai levava o pilar à frente); a legenda é um `<details>` fechado (aberto e sem `summary` acima de 700px, pelo `open` posto em JS — não se confia no UA style do `details` para o inverter); o resumo é uma linha só, com scroll horizontal e a ponta esbatida. A vista **Mês mantém a grelha de 7 colunas** até 320px: célula = número + um ponto por item na cor do pilar (`.cal-pontos`, tecto de 5 e «+N»; **nascem `display:none` fora da media query**, senão o «+N» imprimia-se solto na célula do desktop), `.cal-ents` escondido, e tocar num dia abre o **painel desse dia** por baixo da grelha — é o `#calLista` a servir de painel em vez da lista do mês, e é de lá que se cria e se edita. `diaSel` começa em hoje e segue o dia tocado (um dia de fora do mês muda a `ancora`). A Semana continua a degradar para lista e a Lista é a tabela de sempre. O render volta a correr no `change` do `MQ_MOBILE` (rotação do ecrã). Acima de 700px NADA disto se aplica: o desktop das três vistas ficou como estava | Equipa |
| `loja-app-teste.html` | **App do staff em TESTE REAL** (desde 20 Set/2026): grava no Firebase, no nó isolado `testeLojaApp/` (ver nó abaixo) — **nada fora dele**. Página autónoma (CSS/JS próprios, sem `gioco-shell`; excepção no `verifica-shell.sh`), fora da navegação, decisão de avançar pendente do Manel. Faixa do topo: "Versão de teste · os registos são gravados". **Leituras de produção, só leitura**: `pessoas/` (`ativo !== false`; `nome`, `funcao`, `cor`), `equipamentos/` (só `registaTemperatura:true` e `ativo !== false`, limites `limiteMin`/`limiteMax`, aceita o `limite` do seed antigo; se não houver NENHUM com termómetro cai para `testeLojaApp/equipamentos/`, semeado UMA vez com os 9 de `EQUIPAMENTOS_2026` da loja) e `lojaChecklistTemplates/` (textos das checklists; sem nó ficam os por omissão). **PIN por pessoa** (6 dígitos): nunca em claro — `testeLojaApp/pins/{pessoaId}.hash` = SHA-256 hex de `"pessoaId:PIN"`, comparado no cliente (`crypto.subtle`, fallback JS puro); **a app NUNCA define PINs** (20 Set/2026: o auto-registo na 1.ª entrada saiu — numa página pública a primeira pessoa a abrir o URL ficava com o PIN de outra); quem não tem PIN aparece na lista mas não entra, sem teclado e com a mensagem "Ainda não tens PIN — pede ao Manel". Definir / Repor / Remover é SÓ no separador Pessoas da `equipa.html` (linha "PIN loja: definido | sem PIN" em cada cartão — nunca mostra o PIN nem o hash; modal com o PIN escrito duas vezes em `type=password`, recusa 000000, 123456 e seis iguais, calcula o MESMO hash e faz `set()` em `testeLojaApp/pins/{id}`; Remover = `remove()` dessa chave, a única escrita da `equipa.html` fora dos nós de sempre). A gestão fica atrás do travão visual da remuneração (`pedirPinRemuneracao`, palavra-passe no código — NÃO é segurança: a `equipa.html` está na nav pública e quem passar o travão repõe PINs de quem quiser). PIN errado não entra; se o PIN de quem está dentro for removido, a app faz `sair()`. Limite assumido: em modo de teste o hash é legível e 6 dígitos são forçáveis — impede entrar como outra pessoa ao balcão, não protege contra quem ler a base. Sessão guardada 12 h em `localStorage 'testeLojaApp.sessao'`. **Fila offline** (`localStorage 'testeLojaApp.fila'`): cada escrita entra PRIMEIRO na fila e só sai quando o `set()` resolve; sem rede o registo fica no telemóvel com `dataHora` da altura do registo (relógio real, nunca o da hora simulada) e sobe ao voltar a ligação, ao reabrir a app ou ao voltar ao separador (`set()` no mesmo path é idempotente); o render funde snapshot + fila, por isso o registo aparece mesmo sem rede e sem cache, marcado "por enviar". Estado de rede = `navigator.onLine` E `.info/connected`. **Fotos** reais da câmara (`<input capture>`), comprimidas a 1024 px JPEG 0,6 e gravadas como dataUrl em `testeLojaApp/fotos/{registoId}` (o registo leva `temFoto:true`) — o mesmo formato do `lojaTemperaturasFotos`. **Desligado nesta ronda**: o registo de entradas (o separador Entradas só mostra as entregas previstas — lista INDICATIVA no código — e a mensagem "Registo de entradas ainda não ativo"; zero pedidos de pagamento) e a escala/férias (não lê `turnos/`; pedidos de férias e troca ficam gravados como pedidos). Barra de simulação (5 toques na faixa) muda só a apresentação (ronda, prazos); o registo leva `horaSimulada` quando estava ativa. Testes: `scripts/testa-loja-app.js` e `scripts/testa-loja-app-pins.js` (Chromium via Playwright + `testa-loja-app-shim.js`, um shim do SDK que regista todas as escritas e verifica que nenhuma sai de `testeLojaApp/`; nunca toca no RTDB) | Equipa (teste) |
| `contabilidade.html` | Placeholder | — |
| `gestao.html` | Folha de cálculo de **ingredientes** e **produtos** (edição em massa, inline, grava ao sair da célula). Dois separadores: Ingredientes (uma linha por `ingredientes/`; contagem herdada da compra quando não existe `contagem/`) e Produtos (uma linha por `receitas/`, com custo/food cost via `gioco-custos.js`, artigo POS de `vendas/catalogo` e vendas do mês de `vendas/{mes}/produtos`). Escreve SEMPRE um `set()`/`remove()` por path de campo: `ingredientes/{id}/{campo}`, `ingredientes/{id}/compra/{unidade|fator}`, `ingredientes/{id}/contagem/{unidade|fator}` (FOLHA A FOLHA desde Set/2026 — nunca um `set()` no nó `contagem` inteiro, para gravar metade não apagar a outra metade; a única escrita no nó todo é o `remove()` do botão "herdar"), `receitas/{id}/{categoria|pvp}`, `vendas/catalogo/{chave}/{receitaId|categoria}`. Nunca escreve em `vendas/{mes}/produtos` nem `vendasDiario/`. **Preenchimento de unidades e contagem** (Set/2026, para a contagem física de 1 Out): barra de contadores-filtro no topo da aba Ingredientes (activos · sem unidade · sem contagem · sem formato de compra · sem preço) — clicar filtra a grelha, clicar outra vez limpa, e os números refazem-se a cada gravação; contam SEMPRE sobre `arquivado !== true`, mesmo com "Mostrar arquivados" ligado. "Sem contagem" é medido no nó PRÓPRIO (`ingredientes/{id}/contagem` com unidade e fator numérico), não no efectivo — é o critério do `configPronta()` da contagens.html, que ignora a herança do formato de compra que esta folha mostra em itálico. Selecção por caixa dentro da célula fixa do nome (shift-click estende pela ordem da grelha) + barra de edição em massa: aplica unidade base / unidade de contagem / fator de contagem a todas as linhas seleccionadas num só plano de escrita, com uma confirmação e um "Anular" que desfaz o lote inteiro. Conversão ao vivo ("1 caixa = 0,25 kg") ao lado do fator e por baixo do editor enquanto se escreve — é o que apanha o 4 escrito onde devia estar 0,25. Sugestão de fator lida da gramagem no nome ou num alias ("Farinha 00 25 kg" → 25; "Água 33 cl" com base L → 0,33), só quando a família da medida bate com a unidade base; aparece como chip com um botão "usar" e NUNCA é gravada sozinha. **Validações avisam, não bloqueiam** (`avisosContagem()`): meio preenchido grava na mesma e fica com ⚠ na célula (a contagens.html trata um nó incompleto como "por definir"); avisa-se unidade sem fator, fator sem unidade, contagem sem unidade base, unidade de contagem igual à base com fator ≠ 1, e fator > 100 ou < 0,001. As duas excepções que continuam a bloquear são valor negativo e `compra.fator` = 0 (é divisor do custo). Deep-links: `compras.html?ingrediente=ID` e `receitas.html?receita=ID`. Coluna Foto lê o manifesto `img/ingredientes/index.json` (array de slugs) — sem manifesto mostra "—" | Equipa |
| `gioco-custos.js` | Motor partilhado de custo/food cost (`GiocoCustos`): `custoIngrediente` (precoUltimaCompra ÷ compra.fator), `custoPreparacao`, `custoReceita` (→ custo, avisos[], foodCost %), `foodCost`, `converterFator`. Extraído do receitas.html em Set/2026 sem alterar um cêntimo; receitas.html e gestao.html usam-no — nunca reimplementar por página | — |
| `gioco-custos-canonico.js` | Motor do **nó canónico `custos/`** (`giocoCustosCanonicoEngine({getFaturas, getCaixaMovimentos, getRecibos, getCompromissos, getPagamentosConcluidos, getPaymentRequests, getMovimentos, getReconciliacao, getSuppliers, getClassificacaoRegras, getClassificacaoMovimentos, getCustos, ref})`, no molde do `gioco-reconciliacao.js`). `gerar(mes)` é PURO → `{registos, anular, resumo}`; `regenerar(mes)` escreve (set() por registo no path determinístico, só os que mudaram; anular = update `{anulado:true, anuladoEm}`; set() do `_resumo`); `validar(mes, id, {rubrica, despesa, validadoPor})` = um set() por folha. Alimentadores, ids, regra anti-duplicação e preservação do validado documentados no cabeçalho e no nó abaixo. Carregar `gioco-pagamentos.js` antes (usa `ocorrenciaPaga`; sem ele cai numa cópia local da mesma regra) e passar `compromissos: giocoCompromissosEngine(...)` — obrigatório desde Set/2026, é de lá que vêm `partesDoRecibo` e a taxa da TSU. Testes: `scripts/testa-custos-canonico.js` (Node, store em memória — nunca toca no RTDB). Não toca no `gioco-custos.js` (custo de receitas — outro assunto) | — |
| `gioco-obrigacoes.js` | Motor partilhado das **obrigações** (`GiocoObrigacoes`), funções puras sobre `obrigacoes/` e `projetos/` em memória, SÓ leitura: `hojeISO`, `diasEntre`, `estaAberta`, `listaAbertas`, `dependenciasSatisfeitas` (dependência anulada ou inexistente NÃO bloqueia), `passosDoProjeto`, `proximaAcao(projetoId, obrs)`, `diasParado`, `grupoPrazo`, `ordenar(itens, hoje)`, `vistaProximaAcao(obrs, projs, hoje)` → `{projetos, soltas, bloqueados, semPassos, totalAbertas, parados}`, `LIMITE_PARADO_DIAS` = 14, `DURACAO_DEFAULT` = 30. **Local/geo** (Set/2026): `LOCAIS`, `ROTULO_LOCAL`, `casaLocal(obr, filtro)` (filtro vazio ou obr sem local → true: sem local aparece em qualquer filtro), `distanciaMetros` (haversine) e `localMaisProximo(lat, lng, mrnLocais)` → o local de referência ativo dentro do raio mais próximo (`{id, nome, local, raio, distancia}`) ou null. Nenhuma função filtra abertas por data/limite. **Projeto = página, ação = sub-item** (Set/2026, Bloco 1 da UX Notion): `fmtDuracaoMin` ("30 min" · "1h30" · "2h05"), `prazoValido`, `ESTADOS_PROJETO`/`ROTULO_ESTADO_PROJETO`, `calculosProjeto(projeto, obrs, hoje)` e `calculosSolta(obr, hoje)` → `{estado, passos, vivos, abertas, concluidas, progresso:{feitas,total}, minutosRestantes, bloqueadas, proximoPrazo, vencido, proxima}` — tudo DERIVADO na leitura e **nunca gravado no Firebase**. PRECEDÊNCIA do estado, por esta ordem: (1) **concluido** = `projeto.estado === 'concluido'`; (2) **vencido** = prazo do projeto OU de uma ação aberta já passado (`diasEntre > 0`; um prazo de HOJE não é vencido); (3) **porDecompor** = sem ações abertas NEM concluídas; (4) **bloqueado** = há abertas mas `proximaAcao()` é null (todas dependem de obrigações ainda abertas); (5) **emCurso**. `vivos` exclui as anuladas — o progresso 3/7 é sobre o que conta, não sobre o histórico. Uma solta usa `calculosSolta` e nunca é porDecompor nem bloqueado. Usado pela `obrigacoes.html` e pelo cartão Obrigações do `mrn-dashboard.html` (que só usa `vistaProximaAcao` e não mudou); nunca reimplementar por página. Testes: `scripts/testa-obrigacoes.js` (Node) | — |
| `gioco-sugestoes.js` | **Decomposição automática** de projetos em passos (`GiocoSugestoes`, Fase 1.1, Set/2026). A ÚNICA porta para o fornecedor de IA: `sugerirPassos(nomeProjeto, opts?)` → Promise `{passos:[{titulo, duracaoPrevista, dependeDePasso}], modelo}`; rejeita com `.motivo` (frase para a UI) e `.codigo` ∈ chave · quota · indisponivel · rede · resposta · vazio. Trocar de fornecedor é mexer SÓ aqui. Fornecedor: Google Gemini API (AI Studio, tier gratuito), REST `generateContent` com `responseMimeType` JSON; `MODELOS` = cadeia `gemini-3.8-flash` → `gemini-3.6-flash` → `gemini-flash-latest` (o Flash mais recente disponível nesta chave em 12/09/2026, conferido em `/v1beta/models`; o `gemini-2.5-flash` já dá 404 para chaves novas) — só 503/404 passam ao seguinte, qualquer outro erro pára logo. `opts.contexto` (texto corrido do Manel, cortado a `MAX_CONTEXTO` = 4000) entra no prompt como FONTE PRINCIPAL: o que ele diz já estar feito não volta a ser passo nem pode ser contradito, as decisões implícitas viram passos próprios a começar por "Decidir", pessoas/preocupações entram nos passos respectivos; `promptPassos(nome, contexto?)` — contexto vazio/espaços = o prompt só com o nome. **Atualização incremental** (Set/2026): `sugerirAlteracoes(nome, {contexto, abertos, concluidos, anulados})` → `{alteracoes:{acrescentar:[{titulo, duracaoPrevista, depoisDe, porque}], remover:[{id, porque}], alterar:[{id, titulo?, duracaoPrevista?, porque}]}, modelo}`, pela MESMA cadeia (`pedirAoModelo`: chave, modelos, fallback só em 503/404); `promptAtualizacao(nome, contexto, listas)` (PURA) manda os abertos com id em JSON, os concluídos como factos consumados e os anulados para não voltar, e as regras (nunca remover/alterar concluídos, nunca repetir concluído/anulado, «porque» = uma frase, listas vazias se nada mudar); `normalizarAlteracoes(texto, abertos)` (PURA, defensiva) só deixa passar ids de passos ABERTOS em remover/alterar/depoisDe, sem duplicados nem remover+alterar do mesmo id, «alterar» só se mudar mesmo algo, três listas vazias é resultado válido. **Local** (Set/2026): `LOCAIS` = loja · computador · rua · telefone, `normalizarLocal(v)` (fora destes → null); `promptPassos` e o `acrescentar` da `promptAtualizacao` pedem `"local"` com as definições ('loja' presencial; 'computador' ao ecrã; 'telefone' à distância; 'rua' deslocação a terceiros; null quando não é claro — nunca adivinhar) e `normalizarPassos`/`normalizarAlteracoes` devolvem-no normalizado; `classificarLocal(titulos, opts?)` → `{locais:[…], modelo}` num ÚNICO pedido para N títulos (lista vazia resolve sem rede), com `promptClassificarLocal(titulos)` e `normalizarLocais(texto, titulos)` PURAS — casa por título normalizado, senão por posição, senão null; a lista tem sempre o tamanho de `titulos`. `normalizarPassos(texto)` é PURA: tira backticks, corta títulos a 200, duração inválida → 30, dependência a si próprio/fora do intervalo → null, tecto `MAX_PASSOS` = 12. A resposta NUNCA é gravada directamente (a página mostra-a numa lista editável). Não toca no Firebase nem no DOM. A chave NÃO está no repo: o push protection do GitHub recusa-a (chave GCP ligada a uma service account) — vive no `localStorage` do browser (`CHAVE_STORAGE` = `gioco.gemini.chave`; `temChave`/`guardarChave`/`apagarChave`), colada uma vez na caixa de sugestão da `obrigacoes.html` quando falta ou é recusada (códigos `semChave`/`chave`); é por browser, e nunca vai para o Firebase. Testes: `scripts/testa-sugestoes.js` (Node, fetch simulado) | — |
| `gioco-caixa.js` | Motor partilhado do **dinheiro físico** (`GiocoCaixa`), funções puras sobre os nós em memória, SÓ leitura: `ultimaContagem(contagens)`, `saldoVivoCaixa(contagens, movs)` (null sem contagem — nunca 0) e `saldoCofre(cofreMovs)` (cumulativo). Extraído da `caixa.html` em Set/2026 sem alterar um cêntimo; usado pela `caixa.html` (cards Caixa/Cofre) e pelo `mrn-dashboard.html` (cartão Posição Financeira). Nunca reimplementar por página | — |
| `gioco-consumo.js` | Motor partilhado: explosão da ficha técnica (produto → receita → preparações recursivas → ingredientes, com as preparações de custo fixo só em euros) e consumo teórico a partir de `vendasDiario`. Factory `giocoConsumoEngine({getReceitas, getPreparacoes, getVendasDiario, getMapa})`, no molde do `gioco-compromissos.js`. Usado pelo `foodcost.html` (variância) e pela aba "Encomenda sugerida" da `compras.html` (procura e consumo desde a contagem) | — |
| `gioco-faturas.js` | Módulo partilhado de **leitura e arquivo de faturas** (`GiocoFaturas`), SÓ leitura — não escreve em lado nenhum. Extraído da `leitura-faturas.html` em Set/2026 sem alterar comportamento: constantes do Azure Document Intelligence (`OCR_ENDPOINT` = o Worker **gioco-faturas-proxy**, versão, modelo — desde Dez/2026 o browser NUNCA fala com o Azure nem tem chave: ver a secção "Leitura de faturas — Worker gioco-faturas-proxy"), `ler(file)` → `{fornecedorTexto, montante, referencia, data, prazoPagamento, linhas}`, `analyzeInvoice`, `fieldText/fieldDateIso/fieldAmount/extrairLinhas`, `fileToBase64/fileToDataUrl/compressImageDataUrl`, `prepararArquivoFatura(file)` (imagem comprimida a 1600 px JPEG 0.8, PDF tal e qual) e `abrirArquivoFatura(dataUrl)`, `normalizeNome`, e o **match de fornecedor** (Set/2026, NIF primeiro): `NIF_PROPRIO` (518717186, o da GIOCO/Tribo Poética — é o CLIENTE em todas as faturas e nunca é candidato), `soDigitos`, `nifValido` (9 dígitos, 1.º ∈ {1,2,3,5,6,8,9}, check digit mod 11), `limparContentParaNifs(content)` (Set/2026, corrigido contra 5 faturas reais: tira IBANs `PT50…` e a forma genérica `[A-Z]{2}\d{2}…`, as linhas com ATCUD / "Processado por programa certificado" / "Nº Interno", e qualquer número com 10+ dígitos seguidos (EANs) — sem isto o IBAN CGD do Il Bocconcino dava 500035032, que PASSA no dígito de controlo), `extrairNifs(analyzeResult, fields)` → `{nif, candidatos, origem}` sobre o texto limpo, com **prioridade** que pára no primeiro nível com NIF válido ≠ próprio: (1) `VendorTaxId` → `'vendorTaxId'`; (2) etiqueta forte (N/Contribuinte, Contribuinte, NIPC, NIF/N.I.F., VAT) NÃO precedida de "V/" nem seguida de "do Cliente" (é o nosso NIF) → `'etiqueta'`; (3) "PT" COLADO a 9 dígitos (`PT516179934`; "PT " com espaço deixou de ser etiqueta — era o que apanhava IBANs) → `'pt'`; (4) genérica `\b\d{9}\b` só com EXACTAMENTE 1 candidato → `'generico'`; (5) null. Dentro do nível ganha o que aparece MAIS CEDO no `content` (o emissor vem antes do rodapé com o NIF do licenciado Sage). `NIF_ORIGENS_CONFIAVEIS = ['vendorTaxId','etiqueta','pt','manual']` / `nifOrigemConfiavel(o)`: só estas origens gravam NIF numa ficha (`'manual'` nunca sai de `extrairNifs` — é a leitura-faturas.html a pô-lo quando o NIF foi escrito à mão no modal); `'generico'`/null só sugerem no cartão ("NIF sugerido … · Usar na ficha", com `confirm()`). **Unidades** (Set/2026): `normalizarUnidade(u)` → `{unidade, unidadeBruta}` — kg/kgs/quilo→`kg`, g/gr/grs→`g`, l/lt/ltr→`l`, ml, cl, un/uni/und/unid/pc/pç/pcs→`un`, bx/box/cx/caixa→`cx`, mo→`mo`, em/emb→`emb`, sc/saco→`saco`, gf/garrafa→`garrafa`, pct/pacote→`pacote`; desconhecida fica `unidade:null` com a `unidadeBruta` em minúsculas (não se perde). `inferirUnidadeDaDescricao(desc)` → `{unidade, tamanhoEmbalagem, unidadesPorCaixa}` ou null: multiplicador "x" OU "*" nas DUAS ordens ("24X50CL", "1LT*6", "500g *10", "125GR*8") e tamanho sozinho ("5KG"); sem medida → null, nunca adivinha ("PORCHETTA 1/2"). Cada linha de `extrairLinhas` traz `unidade`/`unidadeBruta` (campo `Unit` do Azure) e `embalagem` (da descrição). `detetarMultiPagina(paginas, content)`: `pages.length > 1` ou "A transportar" / "Folha Nº 1 de 2" — o `InvoiceTotal` pode ser o transporte da 1.ª folha (caso real Il Bocconcino, 206,10 €). **Payload e timeouts** (Set/2026): o F0 recusa ficheiros > 4 MB e o OCR mandava o ficheiro ORIGINAL (foto de iPhone 3–5 MB, +33 % em base64). `prepararImagemParaOcr(file)` → `{base64, imagem:{mime, largura, altura, qualidade, bytesBase64, bytesOriginal, passos}}`: imagens passam pelo MESMO `compressImageDataUrl` do arquivo (agora pelo LADO MAIOR, sempre JPEG, lados entre 50 e 10000 px) em `OCR_PASSOS` — 1600 px a 0.8 → 0.6 → 0.5, depois 1200 px (mínimo, legibilidade) nos mesmos três — até o base64 caber em `OCR_MAX_BASE64_BYTES` (4 MB); PDFs vão tal e qual com o mesmo tecto. Se não couber, lança `codigo:'demasiadoGrande'` (fase `preparacao`) SEM tocar na rede — na prática só um PDF chega lá: uma imagem a 1200 px nunca passa dos 4 MB. Todo o erro depois da preparação leva `err.imagem`. Timeouts por `AbortController`: POST 20 s (`POST_TIMEOUT_MS`), cada GET do polling 10 s (`POLL_FETCH_TIMEOUT_MS`), tecto do ciclo 30 s mantido — saem com `codigo:'timeout'` e `fase` ('post'|'poll'|'ciclo'). `analyzeInvoice` é uma FILA por página (um pedido de cada vez, ≥ 1 s entre POSTs) por causa do 1 TPS do F0; o backoff do 429 mantém-se. **Rate limit F0** (Set/2026): o tier aceita ~1 pedido/s. `RETRY_429` (4 tentativas, 2/5/12/30 s, `Retry-After` com tecto 60 s), `esperaRetry429(err, tentativa)` → ms ou null, `erroHttp(msg, status, retryAfter)` → Error com `.status`, `.retryAfterMs`, `.fase` ('post'|'poll'). `analyzeInvoice(file, {sleep, onEspera})` repete o 429 SÓ no polling (a análise já correu — reiniciar gastava outra página; `err.esgotado:true` quando esgota) e no POST lança com o status para quem chama decidir (o backfill repete; o upload manual mostra o erro). `ler(file, opts)` passa o `opts`. E `findMatchingSupplierDetalhe(vendorName, allSuppliers, {nif, nifCandidatos})` → `{id, via:'nif'|'nome'|null}`: (1) `soDigitos(supplier.nif)` contra o nif e cada candidato, primeiro acerto ganha; (2) substring do nome normalizado, alargada a `supplier.aliases`, o nome/alias mais longo é o mais específico; (3) null. `findMatchingSupplier(vendorName, allSuppliers, opcoes?)` é o wrapper que devolve só o id (3.º argumento opcional). `ler()` devolve também `nif` (string|null), `nifCandidatos` (array), `nifOrigem`, `paginas` e `multiPagina`. A leitura-faturas.html grava `nifOrigem` e `multiPagina` em `faturasProcessadas/{id}` e mostra dois avisos no cartão que NÃO bloqueiam: "Total 0,00 € — verificar" (montante 0 ou null; caso real Mammafiore com 100 % de desconto — criar pedido de pagamento pede `confirm()`) e "Fatura multi-página — confirmar total". Testes: `scripts/testa-nif.js` com fixtures de faturas reais (518252000, 502030712, 516179934, 514430869, 517034573 válidos; telefones 938916861/214609400/210515578 inválidos; nota: 123456789 TEM check digit correcto, não serve de caso negativo; o teste central é o IBAN `PT50 0035 0325 0001 3261 130 97` que NUNCA pode dar 500035032). Cada página decide onde grava: `leitura-faturas.html` → `faturasProcessadas`/`faturasArquivo`; `caixa.html` → dentro do movimento. Nunca reimplementar por página | — |
| `gioco-nif-backfill.js` | **Backfill de NIFs** a partir das faturas JÁ ligadas (`giocoNifBackfill(GiocoFaturas)` → `{planear, executar, nifDaFatura}`, Set/2026), sem Firebase nem DOM — a página injecta leituras e escritas. O caso inverso da reconciliação retroactiva: a fatura tem `fornecedorIdEncontrado` certo mas a ficha não tem `nif`, e as faturas antigas não guardaram `nifTexto` (o `analyzeResult.content` nunca foi persistido — o NIF só se obtém relendo `faturasArquivo/{id}`). `planear(suppliers, faturas, temArquivo)` → UM alvo por fornecedor sem NIF: a fatura MAIS RECENTE (`criadoEm`) com `nifTexto`/`nifCandidatos` gravados (`semCusto`, sem Azure), senão a mais recente com ficheiro arquivado (`releitura`, 1 página Azure F0 cada), senão `manuais` (sem faturas / sem ficheiro). `executar(plano, deps)` é SEQUENCIAL (uma chamada de cada vez), reavalia `getSuppliers()` a cada alvo (ficha que entretanto ganhou NIF é saltada sem Azure), grava `nifTexto`/`nifCandidatos` na fatura via `update()` só nessas folhas, e só chama `aprender` (o `aprenderFornecedor` da página) com NIF determinado E `nifOrigem` de confiança (`GiocoFaturas.nifOrigemConfiavel`) — lido inválido, `NIF_PROPRIO`, 2+ candidatos sem desempate, origem `'generico'` ou ausente → NADA na ficha, fornecedor em `manuais` com o motivo; uma fatura com `nifTexto` mas sem origem de confiança e COM ficheiro volta a ser relida (a releitura dá a origem). **Rate limit do Azure F0** (Set/2026, depois de uma execução real com 5 falhados em HTTP 429): o tier F0 aceita **~1 pedido por segundo**. `executar` faz uma **pausa de 2 s** (`PAUSA_ENTRE_ALVOS_MS`) entre alvos com Azure — nunca antes do primeiro nem nos resolvidos sem Azure — e repete o **429** com a política única `GiocoFaturas.RETRY_429`: 4 tentativas, esperas 2 s / 5 s / 12 s / 30 s, `Retry-After` respeitado quando vem (tecto 60 s). Só depois de esgotar entra em `falhados` com o motivo `MOTIVO_429` ("limite de pedidos do Azure (F0)") e `rateLimit:true`; um 429 recusado NUNCA conta em `paginasAzure` (só as análises que devolveram resultado). Um 429 que esgotou o polling DENTRO do `analyzeInvoice` (`err.esgotado`) não se volta a submeter — a análise já correu e reiniciar gastava outra página. Erros que não são 429 (400, 403, ficheiro corrompido) falham à primeira. `deps.sleep` é injectável (os testes usam temporizadores simulados) e `onProgresso` recebe `fase:'pausa'|'espera'` com `segundos` (a página mostra "A aguardar limite do Azure — nova tentativa em Xs"). `planoRepetir(rel)` dá o plano só com os falhados por 429 — é o botão **"Repetir falhados (N)"** do relatório, com a mesma confirmação, pausas e backoff. Outros erros do Azure (rede, 403) → `falhados`, a fila CONTINUA. `deveParar()` (botão "Parar") interrompe deixando o já feito. Usado só pela `leitura-faturas.html` (sub-bloco "Preencher NIFs em falta" do bloco de reconciliação: resumo X/Y/Z com nomes + `confirm()` obrigatório — NUNCA corre ao abrir a página; chaves de `faturasArquivo` por REST `?shallow=true`, com fallback a verificar ao ler; barra "A ler 3 de 12 — nome", relatório final com gravados/falhados/manuais/páginas gastas). Testes: `scripts/testa-nif-backfill.js` | — |
| `gioco-pagamentos.js` | Motor partilhado dos **itens planos de pagamentos** (`giocoPagamentosEngine({getPaymentRequests, getPagamentosConcluidos, compromissos: CE, parseMontante, formatDateDDMMYYYY, ordenaPorPrazo, reconciliacao?: RE})`, no molde do `gioco-reconciliacao.js`), SÓ leitura. Extraído verbatim da `tesouraria.html` em Set/2026: `ddmmyyyyToDate`, `lineStatus`, `periodoCompromisso` (`AAAA-M` SEM zero — o período de `pagamentosConcluidos`), `compromissoPago`, `linhasPaymentRequestsTodas` (exclui pedidos anulados; linhas sem prazo ficam com `prazoDate:null`, quem consome decide), `linhasCompromissosDoMes`, `itensDoMes`, `chaveLinha`, `chaveReconciliacao`. Forma dos itens documentada no cabeçalho. **Notas** (Out/2026): os itens levam `notas` (as do utilizador: `lines[i].notas` do pedido ou `notas` do compromisso; '' sem notas — não confundir com o `nota` do motor), mostradas só em leitura no detalhe expandido da tesouraria e no modal do calendário (por baixo do resumo derivado, via `extra.notasPagamento`); a `pagamentos.html` mostra `l.notas` na linha do cartão. Sem notas, nenhuma linha. Usado pela `tesouraria.html` e pela `calendario.html`; nunca reimplementar por página | — |
| `gioco-eventos.js` / `gioco-eventos.css` | Motor partilhado dos **eventos** da agenda (`giocoEventosEngine({eventosRef, giocoModal})`, no molde dos outros motores). Extraído da `calendario.html` em Set/2026 sem alterar comportamento: `CATEGORIAS`/`categoria`, `normalizar(id, bruto)` (preserva `origem` e `ligacao`), `construirFormulario`, `abrirNovo(pre, {extra, onGravado, onFechado})`, `abrirEditar(id, bruto, {antes, onAnulado, onFechado})`, `criar(v, extra)` → Promise<id>, `editar`, `anular`, helpers `isoValida/horaValida/minutos/deMinutos/pad2/el`. As ÚNICAS escritas em `eventos/` vivem aqui (regras no cabeçalho e no nó abaixo); a flag anti-duplo-clique também. O CSS do formulário tem prefixo `.ev-` (`gioco-eventos.css`, carregado depois do shell) para não colidir com `.field`/`.modal-actions` locais das páginas. Usado pela `calendario.html` e pelo `mrn-dashboard.html` (botão Agendar); nunca reimplementar por página. **Comunicar à loja** (Set/2026): `COMUNICADO_TIPOS`/`COMUNICADO_SUBTIPOS`, `normalizarComunicado(bruto)` (a ÚNICA leitura defensiva do sub-objeto `comunicado` — a loja e o calendário passam por ela, nunca leem o nó à mão), bloco recolhido no formulário com o checkbox `.ev-check-linha` de sempre (NÃO existe nenhum `.gio-toggle` no shell — o checkbox É o controlo binário do OS), campos de visita só com tipo `visita`, `escritasComunicado()` (regras no nó `eventos`). `normalizar()` devolve `comunicado` normalizado ou `null`. | — |
| `gioco-outlook.js` | Camada de LEITURA do calendário do Outlook via Microsoft Graph (`GiocoOutlook`, IIFE global, Set/2026). SEM Firebase e SEM escritas: `Calendars.Read` só, `GET /me/calendarView` só, e um evento do Outlook **NUNCA** é gravado em `eventos/` nem copiado para nenhum nó — vive só em memória, por intervalo visível, e desaparece com o separador. API: `init()` (idempotente; trata o `handleRedirectPromise` do fallback), `disponivel()` (o SDK carregou?), `estaLigado()`, `conta()` → `{email, nome}`, `ligar()` (`loginPopup`; só com o popup BLOQUEADO — `popup_window_error`/`empty_window_error` — cai para `loginRedirect`; um cancelamento do utilizador rejeita, nunca redirecciona), `desligar()` (LOCAL: `logoutRedirect` com `onRedirectNavigate:()=>false`, que limpa a cache do MSAL sem mandar o Manel à página de logout da Microsoft — que o tirava também do Outlook/Teams no mesmo browser; varredura das chaves do clientId como rede de segurança), `carregarEventos(ini, fim)` (`acquireTokenSilent` → popup só se falhar; header `Prefer: outlook.timezone="Europe/Lisbon"`, `$top=250`, `$orderby=start/dateTime`, paginação `@odata.nextLink` com tecto de 20 páginas, `isCancelled` fora). Devolve itens na MESMA lista normalizada da `calendario.html` com `origem:'outlook'` e `editavel:false`. Um evento que atravessa dias dá VÁRIOS itens (um por dia, tecto de 60): `isAllDay` tem o `end` EXCLUSIVO no Graph, e um evento com horas a atravessar dias fica início–23:59 / dias do meio como dia inteiro / 00:00–fim. As horas são lidas dos dígitos da string do Graph (que já vem no fuso pedido) — parsear com `new Date()` metia um desvio de fuso que não existe; o ramo `timeZone:'UTC'` é defensivo e assume o browser no fuso da loja. Config MSAL com `cacheLocation:'localStorage'` (a sessão tem de sobreviver a fechar o separador) e `redirectUri = origin + pathname` (sem query nem hash — o deep-link `?dia=` não pode entrar aí, senão dá `redirect_uri_mismatch`). **iOS / Safari** (Set/2026, depois de o login falhar no iPhone): `storeAuthStateInCookie:true` — OBRIGATÓRIO, porque com o ITP o `state` do fluxo de redirect guardado só em localStorage perde-se entre a ida à Microsoft e a volta; `navigateToLoginRequestUrl:false` — o `redirectUri` já é esta página, e o salto extra de regresso ao URL original é mais uma hipótese de perder estado. **`pronto()` é o portão**: `estaLigado()`, `conta()`, `token()`/`carregarEventos()` e `ligar()` esperam TODOS pelo `handleRedirectPromise` antes de tocarem no MSAL — sem isso, no regresso do redirect o `getAllAccounts()` responde vazio enquanto o hash ainda está a ser processado, a UI volta a pedir login por cima de um login bem sucedido e entra-se em ciclo (a armadilha clássica do fluxo de redirect). Para o render, que corre muitas vezes e não pode bloquear, há o `estado()` SÍNCRONO: `webview | indisponivel | a-verificar | ligado | desligado` — enquanto for `a-verificar` NINGUÉM pode concluir que não há sessão. `detetarAmbiente(ua, plataforma, toques)` é PURA e exportada: `webview` (apps embutidas FBAN/FBAV/Instagram/WhatsApp…, ou iOS sem "Safari" no UA — os browsers de terceiros do iPhone, CriOS/FxiOS/EdgiOS, TÊM "Safari" e são browsers a sério) e `ios` (inclui o iPad, que mente no UA e se apanha por `maxTouchPoints`). **Numa webview nem se constrói o MSAL** — a Microsoft bloqueia o login lá de propósito, e a página diz "Abre no Safari" em vez de deixar falhar. **Em iOS salta-se o `loginPopup` e vai-se directo a `loginRedirect`**; o popup só se tenta fora do iOS, com um **timeout nosso de 60 s** (o `loginPopup` do MSAL não tem nenhum, e um popup bloqueado no Safari deixava a promessa pendente para sempre, com o botão eternamente em "A ligar…"). O `POPUP_FALHOU` do ramo do popup inclui `user_cancelled` e `interaction_in_progress`, porque no Safari de secretária um popup bloqueado chega disfarçado de cancelamento; o cuidado de não disparar redirects não pedidos mantem-se por duas vias — só se cai para redirect DENTRO do clique em "Ligar Outlook", e no máximo uma vez por carregamento (`redirectTentado`). `diagnostico()` devolve o último erro INTEIRO (errorCode, errorMessage, subError, correlationId, stack) mais redirectUri, estado, ambiente, versão do MSAL e UA — é o que alimenta o painel da página. Testes: `scripts/testa-outlook-ambiente.js`. **Videochamada** (Set/2026): `$select` completo (`…,locations,isOnlineMeeting,onlineMeeting,onlineMeetingProvider,bodyPreview`; `onlineMeetingUrl` está DEPRECADO — nunca pedir) com rede de segurança: um **400 na primeira página** repete UMA vez com o `SELECT_MINIMO` e um `console.warn`, para um campo recusado por um tenant não deitar a camada inteira abaixo — perde-se a detecção, o calendário continua a aparecer. `detetarLinkReuniao(ev)` (PURA, exportada para teste) devolve `{url, servico}` ou null, por prioridade de campo: `onlineMeeting.joinUrl` → `location.displayName` → `locations[]` → `bodyPreview`. Reconhece Google Meet, Teams, Zoom, Whereby, Jitsi e Webex **por sufixo exacto de domínio** (`host === d || host termina em '.'+d`) — NUNCA `includes()`, senão `zoom.us.phishing.com` passava por Zoom. Só `https:`, e todo o URL passa por `new URL()` dentro de try/catch antes de chegar ao DOM. Um campo de LOCAL que seja **apenas** um URL é aceite como `servico:'Videochamada'` mesmo com host desconhecido; essa regra não se aplica ao `bodyPreview` (cheio de links alheios), onde só contam serviços conhecidos. Um evento `isCancelled` nunca dá link. O resultado vai para `extra.reuniao`, calculado UMA vez por evento em `expandirDias()` e partilhado por referência pelos itens-dia — um evento de três dias tem uma reunião, não três. Testes: `scripts/testa-outlook-reuniao.js` (Node, ou no browser com um shim de `require`/`assert`, como o `testa-correspondencia.js`). Usado só pela `calendario.html`; nunca reimplementar por página | — |
| `gioco-pagamento-novo.js` / `gioco-pagamento-novo.css` | **Criar um pedido de pagamento** (`GiocoNovoPagamento`, Out/2026): o ÚNICO sítio onde a forma de um registo novo de `paymentRequests/` é montada — `pedidoFornecedor()` / `pedidoAvulso()`, `nextNumeroReferencia(all, d)` (o contador N/MM/AA), `montanteCanonico(str)` (cêntimos inteiros → string com ponto), `abrir({ref, data, getSuppliers, getPaymentRequests, criadoPor, criadoPorId, onGravado})` (formulário no `giocoModal`: Fornecedor com pesquisa por `<datalist>` de `suppliers/` — IBAN e banco da ficha — ou «Sem fornecedor» com descrição livre = `origem:'avulso'`; valor `data-valor`, data pré-preenchida e editável, referência, IBAN, notas; valor > 0 e data obrigatórios; grava com `ref.push().set()`, sem email) e `toast(msg)`. **Recorrente** (Out/2026): com `refCompromissos` o formulário ganha no topo «Pontual | Recorrente» (mesmo `.pn-seg`; Pontual por omissão = o pedido de sempre) e o modo Recorrente grava um compromisso NOVO em `compromissosFixos/` com `push().set()` — fornecedor (nome + IBAN da ficha) ou descrição livre → `nome`; valor («Valor estimado» quando o tipo é variável); periodicidade só mensal/bimestral/trimestral/anual (a «Variável» do editor não tem âncora e fica só no editor); tipo fixo/variável; primeira ocorrência (o dia clicado, editável); método IBAN/débito direto; categoria; notas. Não há referência (o schema não a tem). `compromissoFixo(o)` é a forma ÚNICA de um registo de `compromissosFixos/` — o editor da tesouraria passou a usá-la e acrescenta por cima valorDiario/derivaDe/pessoaId/parteRecibo/diaCartao; `compromissoRecorrente(o)` deriva `dia` e `meses` (âncora no mês da primeira ocorrência) e grava `inicio`. CSS com prefixo `.pn-`. Usado pela `tesouraria.html` (formulário), pela `pagamentos.html` (`nextNumeroReferencia`) e pelo `mrn-dashboard.html` (`pedidoAvulso` no «Novo pagamento»); nunca montar o objecto à mão por página | — |
| `gioco-correspondencia.js` | Motor partilhado de **correspondência valor ↔ movimentos** (`giocoCorrespondencia({cents, dia, janela, movimentos, toleranciaCents, descritivosConhecidos, regexFallback, aprendido, estrategias})` → `{estado: confirmado|sugestao|ambiguo|semCandidato, movimentos, estrategia, confianca, candidatos}`), função PURA sem Firebase nem DOM (Set/2026). Pipeline que pára na primeira estratégia com resultado: `exacto` (mesmos cêntimos ± tolerância) → `soma2` (PAR de movimentos do mesmo dia de banco e da mesma conta cuja soma bate exactamente; tecto fixo em 2, nunca 3+) → `descritivo` (só com `cents:null` ou quando as anteriores deram zero: raiz normalizada em `descritivosConhecidos` → confirmado se `aprendido`, senão sugestao; `regexFallback` → sugestao; 2+ → ambiguo). `candidatos` é uma lista de GRUPOS (1 ou 2 movimentos), sempre ordenados por dia e depois id. É aqui que vive a ÚNICA `normalizarDescritivo` do OS (o `gioco-reconciliacao.js` só a re-exporta). Recebe movimentos JÁ filtrados pelo chamador (livres, sem INTERNA, sem excluídos) — disputas entre itens, escritas e UI ficam fora. Usado pelo `gioco-reconciliacao.js` (pagamentos em modo único `['exacto','soma2']`; receitas CD só `['exacto']`; débitos fixos `['exacto','soma2']`; débitos variáveis `['descritivo']`) e pelo `mrn-dashboard.html` (depósitos, `['exacto']`). Testes: `scripts/testa-correspondencia.js` (Node, ou no browser com um shim de `require`/`assert`). Carregar SEMPRE antes do `gioco-reconciliacao.js` (lança erro se faltar). Nunca reimplementar por página | — |
| `gioco-reconciliacao.js` | Motor partilhado de **reconciliação bancária** (`giocoReconciliacaoEngine({getPaymentRequests, getPagamentosConcluidos, getMovimentos, getReconciliacao, compromissos: CE, ref})`, no molde do `gioco-compromissos.js`). `pagamentosConcluidos()` achata linhas pagas + ocorrências de compromissos; `calcular()` → `{itens, porEstado, contadores, autoNovas}`; `pesquisaManual(item)` (±30 dias, 90–110 % do valor); `ligar(chave, mov, 'auto'|'manual')`, `aplicarAutomaticas(res)` e `desligar(chave)` — as únicas escritas, sempre `update()` no caminho `reconciliacaoBancaria/{chave}` (desligar marca `ligado:false` + `excluidos/`, nunca `remove()`). Generalizado em 05/09/2026: `movimentos(indicador, filtroRegex, excluirRegex)` (`movimentosDebito()` = DBIT sem INTERNA, `movimentosCredito()`), núcleo `reconciliar(itens, movs, hoje)` com janela/tolerâncias/modo (`unico`|`soma`)/filtro por item, estado `aproximado`, e `calcularReceitas()` sobre `getVendasDiario` (regras A/B no nó). Para receitas `ligar(chave, mov|[movs], metodo, item, estado)`. `calcular()` dos pagamentos ficou com resultado idêntico (testado antes/depois com os dados reais). Regra de match e estados documentados no cabeçalho do ficheiro e no nó abaixo. **Set/2026 (motor de correspondência):** `candidatosDe` foi substituída por `correspondenciaDe`, que chama o `gioco-correspondencia.js` — pagamentos com `['exacto','soma2']`, receitas CD só `['exacto']`; a passagem soma-de-N das receitas OU e a regra aproximada A2 ficaram FORA do motor, tal e qual. Cada item traz `it.correspondencia` (resultado do motor), `it.candidatosGrupos` (grupos: 1 ou 2 movs) e `it.candidatos` (lista plana, como antes). A camada de disputas (`reclamacoes`/`reservados`) continua por cima e conta também as metades de um par soma2. `candidatosDebitoFixo` → motor `['exacto','soma2']` (resolve a Mensalidade Abanca 10,00 + 0,40 sem código próprio); `candidatosDebitoVariavel` → motor `['descritivo']` com `aprendido = estadoAprendizagemDebito(...) === 'aprendido'`; em ambos, confirmado → automático, sugestao → clique, ambiguo/semCandidato → nada (pára, manual). `ligar()`/`registo()`/`desligar()` aceitam vários movimentos em QUALQUER chave (ver `movimentoKeys` no nó). Usado só pela `tesouraria.html`; nunca reimplementar por página | — |
| `gioco-saft.js` | **A ÚNICA implementação da importação do SAF-T do ZoneSoft** (`GiocoSaft`, Nov/2026). Funções PURAS, sem rede, Firebase, DOM, relógio nem bibliotecas — o mesmo ficheiro corre no browser, no Worker da Cloudflare e no Node. Dois consumidores: a `vendas.html` (por `<script>`) e o **Worker do Jarvis** (`secretaria/src/gioco-saft.js`, CÓPIA BYTE A BYTE, com verificação de SHA-256 que trava o deploy). `lerFicheiro(bytes, nome)` descomprime o ZIP (inflate próprio) e descodifica Windows-1252 (tabela própria; UTF-8 se o XML o declarar); `parse(xml)` lê o XML com um leitor próprio (rejeita XML mal formado, como o `DOMParser` rejeitava) e devolve os documentos por dia de operação; `diaOperacao(doc)`; `leiturasNecessarias(parsed)` diz que dias e meses ler; `produtosNovos(parsed, catalogo)`; `construirPayload(parsed, estadoAtual, meta)` → `{ escritas, resumo }`, em que `estadoAtual = { catalogo, dias, meses }` e cada escrita é o valor INTEIRO de `vendasDiario/{mês}/{dia}` ou `vendas/{mês}`, pela ordem em que se grava (dias, depois meses). `resumo.podeGravar` só é verdadeiro com a verificação OK, nenhum mês a encolher e nenhum produto por classificar — é o que o Jarvis exige para oferecer "Gravar". `normalizarLido()` é obrigatório para quem lê por REST (ver a secção). A aritmética é a que a página sempre teve (decimais com `round()`), por paridade. Teste: `node testes/saft-paridade.js` | — |
| `gioco-shell.css` | Design system: tokens de cor, tema claro/escuro, sidebar, vidro, `.card`, `.kpi`, `.status`, `.btn-add`, tabelas | — |
| `gioco-shell.js` | Sprite de ícones SVG, `giocoIcon()`, sidebar (aberta 230px / encolhida 84px por clique no pin, persistida; nav pública em grupos com acordeão estrito e flyout no modo encolhido — sem hover-collapse desde Set/2026) e toggle de tema com persistência. **Campos de valor** (Set/2026): `parseValor(str)` → Number ou NaN (aceita "4,50", "4.50", "1.234,56", "€ 12", "-0,5"; vazio → NaN, nunca 0), `formatValor(n, casas=2)` → "4,50" (vírgula, sem separador de milhar) e `giocoValorErro(input, msg|null)` (mensagem inline `.valor-erro` a seguir ao campo + classe `.invalido`). Todo o campo monetário/decimal do OS é `<input type="text" inputmode="decimal" autocomplete="off" data-valor[="casas"]>` — NUNCA `type="number"` com decimais: no iOS com teclado pt-PT o utilizador escreve "4,50", o `type="number"` só aceita ponto e devolve "" (o valor perdia-se em silêncio). Quem lê usa `parseValor(input.value)`, nunca `parseFloat`/`Number`; vazio/NaN/≤ 0 bloqueia a gravação com aviso inline onde o zero não faz sentido. No `focusout` o shell reformata `input[data-valor]` com `formatValor` (`data-valor="1"` → 1 casa) e dispara `input` para o estado da página acompanhar; texto que não é número fica como está, marcado `.invalido`. Os `type="number"` que sobram são inteiros (quantidades, dias, minutos, ordem) | — |
| `gioco-charts.css` | Camada de gráficos: barras horizontais/verticais, linha, donut, tokens `--fatia-*` | — |
| `gioco-charts.js` | `GiocoChart.*` — funções que desenham barras/colunas/linha/donut em HTML/SVG | — |
| `estilo.html` | Montra do design system: todos os componentes e a grelha de ícones | — |
| `tesouraria.html` | Compromissos fixos, calendário de saídas, TSU e **reconciliação bancária** (Set/2026). **Semanas completas** (Set/2026): o calendário mensal e as barras "Por semana" trabalham sobre semanas de segunda a domingo INTEIRAS — a grelha entra pelo mês anterior e pelo seguinte (`itensGrelha()` = três `itensDoMes()`), as células de fora do mês levam `.outro-mes` (esbatidas, mas com valor, escala de calor e clique iguais às outras) e não há células `.empty`. O dia selecionado é a chave `chaveDia()` `'AAAA-MM-DD'`, nunca o número do dia. CONSEQUÊNCIA ACEITE: a soma das barras já NÃO é igual ao "Total a pagar em [mês]" — o total e a lista de pendentes continuam só do mês ativo, as barras são de semanas completas; não pôr avisos. Os itens planos (pedidos por linha + ocorrências de compromissos, `itensDoMes`, `chaveLinha`…) vêm do `gioco-pagamentos.js` desde Set/2026 (nomes destruturados, call sites iguais). **Deep-link** `?dia=AAAA-MM-DD[&chave=<chaveLinha>]` (usado pelo calendário): define mês/ano/dia ativos e abre o bloco de detalhe dessa linha se existir; sem parâmetros nada muda; só leitura. Reconciliação: cada pagamento marcado como pago (linha de `paymentRequests` concluída ou ocorrência em `pagamentosConcluidos`) leva um selo com o estado face aos débitos de `contasBancarias/{abanca,revolut}/movimentos` — ✓ Confirmado · ⏳ Aguarda banco · ⚠ Sem movimento · ? Ambíguo · — Sem data — no separador Concluídos, no detalhe do calendário e na secção "Reconciliação bancária" (contador + cinco listas expansíveis: Ligar nos ambíguos e na pesquisa alargada dos sem movimento / sem data, Desligar com confirmação nos confirmados). A lógica é toda do `gioco-reconciliacao.js`; a página só liga os dados em memória e desenha. Lê os movimentos das duas contas só em leitura; a única escrita nova é em `reconciliacaoBancaria/`. Secção **Receitas** (05/09/2026): tabela dia × meio (Cartão débito ↔ INTERCARD, Outro/TPA ↔ FECHO TPA) com faturado / crédito / Δ / selo (o selo "≈ Aproximado" é azul, tokens `--rec-aprox*` locais), filtros mês/estado, contador "N dias por confirmar", detalhe por célula (movimento ligado + Desligar, candidatos + Ligar, pesquisa alargada só em créditos) e "Créditos sem venda"; lê `vendasDiario/` só em leitura. Regras no nó `reconciliacaoBancaria`. **Débito direto — confirmação antes do clique** (Set/2026): para compromissos `metodoPagamento:'debito'` ainda pendentes (nem em `pagamentosConcluidos`), `RE.calcularDebitos()`/`RE.aplicarDebitosAutomaticos()` (chamados a par dos de sempre, dentro de `recalcularReconciliacao()`) confirmam sozinhos os de valor fixo com 1 candidato exacto de cêntimos, e os de valor variável (`valorVariavel:true`) com padrão de descritivo já aprendido em `historicoDescritivos` — escrevendo `pagamentosConcluidos/{chave}` e `reconciliacaoBancaria/{chave}` numa só passagem, `auto:true`. Sem padrão aprendido (ou que quebrou), a linha pendente mostra uma sugestão de 1 clique ("Movimento provável…") em vez do botão manual "✓ Pago" — `RE.confirmarSugestaoDebito()`, que também acrescenta ao histórico. Ver o cabeçalho do `gioco-reconciliacao.js`. **Novo pagamento num dia** (Out/2026): com rato, um «+» no canto de cada célula do calendário (só em hover, `body:not(.shell-touch)`; dias vazios, passados e de fora do mês incluídos) e, em todos os dispositivos, «+ Novo pagamento» no cabeçalho do detalhe do dia — abrem o formulário do `gioco-pagamento-novo.js` com a data desse dia, com «Pontual | Recorrente» (o recorrente grava um compromisso fixo com `inicio`; ver o nó `compromissosFixos`). Clicar no resto da célula continua a abrir o detalhe. Depois de gravar, o calendário vai para o mês/dia GRAVADO (a data é editável), abre o detalhe e mostra um toast; cores, totais e lista vêm do listener de sempre. `criadoPor` = a pessoa cujo nome começa por «Manel» (fallback 'Manel'). **«Pagamentos pendentes — todos os prazos»** (Out/2026) é colapsável como as outras secções da página: `<details class="tes-details">` fechado por omissão, sem estado guardado (nenhuma secção da tesouraria guarda), e com o resumo «N pagamentos · total» no cabeçalho no mesmo `.rec-sum-contador` das Receitas | Só Manel |
| `tarefas.html` | Tarefas, prazos e fixados do dia | Só Manel |
| `obrigacoes.html` | **Motor de obrigações — Fase 1** (Set/2026): o sítio onde o Manel despeja o que tem de fazer, incluindo projetos de vários passos. **É TAMBÉM O CADERNO DO JARVIS** (Nov/2026, decisão do Manel: uma só ferramenta, não duas): cartão «Jarvis» no topo (`<details id="jarvisCard">`, aberto/fechado em `localStorage 'obrigacoes.jarvis.aberto'`; `#jarvis` no URL abre-o) com a conversa e os lembretes do `gioco-jarvis.js`, montado FORA do `autenticarEContinuar` (fala com o Worker, não com o Firebase); as obrigações que o Jarvis cria (`origem:'jarvis'`) aparecem na lista como as outras, com as pills só de leitura `quem` (a pessoa a cobrar — follow-up), `situacao`, `notas` e o selo «Jarvis» (`pillsJarvis()`), e a pesquisa procura também nesses três campos. Página pessoal: só no conjunto `privada` da nav e no cartão do `mrn-dashboard.html` — nunca no `index.html` nem na nav pública (mesmo padrão de `tarefas.html`/`tesouraria.html`; sem auth, como o resto). Viewport `device-width` + opt-in `shell-mobile` (usa-se ao telemóvel), sem `@media` próprios. **Fluxo de criação (Fase 1.1, Set/2026)** no cartão do topo, duas ações distintas: **Novo projeto** (campo de nome em destaque, ação principal: Enter/«Criar projeto» cria, abre logo a vista do projeto e dispara a sugestão automática de passos) e, por baixo, **Obrigação solta** (secundária: Enter cria; colar várias linhas cria várias — as linhas coladas nunca passam pelo `value` do `<input>`, que descarta `\n`; chip da duração por omissão, 30 min). O select "Sem projeto / + Novo projeto…" SAIU: a captura cria só soltas, e passos de projeto nascem na vista do projeto. **Sugerir passos** (botão na vista de projeto + automático ao criar): `GiocoSugestoes.sugerirPassos(nome)` → lista EDITÁVEL na caixa `#sugBox` (título, duração, select de dependência entre as linhas propostas, ✕ apaga com remapeamento das dependências, «+ Acrescentar linha», «Pedir outra sugestão»); NADA é gravado até «Criar N passos», que cria por ordem sequencial a seguir aos existentes (`sugerida:true`, origem continua `'manual'` — foi o Manel a confirmar), com as dependências mapeadas para ids reais (para trás vão no `set()` inicial; para a frente, um `set()` da folha `dependeDe` no fim) e `ultimoAvancoEm`. Editar um título retoca as `<option>` dos outros selects no sítio, NUNCA re-desenha a lista (o `change` dispara ao mudar de campo e um re-desenho nesse instante trocava o input para onde o foco ia). Falha da API (chave, quota, rede, JSON) → caixa de erro com o `.motivo` e o Decompor manual ao lado: a página funciona na íntegra sem a API. Uma resposta atrasada de um pedido antigo é ignorada (`sugPedido`); mudar de projeto/abrir Decompor fecha a caixa. **Contexto em texto livre** (Set/2026): textarea opcional (placeholder "Escreve tudo o que sabes sobre isto — o que já fizeste, o que te preocupa, o que falta decidir. Opcional.") por baixo do nome em «Novo projeto» (vai no `set()` inicial como `contexto`) e bloco «Contexto» editável na vista de projeto (um `set()` na folha `projetos/{id}/contexto` ao sair do campo — `blur` —, `null` quando fica vazio; estado "guardado dd/mm HH:MM"; o snapshot NÃO pisa o campo enquanto tem foco). «Sugerir passos» grava o que estiver no campo e passa-o em `opts.contexto` — vazio = comportamento só com o nome. **Atualizar passos** (Set/2026, atualização incremental): num projeto que JÁ tem passos o botão principal passa a «Atualizar passos» (`data-modo`; «Sugerir passos» só sem passos). Envia nome + contexto + abertos (id, titulo, ordem, duracaoPrevista, dependeDe) + concluídos (factos consumados) + anulados (não voltar a propor) via `GiocoSugestoes.sugerirAlteracoes` e recebe SÓ alterações `{acrescentar, remover, alterar}`, cada uma com o «porque». Caixa `#atzBox` agrupada por tipo, checkbox por alteração (todas ativas), botão «Aplicar N alterações» que recalcula com o que está marcado; três listas vazias → «Nada a alterar», sem UI de aprovação. Só ao aplicar: alterar = `update()` em `obrigacoes/{id}` só com os campos propostos; remover = NUNCA `remove()`, `update({estado:'anulada', anulado:true, anuladoEm, anuladoPorSugestao:true})`; acrescentar = `criarObrigacao` (`sugerida:true`, `dependeDe:[depoisDe]`) inserido a seguir à âncora (ou no fim) com a ordem 1..n de TODOS os passos recalculada e um `set()` na folha `ordem` só onde muda; depois `ultimoAvancoEm`. Um concluído nunca é tocado — o `normalizarAlteracoes` do módulo descarta ids fora dos abertos e a página volta a filtrar por aberto-do-projeto antes de escrever. A caixa da chave (`#sugChave`) é uma só e é MOVIDA para a caixa que a pediu (`mostrarChave`). Falha da API → erro na caixa, nada gravado, resto da página utilizável. **Local** (Set/2026): campo opcional `local` ∈ loja · computador · rua · telefone · null. O Manel NUNCA é obrigado a escolher — é sempre pré-preenchido pelo modelo e ele corrige quando está errado: (a) a sugestão/atualização de projeto pede `local` no JSON e a lista de aprovação tem um select por linha; (b) a captura de soltas cria IMEDIATAMENTE com `local:null` e só depois, em segundo plano, manda os títulos ao Gemini num único pedido (`classificarLocalEmFundo` → `S.classificarLocal`) e grava cada local com `update({local})` — sem chave, sem rede, quota ou JSON estranho fica null e NÃO se mostra erro nenhum (só `console.warn`); (c) em qualquer linha aberta a etiqueta É um `<select class="local-sel">` compacto (tracejado com "local?" quando não há) e mudar grava `update({local, localManual:true})` — a classificação em fundo nunca escreve por cima de `localManual` nem de um local já preenchido; (e) barra de chips "Local:" na vista principal (Todos por omissão) que filtra a próxima ação por projeto e as soltas com `G.casaLocal` — **uma obrigação sem local aparece SEMPRE**, o que fica de fora conta-se ("· N noutros locais", "(2 de 3)"). **Deteção de posição** (Set/2026, ver nó `mrnLocais`): `<details>` "Locais de referência" no fim da vista principal com «Estou aqui agora» (nome + tipo → `navigator.geolocation.getCurrentPosition` UMA vez → `push().set()` com raio 150), edição inline (um `set()` por folha nome/local/raio) e Apagar (`update({anulado:true, anuladoEm})`, nunca `remove()`). Ao abrir, quando há locais gravados, pede a posição UMA vez (`lerPosicao`, timeout 10 s + rede de segurança 12 s); dentro do raio de um local (`G.localMaisProximo`) aparece o aviso `#geoAviso` "Estás na X — N obrigações podem ser feitas aqui" (N = abertas com esse `local` exato) com o botão que aplica o filtro — NUNCA filtra sem clique. Permissão negada, GPS sem resposta ou fora de todos os raios → nada aparece. Só distância entre coordenadas, sem mapas nem serviços externos. **BLOCO 1 DA UX NOTION (Set/2026) — projeto = página, ação = sub-item.** O MODELO passou a ser explícito e **sem migração de dados nenhuma**: um **projeto** (`projetos/{id}`) é o equivalente a uma tarefa/página do Notion — é a unidade das vistas e abre-se como página; uma **ação** (`obrigacoes/{id}` com `projetoId`) é o equivalente a um sub-item — vive dentro da página e também dentro do cartão do projeto; uma **obrigação solta** (sem `projetoId`) aparece nas vistas como uma linha ao nível dos projetos, um projeto de uma só ação. Na interface diz-se «ações» dentro de um projeto (substituiu «passos» em todo o lado); «obrigações» é o conceito geral e o título da página. Uma ação de um projeto ANULADO ou apagado volta a contar como solta — o motor nunca esconde uma aberta.
**Cartão/linha de projeto (Vista Lista, a vista por omissão)**: título editável inline; pill do **prazo do projeto** (`projetos/{id}/prazo`) e pill do **estado calculado** (ver a precedência no `gioco-obrigacoes.js`); cálculos derivados na leitura e NUNCA gravados — progresso «3/7» com barra fina, horas restantes (`.num`, soma da `duracaoPrevista` das abertas, "2h30"), próximo prazo (o mais cedo entre o do projeto e os das ações abertas) e nº de ações bloqueadas. A **próxima ação** aparece sempre em destaque dentro do cartão, com as pills dela, e é concluível dali. Uma seta de toggle («nested in toggle» do Notion) expande TODAS as ações dentro do cartão com as mesmas mecânicas da página; fechado, o cartão mostra «+N ações» — **nunca esconde sem contar**. «Por decompor» tem fundo próprio e um botão **Decompor** que abre a página do projeto no fluxo existente (Gemini ou manual). Com todas as ações concluídas e o projeto por concluir aparece **«Concluir projeto?»** — exige clique e `confirm()`; **nada conclui um projeto automaticamente**. Uma solta é uma linha com check de concluir, pills de ação e `⋯` com **«Converter em projeto»**: cria `projetos/{novoId}` com o título, grava `projetoId` + `ordem:1` na obrigação (`update()` no caminho dela) e abre a página nova.
**Página do projeto** (painel `<aside id="painel">` à direita com rato, ecrã inteiro com `body.shell-touch`; `#painelExpandir` alterna para página inteira no desktop): título grande editável inline, **grelha de propriedades ao estilo Notion** (`<dl class="props">`: Estado, Prazo, Progresso, Horas restantes, Próximo prazo, Criado em — as editáveis são pills clicáveis), `contexto` com auto-save, lista completa de ações com inline/`⋮⋮`/`+`/`⋯`/drag e as pills, e **«Concluídas (N)»** num `<details>` no fim (nunca apagadas). Uma ação bloqueada mostra um **cadeado** cujo `title` diz de que ação depende; o `⋯` tem **«Depende de…»**, que lista as outras ações do projeto e grava `dependeDe` na folha. Fecha com Escape, clique fora ou ×. O URL ganha **`#projeto={id}`** (`history.pushState`) para o botão Voltar do iPhone fechar a página e o link ser partilhável; o `?projeto=` antigo continua a funcionar como deep-link inicial.
**Pills de propriedades das ações** (cartão, toggle e página): **Duração** («30 min», «1h30», `.num`) com seletor de 15/30/45/60/90/120 min mais campo livre — obrigatória, 30 por omissão; **Prazo** («Hoje», «Amanhã», o dia da semana nos próximos 7 dias, senão «12 out»), com atalhos Hoje · Amanhã · Próxima segunda · seletor de data · «Sem prazo», e cor de alerta quando é hoje ou está vencido; **Local** (ícone do sprite + Loja/Computador/Rua/Telefone e «Sem local»). Pills vazias (prazo e local) só aparecem em hover no desktop («+ Prazo»); **ao toque ficam sempre visíveis como ícone discreto** — sem hover não havia como as descobrir. O seletor é popover com rato e **bottom sheet** (`#sheet`) sem hover: o critério é o HOVER (`body.shell-touch`), **nunca a largura** — é por isso que a página continua sem um único `@media` próprio. Gravar é `set()` na folha; **limpar um prazo ou um local é `remove()` APENAS na folha desse campo**. Definir OU limpar o local à mão grava `localManual:true`, e a classificação em fundo do Gemini escreve `local` numa **transaction na folha** que aborta se a folha já tiver valor ou se o registo tiver `localManual` (a folha irmã é lida do snapshot vivo — o `local` em si fica atómico). As mesmas pills de prazo servem para o prazo do projeto.
**Barra da vista**: separadores **Lista · Quadro · Anulados**, pesquisa, **Filtro**, **Ordenar**, **Agrupar** e o `+`. A pesquisa é em tempo real nos títulos de projetos, ações e soltas E no `contexto`; um projeto aparece se ele ou alguma ação casar, e nesse caso **o toggle abre sozinho e a ação encontrada fica realçada**. Filtros: Estado (multi) · Prazo (Vencido, Hoje, Esta semana, Sem prazo) · Local (multi, aplica-se às ações ABERTAS, e uma obrigação sem local aparece SEMPRE) · Tipo (Projetos, Soltas). Ordenar por: Próximo prazo (por omissão) · Estado · Horas restantes · Criado em · **Manual** (arrastar projetos, campo `projetos/{id}/ordem`, com backfill ao renumerar). Agrupar por: Nenhum · Estado · Prazo. **REGRA DE CONFIANÇA**: com filtro ou pesquisa ativos aparece a faixa sticky `#faixaEsconde` — «N projetos e M soltas escondidos pelo filtro · Limpar»; **nunca se esconde em silêncio**, e **grupos vazios continuam na lista com contador 0**, não desaparecem. As concluídas ordenam-se sempre no fim e, com «Agrupar: nenhum» ou «por prazo», vivem num `<details>` «Concluídos (N)» no fim (com «por estado» ficam na coluna Concluído).
**Quadro**: os cartões são projetos e soltas com o mesmo conteúdo compacto da Lista (sem toggle; a próxima ação à vista). Colunas por **Estado** ou por **Prazo**, conforme o Agrupar. Agrupado por PRAZO, arrastar entre colunas altera o prazo: Hoje → hoje, Esta semana → próxima sexta, Sem prazo → `remove()` da folha; **«Vencido» e «Mais tarde» abrem o seletor de data em vez de adivinhar**. Agrupado por ESTADO as colunas são calculadas e **não aceitam drop** — a única excepção é «Concluído», que abre a confirmação de concluir e, se faltarem ações, avisa quantas são sem concluir nada.
**Vistas guardadas** (nó `obrigacoesVistas/`): filtro, ordenação, agrupamento e colapsos são gravados por vista com `update()`, para ficarem iguais no iPhone e no computador. **A pesquisa NÃO se guarda** — um filtro de texto esquecido entre sessões esconderia trabalho.
**REDE DE SEGURANÇA**: toast **«Desfazer»** durante 6 s depois de concluir (ação ou projeto), anular, mover, converter, alterar uma propriedade ou reordenar; desfazer repõe **exactamente** o valor anterior com `update()`/`set()` nas folhas e nunca `remove()` num registo. **Cmd/Ctrl+Z** desfaz a última ação enquanto o toast estiver visível e o foco não estiver num campo de texto. Separador **Anulados**: projetos, ações e soltas com `anulado:true`, mais recentes primeiro, com a data de anulação; **Restaurar** grava `anulado:false` + `restauradoEm` mantendo o `anuladoEm` como histórico, e restaurar um projeto anulado em cascata OFERECE (com `confirm()`) restaurar também as ações anuladas nessa cascata — as que têm `anuladoPorProjeto:true` e o mesmo `anuladoEm` ± 5 s.
Mantêm-se tal e qual: a captura no cartão do topo (Novo projeto com contexto + Obrigação solta, colar várias linhas), **Sugerir/Atualizar ações** pelo `gioco-sugestoes.js` (a resposta NUNCA é gravada directamente), Decompor manual, anulação do projeto em cascata (`anuladoPorProjeto:true` + o MESMO `anuladoEm`; primeiro as ações, o projeto por último), edição inline com `render()` suspenso enquanto há foco (`edicaoAtiva`/`renderPendente`), a linha temporária que só existe no DOM até Enter com texto, os locais de referência (`mrnLocais/`) com a deteção de posição que **nunca filtra sem clique**, e a barra fina `#topoFino` ao fazer scroll. O drag ao toque foi endurecido para iOS: `touch-action:none` + `-webkit-touch-callout:none` + `user-select:none` na pega, long-press de 350 ms, **tolerância de 10 px**, `setPointerCapture`, `pointercancel` como fim limpo e caminho separado do drag HTML5 do rato. Não há `.gio-toggle` na página — não existe nenhum controlo binário (os filtros são chips). Toda a lógica pura vive no `gioco-obrigacoes.js`. FORA desta fase: moldura do dia, janela de tempo, recorrência, alimentadores automáticos, Outlook, ligação a pagamentos/faturas/contagens | Só Manel |
| `jarvis.html` | Só reencaminha para `obrigacoes.html#jarvis` (Nov/2026: o Jarvis passou a viver DENTRO das Obrigações — uma só ferramenta). Fora da nav e na lista de excepções do `verifica-shell.sh` | — |
| `gioco-jarvis.js` | **Jarvis dentro da `obrigacoes.html`** (`GiocoJarvis.montar(el, {tituloItem})`, Nov/2026). O Jarvis (assistente pessoal do Manel) vive num Cloudflare Worker (`secretaria.eatgioco.workers.dev`) e fala pelo Telegram; a LISTA dele É o nó `obrigacoes/` (ver o nó: campos `quem`, `situacao`, `notas`, `origem:'jarvis'`) — o Worker lê e escreve lá directamente, e a página vê as mudanças pelo listener de sempre. Este módulo NÃO toca no Firebase: mostra a **conversa** (o MESMO fio do Telegram; escrever aqui entra no fio e a resposta chega aos dois sítios) e os **lembretes** (vivem no Worker porque é ele que os dispara; `item_id` = chave da obrigação, traduzida em título pelo `tituloItem`). API do Worker, cabeçalho `X-Chave-OS`: `GET /api/os/estado?conversa=N` → `{agora, lembretes:[{id,texto,quando,item_id,estado:'agendado'|'sem_resposta'}], conversa:[{id,de:'manel'|'jarvis',texto,quando,canal}], a_pensar}`; `POST /api/os/acao {nome,input}` (só `cancelar_lembrete`/`resolver_lembrete` a partir daqui); `POST /api/os/mensagem {texto}`. A chave NUNCA vai para o repo (é público): vive só no `localStorage 'jarvis.os.chave'`, colada uma vez. 401/403 → pede a chave; 404 → «ainda não tem a ligação ao OS instalada». Polling de 30 s, 4 s durante 5 min depois de enviar; pára com o separador escondido. Testes: `scripts/testa-obrigacoes-jarvis.js` (Playwright + shim do Firebase + API simulada; verifica ZERO escritas no Firebase) | — |
| `calendario.html` | Agenda pessoal (Set/2026): vistas Mês / Semana / Dia, eventos manuais no nó `eventos/` (criar, editar, anular por flag — nunca `remove()`). Modal é o `giocoModal` do shell. Preparada para fontes futuras: o render nunca toca no Firebase, recebe uma lista normalizada `{id, titulo, data, diaInteiro, horaInicio, horaFim, categoria, notas, origem, editavel}`; hoje só existe a fonte `manual` (`editavel:true`). Atalhos ← → T M S D N; vista persistida em `localStorage 'calendario.vista'`. **Camada Pagamentos** (Set/2026, SÓ leitura): fonte `'pagamentos'` via `gioco-pagamentos.js` + `gioco-compromissos.js` sobre os cinco nós da tesouraria (`paymentRequests`, `compromissosFixos`, `pagamentosConcluidos`, `recibos`, `pessoas` — lidos com `on('value')`, nenhum escrito); uma entrada por linha de pedido com prazo (`pag:payreq:{ticketId}~{lineIdx}`) e uma por ocorrência de compromisso dos meses visíveis (`pag:fixo:{id}_{AAAA-M}`), `editavel:false`, chips `--blush` com valor (✓ e esbatido quando pago), secção "Pagamentos" no painel do dia com total pendente, detalhe só de leitura no `giocoModal` com "Abrir na Tesouraria" (`tesouraria.html?dia&chave`). Toggle na barra (`localStorage 'calendario.camada.pagamentos'`, ligado por omissão) e "N sem data" para linhas sem prazo. Duplicados pedido/compromisso aceites (mesma decisão da tesouraria). O dashboard continua a contar só eventos manuais. **Set/2026:** formulário, validação e escritas passaram para o `gioco-eventos.js` (a página só decide a data por omissão e desenha). **Deep-link** `?dia=AAAA-MM-DD[&evento=ID]` (mesmo padrão da tesouraria, usado pelo dashboard): `dia` → vista Mês nesse mês com o painel do dia aberto; `evento` → abre o modal de edição no primeiro snapshot de `eventos/` em que o id existe e não está anulado (uma só vez; inválido ou anulado é ignorado); sem parâmetros nada muda. **Camada Outlook** (Set/2026, SÓ leitura): segunda camada, no mesmo padrão da dos pagamentos (`.camada-btn` + `aria-pressed` + `localStorage 'calendario.camada.outlook'`), mas **DESLIGADA por omissão** — obriga a sessão Microsoft e não vai buscar nada sem pedido explícito. Sem sessão, o mesmo botão mostra "Ligar Outlook"; com sessão, um botão ao lado abre o painel da conta no `giocoModal` (email + "Desligar conta", que é local — ver `gioco-outlook.js`). Os eventos vêm do `gioco-outlook.js` já normalizados (`origem:'outlook'`, `editavel:false`) e entram em `listaParaRender()` como terceira fonte; carregam-se pelo intervalo visível (`intervaloVisivel()`, fim exclusivo) e recarregam ao mudar de mês/semana/dia, com cache por intervalo — um erro do Graph fixa o intervalo na mesma para não martelar a API em ciclo com o render que ele próprio provoca, mostra um "Outlook sem resposta" discreto na barra e **nunca bloqueia o render**. Cor: par neutro `--out-bg`/`--out-ink` local (derivado da família `--line`/`--muted`, com par `[data-theme="dark"]`) — as seis superfícies de selo estão tomadas pelas categorias e o `--blush` é dos pagamentos, por isso a camada de leitura é cinzenta de propósito. Clicar abre o detalhe SÓ de leitura (mesmo padrão do dos pagamentos) com "Abrir no Outlook" para o `webLink` em nova janela — NUNCA o formulário de edição. **Videochamada** (Set/2026): com `extra.reuniao` (detectada no `gioco-outlook.js`), o chip / bloco / painel do dia levam o ícone `i-video` pela mesma porta do `i-store` (`iconeReuniao()`, 14px inline, CSS já existente em `.ev-chip .icon, .ev-bloco .icon, .dia-item-t .icon`) e o `title` do chip ganha o nome do serviço; o modal mostra a linha "Videochamada" e um botão **Entrar na reunião**. Ordem do rodapé: `[Fechar] [Entrar na reunião] [Abrir no Outlook]` — com reunião, o "Entrar" fica `.btn-add` e o "Abrir no Outlook" desce a `.ev-btn-outline` (a acção provável é entrar, e dois botões vermelhos lado a lado eram indistintos); sem reunião, o "Abrir no Outlook" continua primário. Quando o campo Local é **só** o URL da reunião, a linha "Local" não se mostra (redundante ao lado do botão); com texto à volta, mostra-se. O modificador `.pag-detalhe.out-detalhe` alarga a coluna de labels para 112px — "Videochamada" não cabia nos 90px do modal dos pagamentos, que fica intocado. **Diagnóstico e iOS** (Set/2026): o botão da camada reflecte o `GiocoOutlook.estado()` — "A verificar…" (desactivado) enquanto o `handleRedirectPromise` não assentar, "Abre no Safari" (desactivado) numa webview, "Ligar Outlook", ou "Outlook". O `#outErro` deixou de ser um `<span>` com `title=` e passou a **botão clicável** que abre um `giocoModal` de diagnóstico com o errorCode E o errorMessage completos, redirectUri, href, ambiente, versão do MSAL, UA e stack, mais um botão "Copiar" (com recurso a selecionar o texto quando o clipboard falha) — no telemóvel não há consola nem hover, e antes disto um login falhado mostrava três palavras e mais nada. A página guarda o objecto de erro INTEIRO (`outErroObj`), nunca uma string derivada, e mostra o `errorMessage` (que antes era deitado fora em favor do `errorCode`). **O `GiocoOutlook.init()` corre FORA do `autenticarEContinuar`**, em paralelo com o Firebase: são duas autenticações independentes e nenhuma pode esperar pela outra — dentro do callback, o `handleRedirectPromise` ficava até 8 s à espera do Firebase (ou para sempre, se ele falhasse) e o regresso do login da Microsoft ficava por processar sem ter nada a ver com a Microsoft. A página liga-se ao `pronto()` para voltar a desenhar quando o estado assentar. LIMITAÇÃO conhecida: a UI da camada continua a nascer dentro do bootstrap da página, que exige Firebase — como exige para o calendário todo; o que ficou independente é o arranque do MSAL e o processamento do redirect. A cor por fonte vive numa só função, `paleta(item)`, e o clique em `[data-id]` ramifica por **origem** (`pagamentos` → detalhe, `outlook` → detalhe, resto → edição), não por `!editavel`: uma quarta camada só de leitura acrescenta um ramo e uma fonte, sem refactor. **Telemóvel** (Set/2026, ver a regra "shell desktop-first" na secção de identidade visual): barra de datas sticky, vistas Agenda / Dia / Mês, bottom sheets e modais a ecrã inteiro — só CSS dentro do `@media (max-width:767px)` e o JS por `ehMobile()`. **Outlook ao telemóvel** (Set/2026): o atalho no ecrã principal do iPhone (`apple-mobile-web-app-capable`) corre com um UA SEM "Safari", igual ao de uma WKWebView — a `detetarAmbiente()` recebe agora `standalone` (`navigator.standalone` / `display-mode`) e deixa de o tratar como webview; o erro do regresso do redirect (`GiocoOutlook.erroDoRedirect()`) e os erros de login/Graph mostram o TEXTO no `#outErro` (`registarErroOutlook()`, sempre com `console.error` do objecto inteiro), e um redirect que traz sessão liga a camada de imediato, como o ramo do popup. Eventos com `ligacao.tipo === 'lojaPedido'` levam o ícone `i-store` antes do título (chip, bloco horário e painel do dia, sem categoria nova) e o modal de edição mostra por cima do formulário o bloco só de leitura "Pedido da loja" (descrição truncada a 200, pessoa, zona — lidos de `lojaPedidos/{id}` com um `once('value')`; "Pedido apagado na loja" se já não existir) com link "Ver no dashboard →" para `mrn-dashboard.html#cardPedidos` — a única página além da tesouraria/conta-bancaria autorizada a linkar o dashboard. **Comunicado à loja** (Set/2026): eventos com o sub-objeto `comunicado` levam o ícone `i-message-square` pela mesma porta do `i-store`/`i-video` (`iconeComunicado()`: chip, bloco horário, painel do dia e Agenda) e " · Comunicado à loja" no `title` do chip — indicador discreto do que já está partilhado com a equipa; a categoria não conta, só a presença do sub-objeto | Só Manel |
| `conta-bancaria.html` | Movimentos e saldo de uma conta (`?conta={slug}`) | Só Manel |
| `dashboard.html` | **Novo dashboard privado do Manel** (Set/2026), em teste em paralelo com a `mrn-dashboard.html`; **substituição pendente de decisão do Manel** — nesta fase não substitui nada. Só no conjunto `privada` da nav (entrada "Dashboard", logo a seguir a Home); nunca no `index.html` nem na nav pública. **100 % LEITURA**: zero `set()`/`update()`/`push()`/`remove()` (verificado com um shim do SDK que regista escritas: nenhuma). Blocos: cabeçalho ("Olá, Manel" em Antonio + data por extenso + círculo "MN" decorativo) · pesquisa de páginas (filtra `GIOCO_NAV_CONJUNTOS` público + privado no cliente; Enter abre o 1.º; X limpa; enquanto há texto os blocos escondem-se) · 4 lançadores no padrão dos `.tool-btn` da `caixa.html` (círculo 64px, sombra sólida, afunda no `:active`; Obrigações primário a `--red`; "Mais" abre uma folha inferior com todas as páginas em 2 colunas) · HERO Posição Financeira (superfície `color-mix(var(--mustard) 12%, var(--white))`, raio 24) · Último dia importado (`vendasDiario/{mês}` com `orderByKey().limitToLast(1)` do mês corrente para trás até 12 meses, `resumo.bruto`; comparação com D-7 lida só nesse nó; nunca escreve "hoje") · Próxima ação (`GiocoObrigacoes.vistaProximaAcao`, 3 visíveis + "+N outras abertas · total") · Próximo pagamento (1.ª linha de `linhasCombinadas()`; expande detalhe só de leitura; **sem barra de etapas** porque os dados só têm pendente/concluído) · paridade com TODOS os cartões da `mrn-dashboard.html`. Viewport `device-width` + `shell-mobile`, e **UM `@media (max-width:768px)` próprio** (pedido explícito do Manel na spec: uma coluna + barra inferior fixa Início · Vendas · [Obrigações 64px] · Tesouraria · Calendário, com safe-area; aí a barra do shell-mobile e o pin são escondidos SÓ nesta página) — ver a regra "shell desktop-first" na secção de identidade visual. `formatEuro` é o da mrn ("1234.56€") de propósito, para os dois painéis se compararem ao cêntimo texto a texto. **LÓGICA DUPLICADA da `mrn-dashboard.html`** (copiada tal e qual, a limpar na troca): helpers (`escapeHtml`, `pad2`, `formatDateDDMMYYYY`, `ddmmyyyyToIso`, `formatEuro`, `formatDataCurta`, `tempoRelativo` — a 2.ª declaração da mrn, a que vale —, `dataHoraCompleta`, `normalizarTexto`, `hojeMeiaNoite`, `parseMontante`, `ordenaPorPrazo`), `linhasPendentes`/`linhasCompromissosFixos`/`linhasCombinadas` + `dentroDoPeriodo` + totais de `renderPagamentosCard` (as linhas planas vêm do `gioco-pagamentos.js`, que é o extracto verbatim das funções inline da mrn), `renderObrigacoesDash`, contagem de eventos de hoje, todo o bloco Instagram (`igCompacto`, `igSomaJanela`, `igSparklineHtml`, `igMelhorPost`, `renderInstagramDash`, `tempoRelativoIg`), Tarefas (`construirHojeDash`, `renderTasks` e helpers), Pedidos (`renderPedidosDash`, `buildPedidoHtml`, `eventoAtivoDoPedido`), Depósitos (`listaMovimentosDeposito`, `liquidoDeposito`, `depositosPendentes`, `depositosHistorico`, `devolucoesPorAlocar`, `renderDepositosCard/Detalhe`, `renderCofreDashboard`, `renderSaldoBanco`), Contas (`resumoContas`, `renderCartaoContas`), Posição Financeira (`pfContaValida`, `renderPosicaoFinanceira`), Armazenamento (`calcularArmazenamento` + `TAMANHO_MEDIO`), Vendas do mês (`carregarCartaoVendas`) e Centro de Controlo (IIFE `renderCC`). **INVENTÁRIO DE PARIDADE** (o que a mrn tem → como fica aqui): Contas Bancárias ✓ · Posição Financeira ✓ (hero; switch "incluir caixa" era só memória lá e continua só memória) · Centro de Controlo ✓ · Vendas (mês) ✓ · Reconciliação POS↔TPA (link) ✓ · Calendário ✓ · Obrigações ✓ (fundido no "Próxima ação") · Instagram ✓ · Google Reviews (placeholder) ✓ · Pagamentos ✓ **sem** "Novo Pagamento", Copiar, "Pagar" e "Marcar como pago" (escritas) · Tarefas ✓ **sem** o campo de criar (escrita) · Pedidos da Loja ✓ **sem** select/Guardar/Agendar (escritas) · Depósitos ✓ com o detalhe (saldo real, cofre, por alocar, pendentes, histórico) em `<details>` **sem** Marcar depositado / Alocar / Devolver / Reconciliar (escritas — e a reconciliação automática dos depósitos NÃO corre aqui) · Armazenamento ✓ · Notificações ✓ só as não lidas, **sem** marcar lida / limpar todas, e **sem gerar** notificações (a mrn gera-as em `notificacoes/` ao abrir) · quicklinks ZoneSoft/TaxDome/ABanca/Revolut ✓ | Só Manel |
| `reconciliacao.html` | **Reconciliação** (reescrita completa em 10 Set/2026), privada, em DOIS CARTÕES: o ÚNICO ponto de entrada é o cartão no `mrn-dashboard.html` (não está no `index.html` nem em `GIOCO_NAV_CONJUNTOS`; o back-link para o dashboard está na lista de excepções do `verifica-shell.sh`). **Deixou de ser só-leitura**: escreve descartes (`reconciliacaoDescartes/`) e resoluções (`reconciliacaoResolvidos/`) — ver esses nós abaixo; os ficheiros carregados continuam só em memória, nunca gravados. A reconciliação da CAIXA (contagens do OS/`caixaContagens`) SAIU desta página — vive só na `caixa.html`. Nomes visíveis: **POS, TPA ABANCA, TPA VERIFONE** — `OU`/`CD` do SAF-T e `INTERCARD`/`FECHO TPA` do banco são chaves internas (`MEIOS` no topo). **Cartão A "Reconciliações Base" — sem ficheiros**, só `vendasDiario/{mês}` (`porPagamento`) e `contasBancarias/{abanca,revolut}/movimentos` (só CRDT), lidos com `once()`. `atribuirCreditos(meio)` faz a MESMA atribuição crédito↔dia de sempre (greedy exacto ao cêntimo → componentes ligadas pela janela do banco → `emparelhar` 1:1 quando dias e créditos batem em número, minimizando a diferença) mas o resultado mostrado é sempre o Δ CRU: Faturado POS − Creditado Banco, sem repor comissão nem intervalos. Δ% = Δ/Faturado POS. **Estado** (`classificarItemA`, banda `BANDA_OK` por TPA, documentada no cabeçalho do `<script>`): OK dentro da banda calibrada na comissão observada (TPA ABANCA −0,3 % a 1,2 %; TPA VERIFONE −0,3 % a 0,3 %, crédito bruto); acima → A Menos; abaixo → A Mais; quando a atribuição não resolve 1:1 (componente com vários dias E vários créditos sem correspondência clara) → Ambíguo, seja qual for o Δ%. Dias ainda dentro da janela de espera do banco ou anteriores ao início do extrato ficam "não verificável" e não aparecem na lista. Totais: A menos (total), A menos TPA ABANCA, A menos TPA VERIFONE — sempre excluindo as linhas descartadas. Filtro único (`filtroA`): **Não Reconciliados** (só A Menos, por omissão) · Todos os meses · cada mês. **Descartar**: botão por linha → formulário inline (motivo obrigatório + autor) → `reconciliacaoDescartes/{chave}.set()`, chave = `{dias.join('_')}~{mec}` (ex. `2026-09-04~OU`); as descartadas saem dos totais e da lista, com contador "Ver N descartados" e botão "reactivar" (`update({anulado:true, anuladoEm})` — nunca `remove()`; descartar de novo depois de reactivada faz outro `set()` completo, que limpa a flag). **Cartão B "Não Reconciliados Detalhe"**: quatro uploads (SAF-T · TPA ABANCA · TPA VERIFONE · Fecho de Caixa ZS, que aceita também a Listagem de Sessões — tipo detectado pelo cabeçalho em `parseZsbms`) com selecção múltipla, acumulação (`reconstruir()`, dedupe por origem) e, por linha, as datas identificadas como A Menos no cartão A que ainda não têm ficheiro dessa origem. O Fecho de Caixa fica só como registo — não entra no casamento (a reconciliação de caixa saiu daqui). SAF-T (`parseSaft`) extrai agora também os artigos de cada `<Invoice>`: `linhas:[{descricao, quantidade}]` de `<Line><ProductDescription>/<Quantity>`. Lista: só os dias A Menos (não descartados) do cartão A, expansível, com as vendas sem cobrança desse dia (Data, Hora, Talão, Valor, Artigos). **Algoritmo do casamento** (`casarDiaMeio`, por dia e por TPA, pela ordem exacta): 1) `casarGlobal` — TODOS os pares (documento, transação) com o mesmo valor em ±60 min, ordenados por distância temporal crescente, atribuídos saltando os já usados (nunca greedy por documento em ordem cronológica); 2) `casarAlterado` — sobre o resíduo do passo 1, ±3 min, valor diferente, só quando sobra exactamente 1 candidato de cada lado (gorjeta); 3) `casarDividida` — sobre o resíduo do passo 1 (não do 2), ±5 min, N transações cuja soma bate com um documento, tolerância 5 cêntimos por parcela (conta dividida); 4) o que sobra dos três passos, confirmado que também não bate com o mesmo valor em ±60 min numa transação livre do OUTRO terminal (`vendasSemCobrancaDoDia`) → venda sem cobrança. **Resolver**: botão por venda → formulário inline (razão obrigatória + autor) → `reconciliacaoResolvidos/{chave}.set()`, chave = `InvoiceNo` com `/` trocado por `~` (ex. `FS 1A2601~3970`); resolvidas ficam visíveis esbatidas com a razão à vista, fora do total "por resolver". Anular seria por flag, nunca `remove()` (sem botão de anular na UI ainda). Ficheiros de teste em `_teste/` (ignorado pelo git) | Só Manel |
| `mrn-dashboard.html` | Dashboard privado (inclui a **alocação de devoluções de depósito**: bloco "Devoluções por alocar" na secção Depósitos Bancários, modal que lista os levantamentos pendentes com líquido suficiente, e o botão "↩ Devolver à caixa" que cria a entrada já alocada — ver o nó `caixaMovimentos`): contas bancárias, vendas, pagamentos e compromissos, tarefas, pedidos da loja espelhados, depósitos bancários e reconciliação, central de notificações, armazenamento, e placeholders (Calendário Outlook, Instagram, Google Reviews). **Cartão Obrigações** (Set/2026, Vista Rápida, a seguir ao Calendário, SÓ leitura de `obrigacoes/` + `projetos/`, cálculo do `gioco-obrigacoes.js`): nº de abertas (badge), nº de projetos parados > 14 dias, as 3 próximas ações (`vistaProximaAcao` — projetos + soltas, reordenadas) e um contador "+N outras abertas" = total de abertas − as 3 mostradas (nunca esconde sem contar); link para `obrigacoes.html`, o ÚNICO ponto de entrada além da nav `privada`. **Cartão Posição Financeira** (Set/2026, Vista Rápida, a seguir a Contas Bancárias, SÓ leitura): total disponível = contas EUR com sincronização < 48 h (`resumoContas()`, a mesma função pura que alimenta o cartão Contas Bancárias) + por depositar (`depositosPendentes()`/`totalLiquido()`, os DOIS nós) + cofre (`saldoCofreDashboard()` → `GiocoCaixa.saldoCofre`); a caixa (`GiocoCaixa.saldoVivoCaixa` sobre `caixaContagens` — listener novo, só leitura — + `caixaMovimentos`) fica num bloco à parte com a nota do fundo de maneio e só entra no total com o switch "Incluir caixa no total" (off por omissão, estado só em memória). Parcela sem dados (conta não ligada / sync antiga / listener sem resposta / caixa sem contagem) fica "Sem dados", FORA da soma, e listada no subtítulo — nunca vale 0; o cofre sem movimentos é 0 válido. **Cofre** (Set/2026, ver nó `cofreMovimentos`): a página lê também `cofreMovimentos` com listener próprio e só reconcilia depois de os dois nós (`caixaMovimentos` + `cofreMovimentos`) estarem carregados. Um depósito bancário pendente pode ter origem em qualquer um dos dois — `listaMovimentosDeposito()` devolve a união, cada item marcado `origem:'caixa'|'cofre'`, e `refDoMovimento(item)` dá a ref certa para QUALQUER escrita (marcar depositado, reconciliação automática, alocação de devoluções, "Devolver à caixa"); as tabelas de pendentes/histórico e a lista "Devoluções por alocar" mostram a origem num badge discreto. Alocar uma devolução a um levantamento funciona entre nós diferentes (cada lado escreve no seu próprio nó). Linha "No cofre: X,XX€" na secção de Depósitos Bancários com o saldo cumulativo do cofre e a data do último movimento — informativa, NÃO entra no total de pendentes nem no cartão. **Agendar pedidos da loja** (Set/2026): no cartão Pedidos, cada pedido sem evento ativo (e não fechado) tem o botão "Agendar", que abre o formulário do `gioco-eventos.js` pré-preenchido (título = descrição truncada a 80 sem cortar palavra, dia inteiro, categoria `loja`, notas com pessoa/zona/prioridade + descrição completa, data por escolher) e grava `eventos/` com `origem:'lojaPedido'` + `ligacao:{tipo:'lojaPedido', id}`; a seguir escreve `lojaPedidos/{id}/eventoId` e `agendadoEm` (dois `set()` por campo — as únicas escritas novas no nó; se falharem o evento fica criado e o cartão mostra uma linha de erro, e um novo Agendar cria outro evento — aceite). Com evento ativo mostra o chip `.status.ok` "Agendado dd/mm[ HH:MM]" (link `calendario.html?dia&evento`) e "Reagendar" (cria evento novo e substitui o `eventoId`; o antigo NÃO é anulado automaticamente). Pedidos `feito`/`não avançar` mostram o chip se houver evento ativo mas não o botão. O snapshot de `eventos/` do cartão Calendário vive em `eventosPorId` e re-renderiza o cartão de pedidos: anular o evento no calendário faz o botão voltar sem escrever nada no pedido. O `update({estado, respondidoEm, resposta})` e a central de notificações não mudaram | Só Manel |

## Páginas públicas

Páginas servidas pelo GitHub Pages para CLIENTES, não para a equipa. Vivem fora do
`gioco-shell` de propósito: não têm sidebar, não ligam a nenhuma página do OS, não
tocam no Firebase e estão na lista de excepções do `scripts/verifica-shell.sh`.

| Ficheiro | O que é |
|---|---|
| `menu-en.html` | **Menu em inglês**, aberto pelo **QR code impresso** que está na loja (Rua de São Bento 154) |
| `menu-en-web.html` | Versão alternativa do mesmo menu, que poderá substituir a de cima no futuro. Já tem excepção no `verifica-shell.sh` |

**O nome e o caminho do ficheiro NUNCA podem mudar.** O QR code está IMPRESSO e aponta
para `https://eatgioco.github.io/menu-en.html`. Renomear, mover para uma subpasta ou
apagar o ficheiro parte todos os QR codes já impressos e em uso na loja — não há
redirect a apanhar isso (o GitHub Pages não serve regras de reescrita). Se um dia a
`menu-en-web.html` ganhar, ela é que passa a ser copiada PARA `menu-en.html`; o URL
público mantém-se.

**A versão actual mostra as imagens dos menus impressos** (PDFs corrigidos em
21/09/2026): cinco JPEG embutidos em base64 no próprio HTML (~1 MB no total, sem
pedidos de rede para além das fontes) — capa, focaccias e sides/maritozzi na secção
`#food`, e dois de bebidas na `#drinks`. Os separadores Food/Drinks são âncoras
(`#food`/`#drinks`) com `scroll-behavior:smooth`, e um `IntersectionObserver` marca o
separador activo. O `<meta name="viewport">` NÃO tem `user-scalable=no` nem
`maximum-scale`: o zoom com os dedos tem de continuar livre, que é como se lê a letra
pequena de um menu fotografado.

**Para actualizar preços**, substitui-se o ficheiro mantendo exactamente o mesmo nome
(novas imagens dos PDFs corrigidos, mesmo HTML à volta). Não se cria `menu-en-v2.html`
nem se acrescenta querystring: o QR impresso não muda.

A página é pública mas **não entra na navegação**: não tem cartão no `index.html`, não
está em `GIOCO_NAV_CONJUNTOS` e nenhuma página do OS lhe aponta. Quem lá chega, chega
pelo QR.

## Nós Firebase (RTDB)

```
suppliers             — fornecedores. Campos (compras.html): nome, categoria, contacto,
                         telefone, email, emailord, produtos, iban, banco, prazoEntrega,
                         valorMinimo, condicoesPagamento, morada, plataformaEncomenda,
                         whatsappEncomenda, notas, favorito. Desde Set/2026 também
                         nif (string, 9 dígitos; campo "NIF" da ficha) e aliases (array
                         de strings — nomes tal como o OCR os leu em faturas já ligadas a
                         esta ficha; máx. 10, dedupe por normalizeNome). A ficha grava
                         com update() (nunca set no nó): aliases sobrevive a uma edição
                         da ficha. QUEM ESCREVE nif/aliases: compras.html (o campo NIF e
                         o ✕ de cada alias no cartão, que grava o array sem ele) e a
                         leitura-faturas.html (aprenderFornecedor: nif só quando a ficha
                         não tem E a nifOrigem da fatura é de confiança —
                         vendorTaxId | etiqueta | pt | manual, ver gioco-faturas.js;
                         'generico'/ausente só mostra "NIF sugerido" com botão "Usar na
                         ficha" — um nif diferente do lido NUNCA é sobrescrito, fica o
                         aviso "NIF lido não coincide com a ficha" no cartão; alias só
                         quando o texto lido não bate nem com o nome nem com nenhum
                         alias). O match (gioco-faturas.js) é NIF → nome/aliases → null.
                         faturasProcessadas/{id} ganhou nifTexto (string|null),
                         nifCandidatos (array|null), nifOrigem ('vendorTaxId'|
                         'etiqueta'|'pt'|'generico'|'manual'|null — 'manual' quando o
                         NIF foi escrito à mão no modal de edição), multiPagina
                         (true|null) e fornecedorMatchVia ('nif'|'nome'|'manual'|null);
                         as faturas antigas não os têm e todo o código aguenta a
                         ausência (nifOrigem ausente = não confiável para a ficha). RECONCILIAÇÃO RETROATIVA
                         (leitura-faturas.html, bloco colapsável "Faturas sem
                         fornecedor" no topo, só visível quando há faturas com
                         fornecedorIdEncontrado nulo ou a apontar para uma ficha que já
                         não existe): agrupa por normalizeNome(fornecedorTexto), mostra
                         nº e total, <select> + "Aplicar a N faturas" (confirmação com o
                         nº exacto) → update({fornecedorIdEncontrado,
                         fornecedorMatchVia:'manual'}) em cada faturasProcessadas/{id},
                         depois UMA aprenderFornecedor com a fatura mais recente do
                         grupo. Segunda passagem grátis a seguir a qualquer aprendizagem
                         (também ao guardar o modal de edição): as por resolver com
                         nifTexto/nifCandidatos voltam ao match e só a via 'nif' é
                         aplicada sozinha. "Reler ficheiro" por grupo (só para faturas
                         sem NIF gravado): faturasArquivo/{id} → File → GiocoFaturas.ler
                         → update de nifTexto/nifCandidatos apenas; gasta 1 página da
                         quota Azure F0 (500/mês) por fatura — aviso no botão e
                         confirmação, uma de cada vez com progresso, NUNCA automático nem
                         em lote sobre todas. O modal de edição tem o campo "NIF lido"
                         (só dígitos). O cartão mostra o nome da FICHA com match (o texto
                         lido fica na linha "Lido: «…» · NIF …") e o selo indica a via.
                         A caixa.html passa {nif, nifCandidatos} ao match e guarda-os
                         em caixaMovimentos/{id}/fatura. BACKFILL DE NIFs (Set/2026,
                         gioco-nif-backfill.js + botão "Preencher NIFs em falta" no
                         mesmo bloco da leitura-faturas.html, visível sempre que há
                         fichas sem nif): o caso inverso — fatura já ligada, ficha sem
                         nif. Uma fatura por fornecedor (a mais recente; grátis se já
                         tem nifTexto, senão 1 página Azure), confirmação explícita
                         com a contagem de páginas, sequencial, "Parar", fila continua
                         em erro; escreve nifTexto/nifCandidatos na fatura e o nif na
                         ficha só via aprenderFornecedor. Nunca remove() nem set() em
                         suppliers/{id}
paymentRequests       — pedidos de pagamento (status: pendente / concluido / anulado).
                         A forma de um pedido NOVO é montada SÓ no gioco-pagamento-novo.js
                         (pedidoFornecedor / pedidoAvulso): { date 'DD/MM/AAAA' (criação),
                         status:'pendente', origem ('fornecedor' | 'avulso'), e só nos de
                         fornecedor numeroReferencia 'N/MM/AA' + criadoPor + criadoPorId;
                         lines:[{ fornecedor (NOME — no avulso é a descrição livre),
                         montante (string com ponto, '120.5'), prazo 'DD/MM/AAAA',
                         referencia, iban, banco, notas? (Out/2026, só quando
                         preenchida) }] }. Criar = push(); anular = update({status:
                         'anulado'}) — o motor exclui anulados de tudo; nunca remove()
caixaMovimentos       — movimentos de caixa física. Campos novos (Set/2026, chaves
                         ausentes = null; só em saídas Compra / Pagamento a fornecedor):
                         temTroco (true|false — resposta a "Vai haver troco?"; os
                         'aberto' antigos sem o campo contam como true);
                         fatura { fornecedorTexto, fornecedorIdEncontrado, montante,
                         referencia, data, linhas, lidaEm, erroLeitura (string|null) }
                         só quando foi carregada fatura no Devolver Troco — com
                         erroLeitura preenchido a foto ficou na mesma arquivada;
                         semFatura:true + semFaturaDeclaradoPor (declaração explícita);
                         trocoEsperado = valor − fatura.montante quando há montante
                         lido; trocoConfere = |valorDevolvido − trocoEsperado| ≤ 0,05
                         (null sem fatura lida). Gasto real continua valor − valorDevolvido.
                         Escritas: push() na criação e update() por caminho em
                         caixaMovimentos/{id} — nunca set num nó pai, nunca remove.
                         ocrErro (Set/2026, diagnóstico): { status (HTTP ou null),
                         fase ('post'|'poll'|'analise'|null), tipo ('tamanho'|'timeout'|'rede'|
                         'servico'|'leitura'), mensagem, corpo (até 2000 chars da
                         resposta do Azure, ou null), duracaoMs, ficheiroTipo,
                         ficheiroBytes, imagem ({mime, largura, altura, qualidade,
                         bytesBase64, bytesOriginal, passos} — o que se enviou ou ia
                         enviar, ver prepararImagemParaOcr; null quando a falha foi
                         antes de preparar), timestamp (ISO) } — escrito pela caixa.html com
                         update({ocrErro}) no movimento SEMPRE que a leitura da fatura
                         do Devolver Troco falha, no momento da falha (o movimento ainda
                         está 'aberto'); guarda só a última falha. A UI distingue os
                         cinco tipos na mensagem (imagem demasiado grande / não
                         respondeu a tempo / sem ligação / serviço recusou —
                         autenticação ou limite / leu mas não reconheceu). O fallback
                         manual não mudou.
                         REGRA: as faturas da caixa vivem SÓ dentro do movimento —
                         NUNCA vão para faturasProcessadas nem faturasArquivo, NUNCA
                         aparecem na leitura-faturas.html e NUNCA geram paymentRequests.
                         DEVOLUÇÃO DE DEPÓSITO BANCÁRIO (Set/2026, revisto): levanta-se
                         dinheiro da caixa para depositar e parte volta. A devolução é
                         uma ENTRADA com motivo 'Devolução de depósito bancário'
                         (detalhe livre OPCIONAL, gravado como "Label: detalhe" — quem
                         lê tem de comparar por PREFIXO, não por igualdade) e nasce
                         sempre POR ALOCAR: depositoOrigemId:null + alocadoEm:null. A
                         caixa.html NÃO pergunta, NÃO mostra e NÃO escreve ligação
                         nenhuma entre devoluções e levantamentos — o dinheiro em caixa
                         é fungível e quem regista na loja não sabe a correspondência.
                         ALOCAR é decisão do mrn-dashboard.html, o único que a faz:
                         escreve na entrada depositoOrigemId (id do levantamento) +
                         alocadoEm (ISO), e no levantamento devolvidoDeposito (soma
                         acumulada, 2 casas) + devolucoes/{idDaEntrada} =
                         { valor, dataHora, pessoa, pessoaId }. Uma devolução aloca-se
                         SEMPRE por inteiro a um só levantamento; se o valor exceder o
                         líquido, a alocação é recusada. Líquido de um levantamento =
                         valor − (devolvidoDeposito || 0) — é ele que o cartão soma, que
                         o histórico mostra e que a reconciliação bancária compara com o
                         crédito. Devolvido por inteiro (líquido 0) sai dos pendentes e
                         vai ao histórico como "Devolvido integralmente". O botão
                         "↩ Devolver à caixa" do dashboard cria a entrada já alocada
                         (parte do levantamento, a ligação é conhecida). NADA disto toca
                         em valorDevolvido, que é o troco das Compras/Pagamentos, nem em
                         contasBancarias. Só update() por path; nunca remove().
                         RECONCILIAÇÃO AUTOMÁTICA DOS DEPÓSITOS (mrn-dashboard.html,
                         Set/2026): usa o gioco-correspondencia.js com estrategias
                         ['exacto'], janela [0, +7] a partir do dia local de dataHora,
                         só créditos da ABANCA (os depósitos físicos só acontecem
                         nessa conta). DECISÃO DELIBERADA E EXCLUSIVA DESTE CASO: com
                         'ambiguo' (2+ créditos iguais na janela) o dashboard NÃO
                         pára — ordena os candidatos por booking_date ascendente (e
                         ref para desempate; nunca confia na ordem do motor) e liga o
                         MAIS ANTIGO, o mesmo greedy de sempre. Não é um padrão a
                         replicar nos outros usos do motor, onde ambiguo pede
                         confirmação manual. Escreve o que já escrevia (depositado,
                         reconciliadoAutomaticamente, reconciliadoEm,
                         movimentoContaRef, depositadoEm) — nada de novo.
                         COFRE (Set/2026): um levantamento de "Depósito bancário" pode
                         ter origem AQUI ou em cofreMovimentos (ver esse nó) — a caixa é
                         só um dos dois locais físicos de dinheiro que alimentam a
                         reconciliação bancária do mrn-dashboard.html. QUALQUER código
                         futuro que trate de depósitos (pendentes, histórico, alocação de
                         devoluções, reconciliação automática) tem de olhar para os DOIS
                         nós — nunca assumir que um depósito vem só de caixaMovimentos.
                         Transferência para o cofre (saída, motivo 'Transferência para o
                         cofre', semAcerto) gera sempre um par com uma entrada em
                         cofreMovimentos com o mesmo transferenciaId
caixaFaturasArquivo   — caixaFaturasArquivo/{movimentoId} = dataUrl da foto/PDF da
                         fatura do movimento de caixa, comprimido (mesmo formato de
                         faturasArquivo). Fora do movimento de propósito: o listener de
                         caixaMovimentos não carrega base64; a listagem lê on demand ao
                         clicar no badge "Fatura". Escrito só pela caixa.html (set() no
                         nó próprio, antes do update do movimento)
caixaContagens        — contagens físicas de caixa por denominação (Set/2026), escrito
                         SÓ por push() pela caixa.html (nunca update()/remove() depois de
                         criado). caixaContagens/{pushId} = { dataHora (ISO),
                         denominacoes: { "500","200","100","50","20","10","5" (notas) e
                         "2","1","0,5","0,2","0,1","0,05","0,02","0,01" (moedas) → nº de
                         unidades contadas }, total (soma de denominacoes[k] × o valor da
                         chave, 2 casas), esperado (saldoVivoCaixa() no MOMENTO da
                         contagem — null se ainda não havia âncora anterior; ausente no
                         RTDB quando null), diferenca (total − esperado, tratando null
                         como 0 só para este cálculo; pode ser 0), motivoDiferenca (texto
                         livre, obrigatório quando diferenca !== 0 — SEM tolerância
                         nenhuma, nem 0,01 €; null só quando diferenca === 0), pessoa,
                         pessoaId, notas: null }.
                         AS CHAVES DE denominacoes USAM VÍRGULA, NÃO PONTO: o RTDB proíbe
                         "." em chaves de objeto — "0,5" e não "0.5". O código
                         (DENOMINACOES em caixa.html) guarda "0.5" como identificador
                         interno (data-chave, DOM, estado em memória) e só troca para
                         "0,5" (chaveDb) ao escrever o registo; qualquer leitor futuro
                         deste nó tem de esperar vírgula, nunca ponto.
                         saldoVivoCaixa() (caixa.html): usa a contagem mais recente por
                         dataHora como baseline (contagem.total) e soma-lhe todos os
                         caixaMovimentos posteriores a essa dataHora, com a MESMA lógica
                         por movimento do resumo "Saldo hoje" (entrada: +valor; saída
                         'acertado': +(valor − valorDevolvido); saída 'aberto': +valor —
                         o dinheiro já saiu fisicamente mesmo por acertar). SEM contagem
                         nenhuma no nó, devolve null (não 0) — é o que faz o card "Caixa"
                         mostrar "Sem contagem registada" em vez de 0,00 €. Ao contrário
                         do "Saldo hoje", nunca reseta à meia-noite: é o saldo físico real
                         desde a última contagem confirmada
cofreMovimentos       — segundo local de dinheiro físico (Set/2026): o Alfredo tira
                         dinheiro da caixa e põe no cofre da loja; regra geral esse
                         dinheiro vai depois para o banco (levado pelo Manel), por
                         exceção volta à caixa. cofreMovimentos/{pushId} = { dataHora
                         (ISO), tipo: 'entrada'|'saida', valor, motivo, pessoa, pessoaId,
                         transferenciaId (string partilhada com o movimento PAR da
                         caixa, ou null — só existe quando o movimento nasce de uma
                         transferência caixa↔cofre), notas: null }.
                         SALDO CUMULATIVO desde sempre — ao CONTRÁRIO do saldo do dia da
                         caixa.html (que é só do próprio dia): saldo do cofre = soma das
                         entradas − soma das saídas de TODA a história do nó.
                         TRANSFERÊNCIAS: uma transferência entre caixa e cofre escreve
                         SEMPRE dois registos, um em cada nó, com o mesmo
                         transferenciaId (o id devolvido pelo push do primeiro registo).
                         Caixa → Cofre: caixa.html regista a saída (motivo
                         'Transferência para o cofre', semAcerto) e, a seguir, a entrada
                         par aqui (motivo 'Entrada da caixa'). Cofre → Caixa ("Devolver
                         à caixa" no cofre): caixa.html regista a saída aqui (motivo
                         'Devolução para a caixa') e a entrada par em caixaMovimentos
                         (motivo 'Entrada do cofre', estado 'acertado',
                         valorDevolvido:0 — entra no saldo do dia da caixa pelo caminho
                         normal, sem lógica adicional).
                         RETIRADAS SEM PAR: 'Depósito bancário' (saída direta para o
                         banco, transferenciaId:null) e 'Outro: <detalhe>'
                         (transferenciaId:null) não têm movimento par — o dinheiro sai
                         do cofre sem entrar na caixa.
                         DEPÓSITO BANCÁRIO: uma saída daqui com motivo 'Depósito
                         bancário' comporta-se EXATAMENTE como a mesma saída em
                         caixaMovimentos — depositado / depositadoEm / movimentoContaRef
                         / devolvidoDeposito / devolucoes/{idDaEntrada}, todos escritos
                         SÓ pelo mrn-dashboard.html (ver caixaMovimentos e o helper
                         refDoMovimento() nesse ficheiro). A caixa.html NUNCA lê nem
                         mostra esses campos, nem para movimentos deste nó nem para os
                         de caixaMovimentos.
                         Escritas: SEMPRE update()/push() em paths específicos — nunca
                         set() num nó já existente, nunca remove()
                         LEITURA DEFENSIVA (Set/2026): a caixa.html lê este nó só para o
                         card "Cofre" do saldo vivo — o nó pode ainda não existir neste
                         Firebase (outro módulo em curso). val() null na primeira leitura
                         do listener é estado válido, não erro: mostra "A aguardar módulo
                         do cofre" em vez de 0,00 €, sem alertas
faltas                — ruturas de stock da loja (Set/2026), escrito SÓ pela
                         loja-sao-bento.html. faltas/{pushId} = { tipo ('ingrediente' |
                         'produto'), refId (id de ingredientes/ ou o CÓDIGO ZoneSoft do
                         produto — a chave de vendasDiario/…/produtos e de
                         mapaProdutosReceitas; null quando foi escrito à mão), nome,
                         estado ('acabou' | 'aAcabar'), nota (string|null),
                         registadoPor (nome), registadoEm (ISO), resolvido (bool),
                         resolvidoEm, resolvidoPor, anulado (bool), anuladoEm,
                         enviadoParaCompras? (true), enviadoParaComprasEm? (ISO) —
                         Set/2026, botão "Comprar": update() só nessas duas folhas,
                         não muda o estado da falta }.
                         O RTDB descarta os nulls do push. Criar = push() do objeto
                         completo; resolver = update({resolvido:true, resolvidoEm,
                         resolvidoPor}); anular = update({anulado:true, anuladoEm}).
                         NUNCA remove(). Ativa = resolvido !== true && anulado !== true
carrinho              — rascunho de encomenda da compras.html: carrinho/{ingredienteId}
                         = { nome, fornecedor (NOME do fornecedor, não id), unidade, qtd,
                         addedAt (ISO), encomendado (bool), encomendadoEm, encomendadoVia }.
                         Um registo por ingrediente (a chave É o id do ingrediente).
                         Escrito pela compras.html (set()/update()/remove() — é rascunho,
                         não dado de negócio) e, desde Set/2026, pela loja-sao-bento.html
                         (botão "Comprar" de uma falta: once() + update() no registo do
                         ingrediente, nunca set() nem remove())
faltasMapa            — faltasMapa/{ingredienteId}/{produtoKey}: true — dependência
                         sim/não "se este ingrediente acabar, este produto fica
                         afetado", sem quantidades (não é uma receita). produtoKey =
                         código ZoneSoft. Configuração: desmarcar escreve null SÓ nessa
                         folha (set(null) no path da chave), nunca no nó do ingrediente.
                         Complementa a derivação pela ficha técnica
                         (mapaProdutosReceitas, só leitura) — nunca a substitui
lojaChecklistTemplates / lojaChecklistRegistos — checklists abertura/fecho
equipamentos          — equipamentos da loja (nome, zona, tipo, limite, ordem, ativo);
                         nunca apagados, só desativados — lojaTemperaturas referencia-os por id
lojaTemperaturas / lojaTemperaturasFotos      — registos HACCP (fotos em base64)
lojaPedidos           — pedidos/sugestões do staff. lojaPedidos/{pushId} = {
                         dataHora (ISO UTC), descricao, categoria? ('Compras/Material' |
                         'Manutenção/Avaria' | 'Equipamento'…; os antigos não têm),
                         prioridade? ('Alta' | 'Normal' | 'Baixa'; ausente = Normal), zona
                         (pode ser ''), pessoa, pessoaId, estado ('novo' | 'feito' |
                         'não avançar' — a loja; 'em análise' | 'aprovado' só o dashboard
                         os oferece e a loja mostra-os como 'novo'), resposta (null ou
                         texto, nunca limpo), respondidoEm? (ISO, escrito em cada
                         Guardar), subitens/{pushId} {texto, feito, criadoEm} e
                         comentarios/{pushId} {texto, pessoa, pessoaId, dataHora} (só a
                         loja), eventoId? e agendadoEm? (ms) — Set/2026, escritos SÓ pelo
                         mrn-dashboard.html, um set() por campo, ao agendar no calendário.
                         "Agendado" é DERIVADO (eventoId aponta para um evento existente e
                         não anulado), nunca um valor de estado; eventoId nunca é apagado
                         (Reagendar substitui-o). ESCRITAS: loja-sao-bento.html = push() do
                         objeto completo, update({estado, respondidoEm, resposta?}), push em
                         subitens/ e comentarios/, set em subitens/{id}/feito e o ÚNICO
                         remove() (apagar o pedido — um evento ligado fica com a ligacao a
                         apontar para um id inexistente, inofensivo); mrn-dashboard.html =
                         o mesmo update() + eventoId/agendadoEm; tarefas.html só lê.
                         Nunca set()/update() no nó pai depois da criação
pessoas               — membros da equipa; campos opcionais nif, categoria (SINGULAR),
                         dataAdmissao (YYYY-MM-DD) e vencimentoBase só são gravados
                         quando preenchidos. 'categorias' (plural) é descontinuado e
                         apagado a cada gravação — não confundir com 'categoria'
turnos                — escala semanal (confirmações manuais, chave {data}_{turnoId})
padroes               — padrão semanal recorrente por pessoa
ferias                — períodos de férias por pessoa
fechados              — loja encerrada por data: { diaTodo, turnos:{t1,t3,t2} }
horarioLoja           — semana TIPO da equipa da loja (horario.html, Nov/2026).
                         atual = a grelha viva que toda a equipa edita;
                         versoes/{pushId} = versões guardadas com nome e data
                         ({nome, criadoEm, grid, fechado, totais[4], guardadoEm?, apagadaEm?}) —
                         abrir uma copia grid+fechado para atual e põe atual/versaoId
                         (o «ficheiro aberto», partilhado; null = sem versão). aprovado =
                         DESCONTINUADO a 11 Nov/2026 (migrado para a 1.ª versão,
                         «Opção 5 · aprovada 10 nov»); o nó ficou, ninguém lê nem escreve.
                         {atual|versoes/x}/grid = ARRAY 7 dias (SEG..DOM) × 4 pessoas
                         (Diego, Prabin, Alfredo, Rodrigo — a ordem é a de STAFF no
                         código) × 12 horas (11h..22h), inteiros 0 vazio · 1 trabalha ·
                         2 pausa · 3 folga. {atual|versoes/x}/fechado = ARRAY 7 dias de
                         arrays de horas fechadas (inteiros de 11..22; semente
                         FECHADO_DEFAULT no código, editável no modo «Horas fechadas»);
                         as células de uma hora fechada ficam a 0 no grid.
                         atual/atualizadoEm e versoes/x/criadoEm = ServerValue.TIMESTAMP.
                         Semeado UMA vez com a «opção 5» aprovada pelo Manel a 10
                         Nov/2026 (Diego 42h · Prabin 40h · Alfredo 35h · Rodrigo 40h) por
                         transaction() que só escreve se o nó for null — nunca sobrepõe.
                         ESCRITAS (só a horario.html): update() de UMA folha grid/d/s/k
                         por toque, update() da linha grid/d/s pelo botão F, update() de
                         fechado/d (+ zeros em grid) ao fechar/abrir uma hora, update() de
                         grid+fechado inteiros ao abrir uma versão; push() em versoes/ ao
                         guardar, update({nome}) ao renomear, update({apagadaEm}) ao apagar
                         (flag, nunca remove()). Nunca set() no nó pai, nunca
                         remove(). Não se confunde com turnos/ (escala por DATA, com
                         confirmações, da equipa.html): isto é a semana tipo, sem datas
admissoesTemplate     — molde das admissões (separador Admissões da equipa.html, o
                         ÚNICO que escreve aqui). admissoesTemplate/itens = ARRAY de
                         { id (slug estável, minúsculas, sem acentos, só [a-z0-9-] —
                         é chave de objecto em admissoes/{id}/itens e nunca muda quando
                         o texto é editado), texto, offsetDias (dias face à data de
                         início; negativo = antes), responsavel (texto livre, pode ser
                         ''), exigeLink (bool — mostra o campo de link do ficheiro) }.
                         É CONFIGURAÇÃO: aqui um set() do array INTEIRO é aceitável
                         (admissoesTemplateRef.child('itens').set(arr)), como no
                         lojaChecklistTemplates — e é a única escrita que existe.
                         Nó vazio no primeiro on('value') = semeado com os 13 itens do
                         ADM_TEMPLATE_DEFAULT da equipa.html; nunca sobrepõe um template
                         já existente.
                         EDITAR O TEMPLATE NÃO ALTERA AS ADMISSÕES JÁ CRIADAS — os itens
                         são copiados no momento da criação. É intencional, não um
                         defeito a corrigir: uma admissão a decorrer não muda de regras
                         a meio do caminho
admissoes             — uma admissão = a checklist de entrada de uma pessoa nova, de
                         antes do primeiro dia ao fim do primeiro mês. Escrita SÓ pela
                         equipa.html (separador Admissões).
                         admissoes/{pushId} = { pessoaId, pessoaNome, dataInicio
                         ('AAAA-MM-DD'), origem ('manual' | 'candidatura'),
                         candidaturaId (reservado, hoje sempre null), criadoEm (ISO),
                         concluidaEm (ISO ou ausente), anulado (bool), anuladoEm? (ISO),
                         itens: { {itemId do template}: { texto, offsetDias,
                         responsavel, exigeLink — COPIADOS do template —, prazo
                         ('AAAA-MM-DD' = dataInicio + offsetDias, somado em UTC para uma
                         mudança de hora não tirar nem pôr um dia), feito (bool),
                         feitoEm (ISO ou null), link (string, '' ou URL https:),
                         nota (string) } } }.
                         O RTDB descarta nulls: concluidaEm e candidaturaId NÃO existem
                         no nó enquanto valerem null — ausente = null, como no resto do OS.
                         ESCRITAS (invioláveis):
                         · criar = UM set() em admissoes/{novoId} com o objecto completo
                           — o único set() neste nó, e só na criação;
                         · marcar/desmarcar um item = update() APENAS em
                           admissoes/{id}/itens/{itemId} com { feito, feitoEm };
                         · link ou nota = update() na MESMA folha do item;
                         · concluidaEm = update() em admissoes/{id} (enche quando o
                           último item fica feito, esvazia se algum for desmarcado —
                           senão uma admissão reaberta ficava presa nas concluídas);
                         · anular = update({ anulado:true, anuladoEm }).
                         NUNCA um set() no nó pai admissoes/{id} (apagaria os itens),
                         NUNCA em admissoes/, e NUNCA remove(): anular é uma flag.
                         Cada visto é gravado NO MOMENTO. O padrão do
                         lojaChecklistRegistos (acumular em memória e gravar tudo num
                         push() no fim) NÃO serve aqui: uma admissão dura semanas e é
                         retomada em várias sessões, por várias pessoas.
                         CRIAÇÃO NUM SÓ SÍTIO: window.criarAdmissao(pessoaId,
                         pessoaNome, dataInicio, origem, candidaturaId) na equipa.html.
                         O botão "Nova admissão" chama-a com origem 'manual'; um futuro
                         funil de candidaturas chama exactamente esta função com
                         origem 'candidatura'. Não duplicar lógica de criação por página.
                         Criar uma admissão para uma pessoa SEM dataAdmissao grava-a
                         também em pessoas/{id}/dataAdmissao (set() só nessa folha).
                         LINKS DE FICHEIRO: URL colado à mão (OneDrive/SharePoint).
                         Passa sempre por new URL() dentro de try/catch e exige
                         protocolo https: ANTES de ser gravado ou de chegar ao DOM; um
                         link que não passe não é gravado. Abre com target="_blank"
                         rel="noopener noreferrer"
obrigacoes            — MOTOR DE OBRIGAÇÕES, Fase 1 (Set/2026). Escrito SÓ pela
                         obrigacoes.html. obrigacoes/{pushId} = { titulo, projetoId
                         (chave de projetos/ ou ausente = solta), ordem (inteiro, só
                         com projeto), duracaoPrevista (minutos, obrigatório, 30 por
                         omissão), duracaoReal? (minutos, gravado ao concluir), prazo?
                         ('AAAA-MM-DD'), dependeDe? (array de ids de obrigações),
                         estado ('aberta' | 'concluida' | 'anulada'), concluidaEm? (ISO),
                         anulado? (true), anuladoEm? (ISO), origem ('manual'; futuros
                         alimentadores automáticos usam outros valores), criadoEm (ISO),
                         adiada (contador, começa em 0), sugerida? (true só nos passos
                         criados a partir de uma sugestão do gioco-sugestoes.js e
                         confirmados pelo Manel; ausente nos outros),
                         anuladoPorSugestao? (true quando a anulação veio de uma
                         alteração proposta pelo «Atualizar passos» e aprovada pelo
                         Manel — Set/2026; ausente nas anulações à mão),
                         local? ('loja' | 'computador' | 'rua' | 'telefone'; ausente/
                         null = em qualquer sítio — Set/2026; pré-preenchido pelo
                         Gemini, nunca pedido ao Manel), localManual? (true quando o
                         Manel corrigiu o local à mão: a classificação automática
                         nunca escreve por cima),
                         anuladoPorProjeto? (true quando a ação foi anulada em
                         cascata ao anular o projeto — Set/2026; anuladoEm é o MESMO
                         do projeto; ausente nas outras anulações),
                         quem? (texto — Nov/2026: a pessoa a quem se cobra; uma
                         obrigação com quem é um FOLLOW-UP), situacao? (texto curto,
                         o ponto de situação), notas? (texto, detalhe) — os três
                         escritos pelo JARVIS (Worker, por REST) e mostrados só em
                         leitura pela obrigacoes.html; origem 'jarvis' nas que ele
                         cria. O Jarvis segue as MESMAS regras de escrita deste nó
                         (criar = POST do registo completo; concluir/anular/editar =
                         PATCH só das folhas; limpar = DELETE só na folha; NUNCA
                         DELETE no registo),
                         restauradoEm? (ISO — Set/2026, Bloco 1 da UX Notion: posto
                         pelo separador "Anulados" ao restaurar, com
                         update({estado:'aberta', anulado:false, restauradoEm}).
                         O anuladoEm FICA como histórico, nunca é apagado) }. O RTDB descarta nulls:
                         projetoId/ordem/prazo/dependeDe/duracaoReal NÃO existem no nó
                         enquanto valerem null. dependeDe pode chegar como objeto
                         {0:id,1:id} — o motor aceita as duas formas.
                         REGRA INVIOLÁVEL: nada sai de 'aberta' sem ação explícita —
                         concluir ou anular (flag). NUNCA remove(). Nenhuma vista
                         esconde uma aberta por data, período ou limite de contagem;
                         o que não cabe conta-se ("+N"). Um pendente vencido sobe,
                         nunca desaparece. Uma dependência anulada ou inexistente não
                         bloqueia (deixou de ser um passo a fazer).
                         ESCRITAS: criar = push().set() do objeto completo (o ÚNICO
                         set() no nó do registo, só na criação); concluir = update()
                         em obrigacoes/{id} com { estado:'concluida', concluidaEm,
                         duracaoReal } + set() de projetos/{pid}/ultimoAvancoEm;
                         anular = update({ estado:'anulada', anulado:true, anuladoEm })
                         (+ anuladoPorSugestao:true quando vem do «Atualizar passos»;
                         + anuladoPorProjeto:true quando vem da anulação do projeto);
                         «Atualizar passos» aprovado = update() em obrigacoes/{id} só
                         com titulo/duracaoPrevista propostos, e set() da folha ordem
                         nos passos cuja posição muda ao inserir um novo;
                         local = criar com o valor sugerido (ou null) no set() inicial;
                         classificação em fundo das soltas = update({local}) só quando
                         ainda é null e sem localManual; correção manual =
                         update({local, localManual:true}) — local a null quando o
                         Manel escolhe "sem local";
                         adiar = set() da folha adiada (+1, e só isso nesta fase);
                         prazo / duracaoPrevista / dependeDe / ordem = set() na folha;
                         LIMPAR prazo, local ou dependeDe = remove() APENAS nessa folha
                         (Set/2026; antes era um set(null), equivalente). NUNCA
                         remove() no registo — concluir, anular e restaurar são
                         estados/flags. NUNCA set()/update() no nó pai obrigacoes/.
                         DESFAZER (Set/2026, toast de 6 s + Cmd/Ctrl+Z na
                         obrigacoes.html): repõe EXACTAMENTE o valor anterior com
                         update() no registo ou set()/remove() na folha — nunca
                         inventa um valor por omissão e nunca apaga um registo.
projetos              — projetos/{pushId} = { nome, estado ('ativo' | 'concluido' |
                         'anulado'), criadoEm (ISO), ultimoAvancoEm (ISO — a data do
                         último avanço: criação, passo concluído, passos criados por
                         captura/Decompor), anulado? (true), anuladoEm? (ISO),
                         contexto? (texto livre do Manel sobre o projeto, Set/2026 —
                         vai ao Gemini em cada «Sugerir ações»; ausente = null),
                         prazo? ('AAAA-MM-DD' — Set/2026, Bloco 1 da UX Notion: o
                         prazo DO PROJETO, opcional; entra no "próximo prazo"
                         calculado a par dos prazos das ações abertas, e é uma das
                         duas coisas que o arrasto entre colunas de prazo do Quadro
                         escreve),
                         ordem? (inteiro — Set/2026: só existe para a ordenação
                         MANUAL de projetos na obrigacoes.html; renumerar escreve
                         1..n só onde muda e serve de backfill. Nenhuma vista
                         depende dele: sem ordem, o projeto ordena-se no fim),
                         restauradoEm? (ISO — posto ao restaurar do separador
                         "Anulados"; o anuladoEm fica como histórico) }.
                         Escrito SÓ pela obrigacoes.html: criar = push().set()
                         completo (contexto incluído); contexto = set() na folha
                         projetos/{id}/contexto (null ao esvaziar); concluir = update({ estado:'concluido',
                         ultimoAvancoEm }) e só sem passos abertos; anular =
                         update({ estado:'anulado', anulado:true, anuladoEm }) EM
                         CASCATA (Set/2026): antes, um update() por passo ABERTO com
                         { estado:'anulada', anulado:true, anuladoEm (o mesmo),
                         anuladoPorProjeto:true }; os concluídos não se tocam; o
                         projeto escreve-se por último; restaurar = update({
                         estado:'ativo', anulado:false, restauradoEm }) e a cascata
                         (as ações com anuladoPorProjeto:true e o MESMO anuladoEm
                         ± 5 s) é OFERECIDA com confirm(), nunca automática;
                         prazo / ordem = set() na folha, limpar o prazo = remove()
                         SÓ nessa folha. NUNCA remove() no registo.
                         "Parado há N dias" = hoje − ultimoAvancoEm (fallback criadoEm);
                         > 14 dias (LIMITE_PARADO_DIAS) é o indicador de projeto parado
mrnLocais             — locais de referência do Manel para a deteção de posição da
                         obrigacoes.html (Set/2026, o ÚNICO que escreve aqui).
                         mrnLocais/{pushId} = { nome, lat, lng (números), raio (metros,
                         150 por omissão), local ('loja'|'computador'|'rua'|'telefone'),
                         criadoEm (ISO), anulado? (true), anuladoEm? (ISO) }. Criar =
                         push().set() completo com a posição do navigator.geolocation
                         («Estou aqui agora»); editar nome/local/raio = set() na folha;
                         apagar = update({anulado:true, anuladoEm}) — NUNCA remove().
                         Leitura: on('value') do nó; a página só compara distâncias
                         (gioco-obrigacoes.js localMaisProximo) — nenhuma coordenada
                         sai da página para serviço nenhum. Privado como a página
obrigacoesVistas      — configuração das vistas da obrigacoes.html (Set/2026, Bloco 1
                         da UX Notion; o ÚNICO que escreve aqui). Vive no Firebase,
                         e não no localStorage, para a vista ser a MESMA no iPhone e
                         no computador. obrigacoesVistas/{vista} = { filtros: {
                         estado:{<estado>:true}, prazo:{<vencido|hoje|semana|sem>:true},
                         local:{<loja|computador|rua|telefone>:true},
                         tipo:{<projeto|solta>:true} }, ordenacao ('prazo' | 'estado' |
                         'horas' | 'criado' | 'manual'), grupo ('nenhum' | 'estado' |
                         'prazo'), abertos:{<unidade>:true} (toggles expandidos;
                         'p:{projetoId}'), gruposFechados:{<grupo>:true} }.
                         {vista} ∈ lista | quadro | anulados — cada vista tem a sua
                         configuração, e o Quadro trata 'nenhum' como 'estado'
                         (sem agrupamento não há colunas).
                         UM GRUPO DE FILTRO VAZIO SOME DO NÓ, e é isso que se quer:
                         ausente = sem filtro = tudo visível. Quem lê tem de tratar
                         o nó inteiro em falta como "tudo por omissão".
                         A PESQUISA NUNCA É GUARDADA: um filtro de texto esquecido
                         entre sessões esconderia trabalho sem ninguém dar por isso.
                         Escritas: SEMPRE update() em obrigacoesVistas/{vista} (é
                         configuração, não dado de negócio; nunca um set() no nó pai,
                         nunca remove()), com 350 ms de debounce. A página ignora o
                         snapshot do seu próprio update() durante 2,5 s — senão um
                         toggle acabado de abrir fechava-se à espera da ida e volta
notificacoes          — central de notificações (lida: bool, tipo, criadoEm)
tasks                 — tarefas do dashboard
eventos               — agenda pessoal. Escrevem aqui a calendario.html e o
                         mrn-dashboard.html (botão Agendar), AMBOS só através do
                         gioco-eventos.js — nunca escritas diretas por página. eventos/{pushId} =
                         { titulo (trim, máx 120), data 'AAAA-MM-DD', diaInteiro (bool),
                         horaInicio 'HH:MM' e horaFim 'HH:MM' (AUSENTES se diaInteiro;
                         horaFim > horaInicio), categoria ∈ pessoal | trabalho | reuniao |
                         loja | prazo | outro, notas? (máx 2000, ausente se vazio),
                         origem ('manual' | 'lojaPedido'; no futuro 'outlook', 'tesouraria'…),
                         ligacao? ({ tipo:'lojaPedido', id:<chave de lojaPedidos> } — só
                         quando o evento nasce de outro registo, gravado no set() inicial
                         e nunca editado depois; a UI mostra-a, não a altera),
                         criadoEm, atualizadoEm (ms), anulado (bool), anuladoEm? (ms),
                         comunicado? — "Comunicar à loja" (Set/2026): sub-objeto
                         OPCIONAL { tipo ∈ visita | entrega | manutencao | obra |
                         formacao | outro, titulo (obrigatório, máx 120), detalhe?,
                         quem?, pessoas? (inteiro), acao?; só com tipo 'visita':
                         subtipo ∈ influencer | jornalista | marca | outro, handle?,
                         combinado?, contrapartida?, anfitriao? } — campos vazios
                         ficam AUSENTES. A PRESENÇA do sub-objeto é o ÚNICO critério
                         para o evento aparecer no cartão "Esta semana na loja" da
                         loja-sao-bento.html; a categoria (incluindo 'loja') NUNCA é
                         critério, e não há flags paralelas nem nós separados.
                         Escritas do sub-objeto (todas no gioco-eventos.js): na
                         criação vai dentro do push().set(); ao editar, se o evento
                         não tinha → set() em eventos/{id}/comunicado (nó novo); se
                         já tinha → um set() por folha alterada em
                         eventos/{id}/comunicado/{campo} e remove() nas folhas que
                         saem; desligar o bloco → remove() de eventos/{id}/comunicado
                         (a mesma regra das folhas horaInicio/horaFim/notas), sempre
                         com atualizadoEm. NUNCA update({comunicado:null}) no nó pai }.
                         ESCRITAS: criar = push().set() com o objeto completo — o ÚNICO
                         set() no nó do evento, e só na criação; editar = um set() por
                         campo alterado em eventos/{id}/{campo} + eventos/{id}/atualizadoEm,
                         e remove() SÓ nas folhas horaInicio/horaFim/notas quando deixam
                         de existir; anular = dois set() (anulado:true, anuladoEm).
                         NUNCA set()/update() no nó pai depois de criado, NUNCA remove()
                         do evento. Leitura: on('value') do nó completo, anulado:true
                         ignorado na renderização. Sem restauro nesta fase
preparacoes           — fichas técnicas de preparações internas (molhos, pestos…);
                         custo/kg = soma dos ingredientes ÷ rendimento, ou
                         custoManualPorUnidade quando custoManual=true
receitas              — fichas técnicas dos artigos vendidos (componentes =
                         ingredientes + preparações, pvp, avisos por confirmar)
recibos               — recibos de vencimento importados: recibos/{pessoaId}/{AAAA-MM}
                         (AAAA-MM COM zero à esquerda — NÃO é o formato AAAA-M do
                         periodo de pagamentosConcluidos). Guarda meta, pessoa,
                         linhas[], descontos[], totais, pagamento, textoBruto e
                         validacao. O PDF NÃO é guardado. Reimportar o mesmo mês
                         da mesma pessoa substitui o registo
compromissosFixos     — custos recorrentes (renda, NOS, EPAL, salários…): regra, não instância;
                         com valorDiario preenchido o montante é calculado por mês
                         (dias úteis seg-sex × valorDiario) e o campo valor é ignorado.
                         Campo opcional pessoaId (push key de pessoas) + parteRecibo
                         ('conta' = transferência | 'cartao' = carregamento do cartão
                         refeição): ligado a uma pessoa, o montante deixa de vir de
                         valor/valorDiario e passa a derivar dos recibos — valor real no
                         mês com recibo (confirmado), média dos últimos 3 nos meses sem
                         (estimado), corrigida pela diferença de vencimentoBase quando há
                         aumento ainda sem recibo (só na parte 'conta'). Enquanto a pessoa
                         não tiver recibo NENHUM valem as sementes (valor/valorDiario)
                         deixadas ao criá-la, marcadas 'estimado · sem recibos'; a partir
                         do primeiro recibo dessa pessoa nunca mais contam.
                         Criar uma pessoa em equipa.html gera dois destes compromissos
                         ('Salário — {iniciais}' e 'Cartão refeição — {iniciais}');
                         desativar a pessoa desativa-os, depois de um aviso que lista os
                         pagamentos pendentes. Nunca se apagam.
                         Um compromisso com pessoaId mas SEM parteRecibo é do modelo
                         anterior e gera as duas saídas de uma vez, a do cartão com id
                         {compromissoId}~cartao ('~' é chave válida no RTDB e não colide
                         com o '_' do período) e dia próprio em diaCartao.
                         Desde 1 Set/2026 já não há registos do modelo antigo: sal-AG e
                         sal-BC foram migrados (parteRecibo:'conta' + novos sal-AG-cartao
                         / sal-BC-cartao); o motor mantém o suporte por causa do
                         histórico de pagamentosConcluidos ({id}~cartao_...).
                         A semente valor:1700 do sal-AG fica INTENCIONALMENTE: nunca é
                         usada (a pessoa tem recibos, e a partir do primeiro recibo as
                         sementes nunca mais contam) — não corrigir nem remover.
                         Campo opcional derivaDe:'tsu' — entrada ÚNICA da Segurança
                         Social: ignora o campo valor e vale 34,75% sobre a soma dos
                         totais.sujeito de TODOS os recibos do mês anterior, arredondado
                         uma só vez no agregado (nunca somar valores já arredondados por
                         pessoa). Dia, método, IBAN e notas são do utilizador. Não é
                         gerada automaticamente nem existe uma TSU virtual.
                         Campo opcional inicio 'AAAA-MM-DD' (Out/2026): data da PRIMEIRA
                         ocorrência, gravada pelo «Recorrente» do novo pagamento da
                         tesouraria (e editável no editor, «Primeira ocorrência»). O
                         gerador (ocorrenciasCompromissos, e a reconciliação dos
                         débitos diretos) não cria ocorrências com data anterior —
                         CE.antesDoInicio(c, ano, mes, dia). Sem o campo nada muda
                         (verificado: ocorrências de 2025–2027 byte-idênticas). O dia
                         e os meses vêm da primeira ocorrência: dia = dia do mês dela;
                         meses = [] (mensal) ou os meses de 2 em 2 / 3 em 3 / só esse
                         a partir do mês dela (bimestral / trimestral / anual) — a
                         mesma forma da EPAL (bimestral, meses pares).
                         DIAS 29–31: um dia maior do que o mês cai no ÚLTIMO dia desse
                         mês (resolveDia: dia 31 → 30 em Novembro, 28/29 em Fevereiro);
                         'ultimo' é sempre o último dia. Não passa para o mês seguinte.
                         Desativar = ativo:false no editor (o «Apagar» do editor faz
                         remove() — não usar em testes).
                         ESCRITAS (Out/2026): criar = push().set() do registo completo
                         (editor, «Recorrente» do novo pagamento, equipa.html). EDITAR
                         nunca é set() no registo: o editor da tesouraria faz update()
                         só dos campos que gere (CAMPOS_EDITOR_COMPROMISSO) e remove()
                         na FOLHA dos que ficaram vazios — os campos que não conhece
                         (historicoDescritivos, valorVariavel, …) ficam intactos.
                         A reconciliação só escreve a folha historicoDescritivos; a
                         equipa.html só update({ativo:false}).
                         ATENÇÃO: esta lógica está duplicada em tesouraria.html e em
                         mrn-dashboard.html e tem de ser igual nos dois ficheiros; a
                         equipa.html tem uma versão REDUZIDA (valorCompromissoDaPessoa)
                         só para o aviso de desativação.
                         Débito direto de valor VARIÁVEL (Set/2026, ver reconciliacaoBancaria):
                         compromissos metodoPagamento:'debito' cujo valor real muda a cada
                         cobrança (hoje elet-001 Eletricidade, epal-001 EPAL) têm
                         valorVariavel:true. Sem esse campo (ou false), o débito é de valor
                         FIXO (ex.: Mensalidade Abanca, NOS, ZoneSoft POS) — a confirmação
                         automática compara cêntimos exactos; com ele, compara o descritivo
                         bancário. historicoDescritivos (array, só ACRESCENTADO nunca
                         substituído — set() do array completo lido de memória, escrito só
                         pelo gioco-reconciliacao.js) guarda o texto real de cada confirmação
                         já feita, para aprender a raiz (sem dígitos/datas) do descritivo e
                         confirmar sozinho quando o padrão for consistente. Ver o cabeçalho
                         do gioco-reconciliacao.js para a regra completa
contextoDiario        — contexto externo por dia, chave AAAA-MM-DD, escrito SÓ pelo job
                         contexto_diario.py do repo mreymao/gioco-bank-sync (06:30 Lisboa);
                         aqui é só leitura (padroes.html). Sub-nós: calendario{diaSemana
                         0=seg, nomeDia, fimDeSemana, feriado, feriadoMunicipal, ponte,
                         semanaMes, ultimosDiasMes, feriasEscolares}, meteo{tMax, tMin,
                         t13h, precipMm, horasChuva, chuvaLoja, ventoMax, codigo, descricao,
                         nascer, por, fonte} (observado, Open-Meteo) e meteoPrevisao (mesma
                         forma, feita na véspera; coexiste com meteo). O RTDB descarta
                         nulls: feriado/feriadoMunicipal/feriasEscolares podem NÃO existir
                         — ausente = null. Chaves reservadas para o futuro: eventos,
                         marketing, operacao, fluxo, parlamento. Ler por intervalo
                         (orderByKey().startAt/endAt), nunca o nó todo, excepto o cruzamento
                         histórico da padroes.html (startAt 2026-05-01)
social                — Instagram + calendário de publicações (social.html, Set/2026).
                         social/instagram/{perfil, diario/{AAAA-MM-DD}, posts/{id}, meta}
                         é escrito SÓ pelo job ig_sync.py do repo mreymao/gioco-bank-sync
                         (de hora a hora; histórico desde 14/09/2026) — no OS é SÓ
                         leitura. perfil = { seguidores, aSeguir, totalPosts, username,
                         atualizadoEm }; diario/{dia} = { seguidores, alcance,
                         visualizacoes, visitasPerfil, interacoes, cliquesSite,
                         contasEnvolvidas, alcanceFimPeriodo, atualizadoEm }; posts/{id} =
                         { id, dataHora, tipo (VIDEO|CAROUSEL_ALBUM|IMAGE), tipoProduto
                         (REELS|FEED), legenda, permalink, thumbnail (URL do CDN da Meta,
                         EXPIRA — a página trata o onerror com placeholder), likes,
                         comentarios, alcance, guardados, partilhas, visualizacoes,
                         interacoes, atualizadoEm, insightsAtualizadosEm }; meta =
                         { ultimaSync (ISO), estado ('ok'|'erro'), erro, versao, … }.
                         A Meta devolve mais posts (37) do que o perfil conta (28) —
                         conta de forma diferente; a página mostra todos.
                         social/calendario/ e social/config/ são os ÚNICOS nós onde a
                         social.html escreve.
                         social/calendario/{pushId} (content calendar, Set/2026) =
                         { data 'AAAA-MM-DD', hora ('HH:MM' ou '' — sem hora é planeamento
                         por marcar, NUNCA 00:00, e ordena-se no fim do dia), canal
                         (Instagram|Facebook|Google Business|Outro), formato
                         (Reel|Carrossel|Imagem|Story|Texto), pilarId (chave de
                         social/config/pilares ou ''), hook (a primeira linha, o que
                         prende — campo curto, obrigatório, separado da legenda), legenda
                         (a copy final, máx. 2200 = limite do Instagram), hashtags,
                         linkMaterial ('' ou URL https:, validado antes de gravar), cta,
                         estado (ideia|rascunho|revisao|aprovado|agendado|publicado),
                         responsavel (nome), responsavelId (chave de pessoas/ ou ''),
                         notas, postId (chave de social/instagram/posts quando a entrada
                         foi ligada ao post real, senão ''), criadoEm, atualizadoEm (ISO) }.
                         Criar = push().set() completo; editar = update() no registo;
                         apagar = remove() com confirmação (é planeamento, não registo de
                         negócio — a única excepção à regra "nunca remove()" ao lado do
                         lojaPedidos). Duplicar cria uma entrada NOVA com tudo menos o
                         estado (volta a 'ideia') e o postId (que pertence ao original).
                         MIGRAÇÃO calendarioV2 (Set/2026, corre no browser uma vez e é
                         idempotente, marcador em social/config/migracoes/calendarioV2 =
                         { feitoEm, versao, entradas, total }): o modelo anterior tinha
                         { canal, tema, link, estado } com canal a valer Feed|Reel|Story|
                         Carrossel — que é o FORMATO de hoje, não o canal. tema→hook,
                         link→linkMaterial (o valor muda de folha, não se perde), canal
                         antigo → canal 'Instagram' + formato (Feed→Imagem), estado
                         'pronto'→'rascunho', e as folhas novas em falta ficam ''. Mesmo
                         sem o marcador nada se estraga: cada entrada só é tocada enquanto
                         tiver forma antiga. A leitura da página é defensiva e continua a
                         resolver `tema`/`link` de uma entrada por migrar — o ecrã nunca
                         depende da migração ter corrido.
                         social/config/pilares/{pushId} = { nome, cor (lime|mustard|blush|
                         sky|navy|red — superfícies de selo do shell, para o texto por cima
                         poder ser um literal fixo), ordem (inteiro), ativo (bool) }. NÃO
                         há pilares por omissão: o ecrã arranca vazio e explica o que é um
                         pilar. Criar = push().set() completo; renomear/cor/ordem/ativo =
                         um set() POR FOLHA (reordenar troca a folha `ordem` com o vizinho,
                         dois set()). Desativar é ativo:false e NUNCA remove(): as entradas
                         antigas continuam a apontar para o pilar, continuam a resolver e
                         continuam pintadas com a cor dele.
                         social/config/grelha/{diaSemana}/{slotId} = { hora 'HH:MM', canal,
                         formato, pilarId, ativo } — diaSemana 1 = segunda … 7 = domingo
                         (ISO; o getDay() do JS é 0 = domingo). É o ritmo recorrente da
                         semana, e cada slot sem entrada aparece no calendário por
                         preencher. Criar = push().set(); remover = remove() com
                         confirmação — é configuração de ritmo, não dado de negócio, e
                         nenhuma entrada lhe aponta (as entradas guardam pilarId, nunca
                         slotId).
                         ESTADO E PILAR SÃO DIMENSÕES DIFERENTES e não partilham pista
                         visual: a cor do PILAR pinta o bloco, o ESTADO é uma marca
                         monocromática em currentColor que se distingue por FORMA e
                         enchimento (.est-marca no <style> da página), nunca por cor. Ao
                         acrescentar um estado, acrescenta-se uma FORMA. O texto do estado
                         continua no title e no modal — a marca nunca é a única pista.
                         SLOT OCUPADO (Fase 2): um slot da grelha só deixa de aparecer
                         "por preencher" quando existe nesse dia uma entrada com a MESMA
                         hora E o mesmo formato — é o par que identifica o espaço; o pilar
                         pode ter mudado na entrada sem deixar de ser aquele slot. Nada
                         liga entrada a slot no Firebase (as entradas guardam pilarId,
                         nunca slotId) e nada é escrito a partir desta derivação.
                         postId LIGA O PLANO AO QUE SAIU: é a chave de
                         social/instagram/posts/{id}, escolhida à mão de entre os posts
                         dos 7 dias à volta da data, e gravada com um update() SÓ nessa
                         folha (+ atualizadoEm). Um postId cujo post ainda não esteja
                         sincronizado é DITO na UI, nunca apagado sozinho.
                         CAMADAS SÓ DE LEITURA no calendário de conteúdo: posts de
                         social/instagram/posts/ e eventos de eventos/. Dos eventos só
                         entram os que têm o sub-objeto `comunicado` — o MESMO critério do
                         cartão "Esta semana na loja" da loja-sao-bento.html, e por uma
                         razão que aqui é mais forte: eventos/ é a agenda PESSOAL do Manel
                         e a social.html é uma página da EQUIPA, logo só pode mostrar o que
                         foi deliberadamente partilhado. A categoria (incluindo 'loja')
                         NUNCA é critério. Nenhuma destas camadas é arrastável nem
                         editável, e a página não escreve uma única vez em eventos/ nem em
                         social/instagram/
vendas / vendasDiario — vendas importadas do SAF-T. Só TRÊS escrevem aqui, todos pela
                         mesma lógica (gioco-saft.js): a vendas.html; desde Nov/2026 o
                         Worker do Jarvis (ficheiro enviado no Telegram; só os nós do dia e
                         do mês, nunca o catálogo); e o SAF-T automático (Google Apps
                         Script; dia, mês e, para produtos novos, vendas/catalogo/{produto}
                         com a categoria sugerida — ver "Importação do SAF-T"), que está
                         PARADO desde 17/11/2026 por ordem do Manel. Todas as outras
                         páginas são leitura pura.
                         vendasDiario/{AAAA-MM}/{AAAA-MM-DD} = payload de UM dia
                         (resumo, produtos, porDia, porHora, porDiaSemana, porTipo,
                         porPagamento, porCategoria, porSubcategoria, attach, pares);
                         vendas/{AAAA-MM} tem a MESMA forma e é sempre RECOMPOSTO a
                         partir dos dias (payloadDoMes), nunca gravado do ficheiro.
                         DIA DE OPERAÇÃO (Set/2026): a chave do dia é o dia em que o
                         serviço ABRIU — um documento fechado antes das 5h conta para o
                         dia anterior (ver vendas.html). A data fiscal do SAF-T não muda;
                         os dias importados ANTES desta mudança estão gravados pela data
                         fiscal e NÃO foram migrados.
                         Dois campos novos no nó do DIA (nunca no do mês, que os ignora):
                         · documentos/{nº do documento saneado com keyFor} = bruto do
                           documento (2 casas). É o registo do que o dia inclui e é o que
                           torna a reimportação idempotente: um ficheiro que só cobre
                           parte do dia junta o que falta em vez de substituir, e um
                           documento que desaparece do ficheiro (anulação) é retirado com
                           o valor certo. Um dia SEM este campo é um dia antigo, gravado
                           pela data fiscal — e é isso que a planearImportOperacao usa
                           para decidir. NUNCA inferir a chave de outra coisa que não o
                           InvoiceNo saneado ('/' → '_', como o keyFor).
                         · madrugada = { bruto, docs, dataFiscal } — só existe quando o
                           dia tem vendas fechadas depois da meia-noite; é o que alimenta
                           a nota «inclui X € fechados após a meia-noite» da vista por
                           dia. Ausente = não há madrugada atribuída (ou é um dia antigo).
                         ESCRITAS: um set() por dia em vendasDiario/{mes}/{dia} com o
                         payload COMPLETO (substituído ou já fundido com o que lá estava —
                         a fusão é feita em memória antes de escrever, por isso o set()
                         nunca perde nada), e um set() em vendas/{mes} com o mês
                         recomposto. Nunca escritas multi-chave, NUNCA remove(). O mês
                         anterior entra na lista de recálculo sozinho quando a madrugada
                         do dia 1 muda de mês (o dia de operação 30/09 é de 2026-09,
                         mesmo vindo de um ficheiro de Outubro).
mapaProdutosReceitas  — ligação {codigoZoneSoft} -> uma de QUATRO formas,
                         escrita SÓ pela foodcost.html. O código é o das chaves de
                         vendasDiario/{AAAA-MM}/{dia}/produtos.
                         ATENÇÃO (Set/2026): a gestao.html guarda a ligação
                         artigo POS → ficha noutro sítio, em
                         vendas/catalogo/{chave}/receitaId (pedido do Manel).
                         Este mapa continua a ser o que o motor de consumo lê;
                         a gestao.html só o usa como SUGESTÃO de ligação.
                         Unificar os dois é trabalho pendente.
                           { receitaId }               — ficha técnica (forma original);
                             cada unidade vendida explode a receita normalmente.
                           { ignorado:true }            — para o que não consome
                             ingredientes (sacos, taxas, portes) — é diferente de não
                             estar mapeado, que aparece no balde "Sem mapa".
                           { ingredienteId, qtdBase }   — consumo direto: cada unidade
                             vendida consome qtdBase unidades (na unidade base do
                             ingrediente) desse ingrediente, sem passar por receita
                             nenhuma. Uso típico: bebidas de revenda (lata, garrafa).
                           { preparacaoId, qtdBase }    — dose de preparação: cada
                             unidade vendida consome qtdBase (unidade base da
                             preparação, normalmente kg) dessa preparação, que explode
                             recursivamente como quando uma receita a usa. Uso típico:
                             extras avulsos (ex. "Extra Pesto").
                         Todas as quatro formas são somadas pelo mesmo motor
                         (gioco-consumo.js, consumoDeVendidos) — foodcost.html
                         (variância) e compras.html (encomenda sugerida) não têm
                         lógica própria que as filtre, delegam sempre no motor.
                         A UI de mapeamento é independente das contagens e lista os
                         produtos das últimas 4 SEMANAS COMPLETAS (segunda a domingo,
                         a semana em curso fora): janelaMapa/MAPA_SEMANAS na
                         foodcost.html tem de continuar igual a
                         encJanelaSemanas/ENC_SEMANAS na compras.html — conjuntos
                         diferentes nas duas páginas seriam pior do que nenhum
pagamentosConcluidos  — ocorrências mensais de compromissosFixos marcadas como pagas,
                         chave {compromissoId}_{ano}-{mes} = { concluidoEm, auto?,
                         confirmadoManualmente?, anulado?, anuladoEm?, reconfirmadoEm? }.
                         O período (AAAA-M sem zero) é o periodoCompromisso() do
                         gioco-pagamentos.js e a leitura é compromissoPago() do mesmo
                         módulo — não reescrever.
                         "ESTÁ PAGO?" (Set/2026) = giocoPagamentosEngine.ocorrenciaPaga(reg)
                         = reg existe E reg.anulado !== true. É a fonte ÚNICA de verdade:
                         tesouraria.html, mrn-dashboard.html, equipa.html, calendario.html
                         (via compromissoPago) e gioco-reconciliacao.js passam todos por ela —
                         NUNCA decidir pela verdade booleana da chave.
                         ANULAR CONFIRMAÇÃO: RE.anularConfirmacao(chave) no
                         gioco-reconciliacao.js (botão "Anular" só no detalhe da linha da
                         tesouraria.html, para linhas fixo; nem no dashboard nem na secção
                         Reconciliação bancária). Ordem: (1) se reconciliacaoBancaria/
                         fixo:{chave} estiver ligada, o desligar() de sempre (PATCH,
                         movimentos para excluidos/, ficam livres para novo match); (2) só
                         depois update() com { anulado:true, anuladoEm } — concluidoEm/auto/
                         confirmadoManualmente ficam como rasto. Não toca em
                         historicoDescritivos. A ocorrência volta a pendente no sítio onde
                         estava (sem secção "Anulados"), com a nota "Confirmação anulada em
                         dd/mm" até ser reconfirmada. RECONFIRMAR (manual nas páginas ou
                         confirmarDebito no motor): chave nova → set({concluidoEm}) como
                         sempre; chave anulada → update({ concluidoEm, anulado:false,
                         reconfirmadoEm }), preservando anuladoEm. NUNCA remove() neste nó
classificacaoRegras   — regras de classificação de movimentos bancários da
                         resultados.html: {idPush} = { padrao, rubrica, criadoEm,
                         origemExemplo, despesa? }. padrao = substring do
                         descritivo, normalizada (maiúsculas, sem acentos,
                         espaços colapsados); rubrica ∈ cmv | pessoal | fixos |
                         outros | impostos | interno. despesa é OPCIONAL (nome
                         de exibição da entidade concreta, ex.: "Meta Ads") —
                         uma regra pode trazer rubrica, despesa, ou ambas; sem
                         despesa comporta-se como antes. Se várias regras
                         casarem, ganha o padrão mais longo. Apagar uma regra é
                         permitido (é configuração, não dados), sempre com
                         confirmação na UI
classificacaoMovimentos — override individual por movimento bancário:
                         {conta}~{ref} = { rubrica, manual:true, regraId?,
                         criadoEm, despesa? }. Vence sempre sobre qualquer
                         regra. despesa é OPCIONAL, pelas mesmas razões.
                         PRIORIDADE de classificação na resultados.html:
                         (1) exclusão em plAjustes (o item sai do P&L e vai
                         para "Não classificado"); (2) lógica de reconciliação
                         existente (salários, renda, paymentRequests, internas)
                         — o classificador nunca atua sobre estes; (3) este
                         override; (4) regra de classificacaoRegras; (5) fica
                         "Não classificado". Com plAjustes e
                         classificacaoDespesas, são os QUATRO únicos nós onde a
                         resultados.html escreve, sempre um set() por registo
                         (nunca update multi-chave)
classificacaoDespesas — catálogo leve das despesas (a SEGUNDA dimensão de
                         classificação, a par da rubrica): {idDespesa} =
                         { nome, criadoEm }. idDespesa = nome normalizado
                         (maiúsculas, sem acentos, espaços colapsados,
                         caracteres não alfanuméricos → hífen): "Meta Ads" →
                         META-ADS. Serve APENAS para alimentar o autocomplete
                         do campo "Despesa (opcional)" e para dar um nome
                         canónico (evita "meta ads" vs "Meta Ads"). A entrada
                         é criada na primeira vez que uma despesa nova é usada
                         e NUNCA é apagada automaticamente; classificar sem
                         despesa não escreve aqui nada.
                         RESOLUÇÃO DAS DUAS DIMENSÕES: a rubrica diz onde o
                         movimento entra no P&L, a despesa diz o que ele é
                         concretamente. A despesa segue a mesma prioridade da
                         rubrica, campo a campo — a do override vence; senão
                         vale a da regra que casou; senão o movimento fica sem
                         despesa. Um override pode portanto corrigir só a
                         despesa mantendo a rubrica que veio da regra. A
                         despesa é METADADO: nunca entra em nenhum cálculo,
                         só aparece como segundo selo e no sumário "por
                         despesa" no topo do drill-down de cada rubrica do P&L
                         (onde "Sem despesa" fecha a soma com o total da
                         rubrica). Gerir o catálogo (renomear, fundir) ainda
                         não existe
reconciliacaoBancaria — ligação pagamento pago ↔ movimento bancário real (Set/2026),
                         escrita SÓ pelo gioco-reconciliacao.js a partir da tesouraria.html:
                         reconciliacaoBancaria/{chavePagamento} = { conta ('abanca'|'revolut'),
                         movimentoKey (chave em contasBancarias/{conta}/movimentos), valor,
                         dataMovimento (booking_date AAAA-MM-DD), metodo ('auto'|'manual'), em (ms) }.
                         chavePagamento: payreq:{ticketId}~{lineIdx} para linhas de
                         paymentRequests, fixo:{chave de pagamentosConcluidos} para
                         compromissos (ex. fixo:-Oz7_9bb..._2026-8, sufixo ~cartao incluído).
                         REGRA DE MATCH: candidato = movimento DBIT de qualquer conta com os
                         mesmos cêntimos, booking_date em [âncora−2, âncora+7], sem "INTERNA"
                         no descritivo e ainda não ligado; âncora = dia local de concluidoEm.
                         Débitos directos (metodoPagamento 'debito'): âncora = dia esperado
                         do compromisso no período (resolveDia), janela [−3, +5]. Liga
                         sozinho SÓ com exactamente 1 candidato, valor não estimado, e
                         se nenhum outro pagamento reclama o mesmo movimento. Um
                         movimentoKey nunca aparece em duas entradas (ligar() recusa).
                         ESTADOS calculados (não gravados): confirmado (há entrada) ·
                         aguarda (0 candidatos, janela ainda aberta) · semMovimento
                         (0 candidatos, janela passada) · ambiguo (2+ candidatos, ou 1
                         disputado / valor estimado) · semData (linha sem concluidoEm:
                         só ligação manual, pesquisa a ±30 dias e 90–110 % do valor com o
                         prazo como referência). Cada escrita é um update() no caminho da
                         chave. NUNCA há remove(): DESLIGAR (manual, com confirmação) é
                         um PATCH que mantém a entrada e escreve { ligado:false,
                         desligadoEm, excluidos/{movimentoKey}: ms } com os seis campos da
                         ligação (conta, movimentoKey, valor, dataMovimento, metodo, em)
                         a null — a única situação em que se escreve null, e só nesses
                         campos. Uma entrada só conta como confirmada com ligado !== false
                         E movimentoKey. O match automático ignora os movimentos em
                         excluidos/ dessa entrada (se depois de excluir sobrar exactamente
                         1 candidato, liga-o — é coerente); a pesquisa manual mostra-os na
                         mesma, marcados "excluído antes", e ligar à mão a um excluído é
                         permitido (o mesmo update tira a chave de excluidos/). Os
                         movimentos bancários e os pagamentos de origem nunca são alterados.
                         VÁRIOS MOVIMENTOS NUMA ENTRADA (Set/2026, aditivo): quando o
                         motor de correspondência liga um PAR (estratégia soma2 — ex.
                         Mensalidade Abanca = 10,00 "MANUTENÇÃO DE CONTA" + 0,40
                         "IMP.SELO"), a entrada grava movimentoKey = a primeira chave
                         (formato de sempre), movimentoKeys = [as duas], valor = a
                         soma, e estrategia ('exacto' | 'soma2' | 'descritivo' —
                         metadado, só quando o motor a deu; ausente nas entradas
                         antigas e nas ligações manuais de 1 movimento). Isto vale
                         para QUALQUER família de chave (payreq:, fixo:, venda:), e
                         as entradas já gravadas não são migradas: quem lê usa
                         chavesDaEntrada(), que junta movimentoKey + movimentoKeys.
                         Desligar exclui TODAS as chaves da entrada e põe
                         movimentoKeys/estrategia a null (só quando existiam).
                         AMBIGUO PÁRA SEMPRE nos pagamentos e nos débitos directos (fixos
                         e variáveis): a UI mostra os candidatos — e, num par soma2
                         ambíguo, o botão "Ligar o par" — e espera pelo clique. A ÚNICA
                         excepção no OS é a reconciliação de depósitos do
                         mrn-dashboard.html (ver caixaMovimentos), que decide sozinha
                         pelo mais antigo; não replicar.
                         RECEITAS (05/09/2026, secção "Receitas" da tesouraria.html, mesmo
                         motor — calcularReceitas()): um item por dia e meio de pagamento de
                         vendasDiario/{AAAA-MM}/{dia}/porPagamento com bruto > 0, chaves
                         venda:{AAAA-MM-DD}~CD e venda:{AAAA-MM-DD}~OU, no MESMO nó. Campos:
                         conta, movimentoKey (+ movimentoKeys[] quando a regra B soma vários
                         fechos), dataMovimento, valorVenda, valorMovimento, diferenca
                         (= movimento − venda), estado ('confirmado'|'aproximado'), metodo,
                         ligado, em. Candidatos = CRDT de qualquer conta (hoje tudo ABANCA).
                         Regra A (CD ↔ /INTERCARD/i na remittance_information): exacto com
                         |Δ| ≤ 0,10 € e booking_date ∈ [dia, dia+5], 1 candidato não
                         disputado → confirmado; senão 1 único crédito INTERCARD livre na
                         janela com |Δ| ≤ 40 € → aproximado (ligado automaticamente, com
                         diferenca); 2+ → ambiguo; 0 e hoje ≤ dia+5 → aguarda; 0 e
                         hoje > dia+5 → semMovimento. Regra B (OU ↔ /^FECHO TPA/i — NUNCA
                         /TPA/i, apanha compras "TPA-UBR…"): modo soma = todos os créditos
                         FECHO TPA livres com booking_date = dia, sem valor mínimo (o
                         fecho chega à noite do próprio dia; o crédito de teste de 1,25
                         de 27/08 entra na soma — decisão definitiva); |Δ| ≤ 0,10 →
                         confirmado; |Δ| ≤ TOLERANCIA_OU_PCT (5 %, PROVISÓRIA — rever após 4
                         semanas de dados OU; constante no topo do módulo) → aproximado;
                         acima → ambiguo (só manual, botão "Ligar a soma"); sem fecho e
                         hoje ≤ dia+1 → aguarda, senão semMovimento. Um movimento ligado
                         nunca se reutiliza entre itens de receita (os DBIT dos pagamentos
                         e os CRDT das receitas nunca colidem). Desligar = o mesmo PATCH
                         (ligado:false + excluidos/{key} por cada chave, campos da
                         ligação a null), nunca remove(). A pesquisa manual das receitas
                         mostra só CRDT (sem filtro de família). Estado semDados (só
                         receitas): dia anterior ao primeiro booking_date presente em
                         qualquer conta em memória (RE.primeiroDiaBanco(), calculado —
                         nunca fixo; hoje 31/05/2026 na Revolut, 01/06 na ABANCA) — selo
                         cinzento "Sem dados bancários", sem acções, não escreve entrada
                         e não conta no "N dias por confirmar"; as entradas venda: de
                         Maio escritas antes disto ficam como estão (nunca apagar) e a UI
                         mostra semDados por cima. A página lê vendasDiario/
                         inteiro só em leitura; a secção tem filtros de mês/estado, contador
                         "N dias por confirmar" (aguarda + semMovimento + ambiguo, todo o
                         histórico) e a sub-lista "Créditos sem venda" (INTERCARD / FECHO
                         TPA livres fora da janela de qualquer dia; só listar). Sem cartão
                         no mrn-dashboard.html
reconciliacaoDescartes — descartes de linhas do Cartão A da reconciliacao.html
                         (Set/2026, o ÚNICO que escreve aqui): marca uma linha
                         "A Menos"/"A Mais"/"Ambíguo" como não problemática, com o
                         motivo à vista. reconciliacaoDescartes/{chave} = { data
                         (texto já formatado, dd/mm/aaaa ou intervalo), motivo
                         (texto livre, obrigatório), autor (texto livre — sem
                         conceito de pessoa autenticada nesta página privada;
                         guardado também em localStorage 'reconciliacao.autor'
                         só para pré-preencher o campo da próxima vez), criadoEm
                         (ISO), anulado? (bool), anuladoEm? (ISO). chave = a
                         chave da linha no Cartão A: {dias das linhas do item,
                         juntos por '_'}~{mec} (mec = OU para TPA ABANCA, CD para
                         TPA VERIFONE — ex. 2026-09-04~OU); um item sem dias
                         (crédito sem venda) usa a data do crédito. Escritas:
                         descartar = set() no path da chave (objecto completo —
                         é o único set() e serve tanto para criar como para
                         descartar de novo depois de reactivada, o que limpa a
                         flag anulado); reactivar = update({ anulado:true,
                         anuladoEm }) no MESMO path — NUNCA remove(). Uma linha
                         descartada com anulado !== true sai dos totais e da
                         lista do Cartão A; com anulado:true volta a contar. Os
                         dias A Menos usados pelo Cartão B para decidir que dias
                         investigar já excluem as linhas descartadas activas
reconciliacaoResolvidos — resoluções de vendas sem cobrança do Cartão B da
                         reconciliacao.html (Set/2026, o ÚNICO que escreve
                         aqui): explica por que um talão do SAF-T ficou sem
                         cobrança encontrada nos extratos (ex. "cliente pagou em
                         dinheiro", "MB Way"). reconciliacaoResolvidos/{chave} =
                         { data (dia 'AAAA-MM-DD' do talão), razao (texto livre,
                         obrigatório), autor (texto livre, mesmo padrão de
                         reconciliacaoDescartes), criadoEm (ISO), anulado? (bool),
                         anuladoEm? (ISO). chave = o InvoiceNo do SAF-T (o
                         talão) com '/' trocado por '~' (ex. FS 1A2601/3970 →
                         "FS 1A2601~3970"), igual ao padrão de idEstavel usado
                         no resto do OS para chaves derivadas de texto livre.
                         Escritas: resolver = set() no path da chave (objecto
                         completo); anular seria update({ anulado:true,
                         anuladoEm }) no mesmo path — NUNCA remove() — mas a UI
                         de hoje só tem o botão "Resolvido", sem desfazer. Uma
                         venda resolvida (anulado !== true) fica visível
                         esbatida com a razão à vista, fora do total "por
                         resolver" do dia
custos                — NÓ CANÓNICO DOS CUSTOS (Set/2026), escrito SÓ pelo
                         gioco-custos-canonico.js a partir da custos.html.
                         custos/{AAAA-MM}/{id} = { id, origem (fatura | faturaCaixa |
                         recibo | tsu | compromisso | banco | manual), origemRef,
                         mesCompetencia, data 'AAAA-MM-DD', valor (com IVA, 2 casas;
                         null só quando a fonte não tem montante — fica porValidar),
                         rubrica (cmv | pessoal | fixos | outros | impostos | interno |
                         null = ninguém a sabe, porValidar), despesa (nome da entidade
                         concreta ou null), entidade {tipo (fornecedor | pessoa |
                         entidade | banco), id?, nome}, pagamento {estado ('pago' |
                         'pendente'), movimentoIds ['{conta}~{ref}'], dataPagamento?},
                         validacao {estado ('auto' | 'porValidar' | 'validado'),
                         validadoPor?, validadoEm?, motivo?}, duplicaDe?, anulado?,
                         anuladoEm?, criadoEm, atualizadoEm (ms), valorFonte }.
                         valorFonte (Set/2026) ∈ 'documento' (fatura, fatura da caixa,
                         recibo, TSU) | 'movimento' (banco:, compromisso com movimento
                         ligado real ou inferido, saída de caixa semFatura) |
                         'orcamentado' (compromisso sem movimento: valor ou valorDiario ×
                         dias úteis). Posto pelos alimentadores; não mexe em valor nem
                         rubrica; num validado acompanha o valor (vem do motor). Registos
                         anteriores ao campo são reescritos UMA vez na regeneração
                         seguinte; quem lê deduz a fonte quando falta (fonteDe() na
                         custos.html).
                         custos/{AAAA-MM}/_resumo = { porRubrica, total (sem 'interno';
                         'semRubrica' conta), porValidar, geradoEm } — quem lê o mês
                         salta chaves que comecem por '_'.
                         ÓTICA DE COMPETÊNCIA: o mês é o da data do DOCUMENTO; o
                         pagamento fica em pagamento.dataPagamento. A fatura manda no
                         valor e na data, o banco (via reconciliacaoBancaria/) manda no
                         estado. Um paymentRequests NUNCA gera registo. O recibo manda
                         no pessoal (sujeito + naoSujeito; o cartão já está dentro);
                         'tsu' = 23,75 % × Σ sujeito do mês, arredondado UMA vez, no mês
                         dos recibos — o PAG.TSU do mês seguinte liga-se a ele, não gera
                         registo. Impostos entram com rubrica 'impostos'.
                         RUBRICA DOS CUSTOS DE FORNECEDOR (fatura, faturaCaixa e banco
                         ligado a linha de paymentRequests) vem SÓ de
                         suppliers/{id}/categoria — ARRAY de strings "Alimentar" |
                         "Bebidas" | "Packaging" | "Serviços", comparado sem acentos nem
                         maiúsculas. Precedência FIXA com várias: Serviços > Alimentar >
                         Bebidas > Packaging (nunca porValidar por isso; o rasto fica em
                         validacao.motivo mesmo em 'auto'). Serviços → outros/SERVICOS;
                         as outras três → cmv/ALIMENTAR|BEBIDAS|PACKAGING (a despesa é
                         o que separa o CMV por origem). porValidar só com array
                         vazio/inexistente, tudo fora dos quatro, ou fornecedor não
                         identificado. Na caixa a regex de motivo (Subash/adiantamento/
                         prestador → pessoal) tem prioridade sobre a categoria. 'fixos'
                         é INATINGÍVEL por via de fornecedor — só compromissosFixos.
                         As entradas ALIMENTAR/BEBIDAS/PACKAGING/SERVICOS de
                         classificacaoDespesas/ são criadas por regenerar() só quando
                         faltam (a única escrita fora de custos/).
                         IDS DETERMINÍSTICOS (nunca push): fat:{push} · cxf:{id} ·
                         rec:{pessoaId} · tsu · fixo:{id} · banco:{conta}~{ref}.
                         ANTI-DUPLICAÇÃO: antes dos 'banco:', o motor junta os
                         movimentoIds dos registos não-banco do mês, do anterior e do
                         seguinte (gerados + já gravados) — um movimento nesse conjunto
                         nunca gera registo próprio.
                         FALLBACK EM CASCATA (Set/2026): reconciliacaoBancaria/ está
                         vazio antes de Set/2026, e sem ligação os movimentos que pagam
                         recibos/compromissos/faturas duplicavam o total (Ago/2026:
                         32.614 € em vez de ~26.000). Um DBIT sem ligação real tenta,
                         pela ordem e parando no primeiro que resolva: N1 valor exacto
                         contra recibos (pagamento.conta/cartao, separados) e
                         compromissos do mês — só liga com UM alvo nesse valor;
                         N2 nome do compromisso no descritivo E valor igual (nos
                         valorVariavel basta o nome — decisão do Manel, Set/2026: o
                         valor do registo passa a ser o do movimento, consumo único, e
                         dois variáveis a casar o mesmo descritivo ou um variável a
                         casar dois movimentos → nenhum liga, porValidar);
                         N3 família (CARTAO/CARTOES REFEICAO → cartões; SAL/SALARIO →
                         contas) com soma exacta de um subconjunto dos alvos livres;
                         N4 paymentRequests a ±45 dias com montante exacto (linha ou
                         total) → liga às faturas desse pedido, pagas na data do
                         movimento. Ligação inferida = pagamento.inferido:true +
                         pagamento.nivel; uma ligação real posterior substitui-a.
                         Ambiguidade (2+ alvos/subconjuntos/pedidos) → 'banco:'
                         porValidar com o motivo, EXCEPTO com rubrica de override ou
                         regra (decisão humana), onde fica só como rasto. Um pedido
                         sem fatura não consome o movimento: o 'banco:' nasce com o
                         fornecedor da linha a dar a rubrica. Os alvos são só do MESMO
                         mês do movimento (um salário pago no dia 1 do mês seguinte não
                         é apanhado — a reconciliação real resolve). RE_CAIXA_PESSOAL
                         (subash|mattia|adiantamento|prestador → pessoal) aplica-se SÓ à
                         caixa, onde o motivo é escrito por quem lança. Nos 'banco:'
                         residuais e nas linhas de pedido ligadas vale RE_BANCO_PESSOAL
                         (subash|adiantamento|prestador), abaixo de override e regra —
                         SEM "mattia" nem "prestação" (revertido em Set/2026: um
                         pagamento bancário ao Mattia pode ser margem (cmv) ou consultoria
                         (outros) e o descritivo não distingue; fica porValidar, o Manel
                         valida uma vez e a regra aprendida trata das seguintes). Não há
                         heurística nenhuma para adivinhar margem vs. consultoria.
                         IDEMPOTÊNCIA: "Regenerar mês" corre N vezes com o mesmo
                         resultado (registo igual não é reescrito). validado → o motor
                         preserva rubrica, despesa, entidade e validacao e só actualiza
                         valor, pagamento e atualizadoEm. Origem que deixou de produzir
                         → anulado:true + anuladoEm por update(); volta a produzir → o
                         set() repõe o registo sem a flag. origem 'manual' nunca é
                         anulada pelo motor. NUNCA remove() — nem aqui nem nas fontes,
                         que são todas SÓ leitura para este motor.
                         A resultados.html AINDA lê as quatro fontes em runtime; passar a
                         ler custos/ é a fase seguinte, tal como aprender regras de
                         classificacaoRegras a partir das validações
plAjustes             — ajustes manuais do P&L (resultados.html, o ÚNICO que
                         escreve aqui): plAjustes/{AAAA-MM}/exclusoes/{idEstavel}
                         = { origem, motivo?, excluidoEm }. idEstavel identifica
                         o item de forma determinística ('/' e afins trocados
                         por '~'): payreq:{id}~{linha}, banco:{conta}~{ref},
                         caixa:{id}, recibo:{pessoaId}, fixo:{id}, tsu.
                         Exclusões são POR MÊS, sempre reversíveis (repor =
                         remove() desse path); um set() por exclusão, nunca
                         escritas multi-chave. Excluir nunca apaga dados de
                         origem — um item excluído com expressão bancária volta
                         a contar no "Não classificado" da reconciliação
ingredientes          — lista de ingredientes. Desde a migração de 08/09/2026 cada
                         registo ativo tem nome, categoria (CÓDIGO, resolvido por
                         categoriasIngredientes/{cod}/label — nunca o rótulo em texto),
                         origem ('compra') e bucket ('food' | 'bebida').
                         CICLO DE VIDA: nada se apaga, NUNCA. Um registo que sai da lista
                         viva leva arquivado:true e, quando foi absorvido por outro,
                         fundidoEm:{idCanonico} (fusão de duplicados) ou
                         movidoPara:'preparacoes/{id}' (passou a preparação). Um arquivado
                         sem nenhum dos dois é simplesmente um artigo fora da lista de
                         contagem. As referências antigas (receitas, faturas, contagens
                         fechadas) continuam a resolver — é essa a razão de não se apagar.
                         A contagem fechada de 2026-08-31 tem 9 itens em registos
                         arquivados; resolvem-se seguindo o fundidoEm.
                         QUEM ESCONDE: contagens.html esconde sempre; compras.html e
                         gestao.html escondem por omissão com toggle "Mostrar arquivados"
                         (e na compras um arquivado nunca entra na encomenda sugerida nem
                         no autocomplete); receitas.html, foodcost.html e
                         leitura-faturas.html NÃO escondem — senão as receitas e faturas
                         antigas deixavam de resolver — só marcam com selo e deixam de os
                         propor nas sugestões automáticas. Ao criar uma página que leia
                         este nó, decidir explicitamente em qual dos dois grupos entra.
                         Aliases vivem só aqui (a leitura-faturas casa linhas de fatura
                         por nome + aliases); numa fusão, os aliases do absorvido passam
                         para o canónico

contagens             — contagens físicas de stock: contagens/{AAAA-MM-DD} =
                         { estado: 'rascunho'|'fechada', criadaEm, fechadaEm,
                           itens: { {ingredienteId}: { qtdContada, unidadeContagem,
                           qtdBase, unidadeBase, registadoEm } } }.
                         qtdContada é o número tal como foi escrito na unidade de
                         contagem; qtdBase é esse número × o fator, na unidade base.
                         unidadeBase fica CONGELADA no item de propósito: sem ela, mudar
                         a unidade base do ingrediente mais tarde punha as contagens
                         antigas a mentir. Um ingrediente NÃO contado fica simplesmente
                         ausente de itens/ — nunca se gravam zeros implícitos; um 0
                         escrito à mão grava-se como 0. Cada item é um set() num path
                         próprio (podem estar duas sessões abertas ao mesmo tempo), e
                         estado/fechadaEm são duas escritas independentes.
                         Sem botão de apagar: só o Manel apaga, à mão, no Firebase.
encomendasConfig      — configuração do painel "Encomenda sugerida" da compras.html
                         (o ÚNICO que escreve aqui): { horizonteDias, margemPct }.
                         horizonteDias = para quantos dias de calendário se
                         encomenda (default 7, 1..60); margemPct = margem de
                         segurança em % sobre a necessidade (default 15, 0..200).
                         Duas chaves, DUAS escritas — um set() em
                         encomendasConfig/horizonteDias e outro em
                         encomendasConfig/margemPct, nunca um update multi-chave.
                         Nó em falta ou valor fora do intervalo = defaults
testeLojaApp          — NÓ ISOLADO da loja-app-teste.html (Set/2026): a app
                         escreve AQUI e em mais lado nenhum. Apagar o nó inteiro
                         no console é seguro (é teste). Sub-nós:
                         pins/{pessoaId} = { hash (SHA-256 hex de "pessoaId:PIN"),
                           alg, criadoEm, pessoa, definidoEm:'equipa.html' } —
                           escrito SÓ pela equipa.html (set() ao definir/repor,
                           remove() ao remover); a app só lê e compara.
                         equipamentos/{id} = mesma forma de equipamentos/ — só
                           existe se equipamentos/ não tiver nenhum com
                           registaTemperatura (semeado uma vez, 9 registos).
                         fotos/{registoId} = dataUrl JPEG da foto do termómetro.
                         registos/{AAAA-MM-DD} (data LOCAL do telemóvel):
                           temperaturas/{id} = { id, dataHora (ISO real), hora,
                             ronda ('manha'|'noite'), equipamentoId, equipamento,
                             temperatura, limiteMin, limiteMax, foraLimite,
                             foraPrazo, anomalia, temFoto, pessoa, pessoaId,
                             registadoOffline, horaSimulada (null sem barra) };
                           checklists/{abertura|fecho} = { tipo, total,
                             itens/{i}: bool, textos/{i}, atualizadoEm,
                             atualizadoPor, concluidoEm?, concluidoPor?,
                             concluidoPorId?, foraPrazo? } — cada visto é um
                             set() na folha itens/{i}, NO MOMENTO;
                           picagens/{id} = { id, tipo ('entrada'|'saida'),
                             dataHora, hora, pessoa, pessoaId, motivo|null,
                             turnoPrevisto, entradaId? (na saída),
                             registadoOffline } — "em turno" é DERIVADO da
                             última picagem da pessoa no dia, nunca gravado;
                           pedidos/{id} = { id, tipo ('ruptura'|'pedido'|
                             'anomalia'|'ferias'|'troca'), titulo, categoria,
                             zona|null, estado ('novo'), dataHora, hora, pessoa,
                             pessoaId, registadoOffline, + campos do tipo
                             (urgencia/item; temperaturaId/equipamentoId/
                             temperatura; de/ate/diasUteis/nota; diaPedido) }.
                         Os ids são gerados no cliente (novoId) para a fila
                         offline reenviar o MESMO path sem duplicar. Escritas:
                         SEMPRE set() num path folha/registo próprio; nunca
                         update() multi-chave no nó pai, nunca remove(). Nenhuma
                         outra página lê este nó
```

O `contagens.html` também escreve **`ingredientes/{id}/contagem`** = `{ unidade, fator }`
(o fator converte 1 unidade de contagem em unidades base; se forem a mesma, fator = 1) e,
**só quando está vazio**, `ingredientes/{id}/unidade`. São dois `set()` em dois paths
próprios — nunca um `set` em `ingredientes/{id}` inteiro nem um `update()` multi-chave,
que apagariam `precoUltimaCompra` e o resto da ficha.

A `leitura-faturas.html` (mini-modal ao associar linha→ingrediente) e a
`foodcost.html` (⚙ na linha) escrevem **`ingredientes/{id}/compra`** =
`{ unidade, fator }` — o fator converte 1 unidade de FATURA em unidades base
(ex.: «caixa 250g» com base kg → fator 0.25), espelho do formato `contagem`.
O painel "Encomenda sugerida" da `compras.html` também lê este `compra` — e é
por isso que um ingrediente **sem** formato de compra nunca recebe sugestão
nenhuma: sem `fator` não há conversão entre a unidade base e a unidade que se
encomenda, e um número inventado seria pior do que a ausência dele.

No foodcost, a quantidade de fatura é convertida (qtd × fator); o selo
«qtd da fatura» fica só nos ingredientes ainda sem `compra` definido.
Mesma regra de escrita: um `set()` só nesse path.

### Formatos de chave por período (três, e não são o mesmo)

| Nó | Formato | Exemplo |
|---|---|---|
| `vendas` / `vendasDiario` | `AAAA-MM` **com** zero (e os dias em `AAAA-MM-DD`) | `2026-08` |
| `recibos` | `AAAA-MM` **com** zero | `2026-08` |
| `contagens` | `AAAA-MM-DD` | `2026-08-31` |
| `pagamentosConcluidos` | `{id}_AAAA-M` **sem** zero no mês | `-Ox..._2026-8` |

O único sem zero à esquerda é o período do `pagamentosConcluidos`. Confundi-los é o erro
clássico deste modelo de dados.

### Loja SB154 — ar condicionado (`lojas/sb154/ac`)

O A/C Giatsu (módulo Midea, LAN da loja) é lido e comandado por um serviço Python
no **PC do POS** (`sb154`, tailnet `eatgioco.com`, IP Tailscale `100.97.211.74`),
não pelo browser. Código em `servicos/ac-bridge/` (sem segredos; a chave do
aparelho vive só no POS em `C:\gioco\ac\ac-sb154-midea.json`).

```
lojas/sb154/ac/estado              — escrito SÓ pelo serviço (PATCH raso a cada 30 s se
                                     mudou, heartbeat 5 min): ligado, modo (cool|heat|fan|
                                     dry|auto), tempAlvo, tempAmbiente, tempExterior,
                                     ventilacao (1–100), ventilacaoPreset (silencioso|baixo|
                                     medio|alto|max|auto|custom), eco, turbo, sleep (bool),
                                     alertaFiltro, codigoErro, atualizadoEm (ISO), fonte ('sb154'),
                                     erro? ('sem ligação ao A/C'). display e humidade só se o
                                     aparelho anunciar a capacidade (o da SB154 não anuncia).
lojas/sb154/ac/comandos/{pushId}   — escrito pela centro-de-controlo.html com push().set():
                                     tipo (ligar|desligar|tempAlvo|modo|ventilacao|
                                     ventilacaoPreset|eco|turbo|sleep|display), valor, pedidoEm,
                                     origem, estado (pendente|executado|falhou); o serviço
                                     acrescenta executadoEm e erro? folha a folha.
                                     NUNCA apagar; comandos > 10 min ficam 'falhou'/'expirado'.
```

- O cartão: dial SVG deslizante (pointer events, snap a graus inteiros, envia ao largar),
  chip de modo com dropdown, presets de ventilação e "Mais opções", que abre o
  **`giocoModal`** do shell (`gioco-shell.js`: `giocoModal.open({titulo, conteudo, onClose})`,
  `.close()`, `.isOpen()`; CSS `.gioco-modal-*` em `gioco-shell.css`; fecha com Esc, fundo ou ×).
  É o componente de painel sobreposto para todo o OS — não criar modais por página.
- A página considera o serviço "sem resposta" quando `atualizadoEm` tem mais de 2 min:
  dial neutro e botões desativados. Um comando sem resposta em 15 s é reposto no cliente.
- Operar no POS: `ssh POS@100.97.211.74` (Win32-OpenSSH, shell cmd.exe; chave pública do
  portátil do Manel em `administrators_authorized_keys`). Tarefa agendada
  `gioco-ac-bridge` (SYSTEM, ao arranque): reiniciar com
  `schtasks /End /TN gioco-ac-bridge` + `schtasks /Run /TN gioco-ac-bridge`.
  Log em `C:\gioco\ac\ac_bridge.log`.
- **Regras do RTDB versionadas no repo** (30 Set/2026): `database.rules.json` + `firebase.json`,
  publicadas com `firebase deploy --only database --project gioco-fornecedores` — o que está
  no ficheiro SUBSTITUI as regras da consola, por isso qualquer mudança às Rules passa a ser
  feita aqui. Têm o `".indexOn": ["estado"]` em `lojas/sb154/ac/comandos` e
  `lojas/sb154/sonos/comandos`.
- **Downloads do RTDB** (30 Set/2026): o serviço consulta só os comandos pendentes (query
  `orderBy="estado"&equalTo="pendente"` com o índice) a cada **5 s**, usa uma única
  `requests.Session` e escreve sempre com `?print=silent`. Sem o índice (400) cai no plano B
  antigo (últimos 50, filtro local) com `WARNING … plano B` no log a cada consulta e volta a
  tentar o índice de 10 em 10 min. Esse aviso no log = regras publicadas sem o índice.
- **Pendente quando as Rules fecharem:** token do serviço na variável de ambiente
  `FIREBASE_AUTH` da tarefa.

### Loja SB154 — música / Sonos (`lojas/sb154/sonos`)

Duas Sonos Era 100 SL em **par estéreo** = uma única zona "SB154". A coordenadora
é `RINCON_74CA60A613FE01400` (192.168.1.70); o canal `RINCON_74CA60A0886A01400`
(192.168.1.69) é invisível — só aparece com `include_invisible=True` — e nunca é
comandado. Volume, mute, transporte e faixa são propriedades da **zona**, lidas e
escritas sempre na coordenadora (`group.coordinator`, resolvida em runtime se a
coordenação trocar). As escritas propagam em assíncrono: **`sleep(0.5)`** antes de
qualquer leitura de confirmação. Latências LAN < 25 ms.

Tal como o A/C, quem fala com as colunas é um serviço Python no PC do POS
(`servicos/sonos/sonos_bridge.py`, biblioteca `soco` 0.31.2, tarefa agendada
`gioco-sonos-bridge`, SYSTEM, ao arranque, log `C:\gioco\sonos\sonos_bridge.log`).
Sem segredos nem ficheiro de chave (UPnP na LAN). Config por env
`SONOS_BRIDGE_*` (UID, IP de recurso, `VOLUME_MAX`, LOJA, LOG).

```
lojas/sb154/sonos/estado            — escrito SÓ pelo serviço (PATCH raso a cada 3 s se mudou,
                                      heartbeat 5 min): ligado, transporte (PLAYING|PAUSED|STOPPED|
                                      TRANSITIONING), volume, mute, fonte (airplay|spotify|radio|
                                      fila|nada — derivada do URI da faixa), faixa {titulo, artista,
                                      album, posicao, duracao} (null sem música; a posição não conta
                                      como mudança).
                                      botoesBloqueados (inverso de buttons_enabled), luzEstado,
                                      sleepTimerRestante (segundos ou null), eq {graves, agudos, loudness},
                                      modo {aleatorio, repetir, crossfade}, filaTamanho, filaPosicao
                                      (1-based) — TODOS opcionais: um firmware que não exponha um deles
                                      deixa-o a null em vez de fazer falhar a leitura da zona; o essencial
                                      (transporte, faixa, volume, mute) é que não tem rede de segurança,
                                      porque aí uma falha É falha de ligação.
                                      favoritoAtual?, tocaDesde / paradoDesde (ISO:
                                      última passagem para / saída de PLAYING, recuperadas do nó ao
                                      reiniciar), atualizadoEm (ISO), fonteDados 'sb154', erro?.
                                      SEM URL de capa (é IP da LAN, não carrega fora da loja).
lojas/sb154/sonos/favoritos/{n}     — espelho de get_sonos_favorites (titulo, tipo, tocavel, uri, meta),
                                      PUT no nó favoritos no arranque e a cada 10 min. O tipo é a taxonomia
                                      dos FAVORITOS — radio | playlist | album | outro — e NUNCA 'nada'/'sem
                                      música', que é da outra taxonomia (a fonte a tocar). Decide-se pela
                                      classe DIDL do item e só depois pelo URI. Os "Sonos Radio" de fábrica
                                      não têm recurso nem referência utilizáveis pelo soco: ficam
                                      tipo:'radio' e tocavel:false, e a página desactiva-os em vez de
                                      oferecer um botão que ia falhar.
lojas/sb154/sonos/fila/{n}          — titulo, artista, posicao (posição REAL na fila, 1-based — é o valor
                                      que o comando saltarPara aceita). Até 30 itens A PARTIR da faixa a
                                      tocar (o item 0 é a actual). Lida a cada 30 s e logo a
                                      seguir a mudança de faixa / saltarPara / tocarFavorito / proximo /
                                      anterior; PUT no nó fila SÓ quando mudou desde o último PUT (a 1.ª
                                      leitura de cada arranque escreve sempre). Em AirPlay costuma vir
                                      vazia (a fila vive no telemóvel):
                                      escreve-se null, nunca conteúdo inventado.
lojas/sb154/sonos/config/predefinicoes — { abertura, normal, cheio }, níveis de volume 0–60 que o cartão
                                      oferece como atalhos. O serviço LÊ; só cria o nó UMA vez com
                                      25/38/50 se não existir, e nunca mais escreve lá (é configuração do
                                      utilizador — mudar à mão no Firebase). A página também só lê: o
                                      caminho para mudar o volume continua a ser o comando 'volume', as
                                      predefinições são só valores que a página envia. Sem o nó, a linha
                                      de atalhos desaparece do cartão.
lojas/sb154/sonos/diario/{AAAA-MM-DD} — acumulador do dia, PATCH raso do serviço a cada 5 min com os
                                      totais ABSOLUTOS (nunca incrementos — um PATCH repetido ou perdido
                                      não estraga a conta): minutosATocar, minutosParado,
                                      minutosParadoHorarioLoja (12h–23h locais, a mesma janela do alerta do
                                      cartão), maiorPausa (minutos, com a pausa em curso incluída),
                                      nrPausas, volumeMedio (ponderado pelo tempo a tocar) e volumeMax,
                                      fontes {airplay, spotify, radio, fila} em minutos (só contam enquanto
                                      TOCA: parado, o URI da última faixa continua lá e inflaria a fonte
                                      anterior), atualizadoEm. Ao arrancar e à meia-noite o serviço lê o nó
                                      do dia e continua de onde estava — reiniciar não põe o dia a zero.
                                      Saltos > 30 s (serviço parado, PC suspenso) não são contados. Nenhuma
                                      página lê isto ainda.
lojas/sb154/sonos/unidades/{uid}    — inventário (ip, mac, modelo, firmware, papel coordenadora|canal,
                                      visivel, nome), PUT no nó unidades, mesmo ritmo. Nunca acima.
lojas/sb154/sonos/comandos/{pushId} — escrito pela centro-de-controlo.html com push().set():
                                      tipo (volume 0–60 | mute bool | play | pause | proximo |
                                      anterior | tocarFavorito índice-ou-uri | bloquearBotoes bool —
                                      o nó estado guarda o INVERSO de buttons_enabled | luzEstado bool |
                                      sleepTimer segundos, 0 cancela | eqGraves -10..10 | eqAgudos -10..10 |
                                      eqLoudness bool | aleatorio bool | repetir bool | crossfade bool |
                                      saltarPara posição 1-based na fila). O aleatorio e o repetir são as
                                      duas dimensões do MESMO play_mode: cada comando muda só a sua e
                                      preserva a outra; mexer no repetir colapsa um REPEAT_ONE em
                                      REPEAT_ALL (repetir uma faixa só não tem interruptor e não se
                                      inventa um estado intermédio). valor, pedidoEm,
                                      origem 'centro-de-controlo', estado (pendente|executado|falhou);
                                      o serviço acrescenta executadoEm e erro? folha a folha, estado
                                      por último. NUNCA apagar; > 10 min ficam 'falhou'/'expirado'.
```

- **Teto de volume 60** (`SONOS_BRIDGE_VOLUME_MAX`, default 60; acima é `falhou` com erro
  explícito) — o slider do cartão vai de 0 a 60, o mesmo teto. Depois de cada comando o
  serviço relê o estado de imediato (Event, como no A/C).
- **Decisão (Set/2026): a fonte é AirPlay do telemóvel da loja** e o volume do dia a dia
  gere-se nos botões físicos do telemóvel. O cartão "Música" da `centro-de-controlo.html`
  (a seguir ao A/C; `order:3` no telemóvel) serve para **monitorizar e ajustar à
  distância**. Desde Set/2026 está no **padrão do cartão A/C**: no cartão só o que se olha
  e se mexe ao balcão, o resto no painel "Mais opções".
  **No cartão:** selo de ligação (verde se `atualizadoEm` < 10 min, senão "Sem ligação ao
  POS" e controlos desativados), alerta "Sem música a tocar há X min" (só em horário de
  loja, 12h–23h de Lisboa, a partir de `paradoDesde`), faixa/artista e badge da fonte,
  slider de volume (envia só ao largar) + mute, os atalhos de volume de
  `config/predefinicoes` (linha escondida quando o nó não existe), play/pause,
  anterior/seguinte (com AirPlay levam o tooltip "pode não responder em AirPlay") e o botão
  **Mais opções**.
  **No painel** (o `giocoModal` do shell, com as MESMAS classes `.acp-*`, `.ac-mais` e
  `.ac-vent`/`.mu-pres` do A/C — componentes partilhados, nunca reimplementados por
  cartão): "A seguir" (a fila, tocar num item envia `saltarPara`), Favoritos (desactivados
  quando `tocavel:false`), Reprodução (aleatório / repetir / transição suave), Som (graves,
  agudos, loudness), Temporizador (15/30/60/90 min e Desligar) e Aparelho (botões
  bloqueados, luz de estado, fila, última leitura). Uma linha cujo campo o estado não
  expõe fica escondida, e uma secção só de interruptores desaparece inteira se nenhum
  deles existir — igual ao painel do A/C.
  Com AirPlay a tocar, saltar na fila ou tocar um favorito pede confirmação antes de
  cortar a música do telemóvel. Feedback pendente → executado/falhou igual ao A/C (o
  `sleepTimer` só se confirma a cancelar: ligado, o valor conta para trás e nunca voltaria
  a bater certo com o pedido).
- **Caminho futuro:** Spotify Connect (os favoritos já ficam espelhados e o
  `tocarFavorito` usa `add_to_queue` + `play_from_queue` para Spotify) e um **knob USB de
  volume** (teclas VK_VOLUME_*/VK_MEDIA_PLAY_PAUSE) no POS — o
  `servicos/sonos/teste_teclas.py` é o teste de 2 min para saber se as teclas chegam por
  cima do ZoneSoft em ecrã inteiro (correr à mão na sessão do utilizador, nunca SYSTEM).
- **Downloads do RTDB** (30 Set/2026): igual ao A/C — comandos pendentes pelo índice de
  `database.rules.json` a cada 5 s, uma `requests.Session`, escritas com `?print=silent`, e o
  mesmo plano B com aviso no log. O diário perde no máximo os últimos 5 min se o serviço
  parar (ao arrancar continua do último PATCH).
- **Pendente quando as Rules fecharem:** `FIREBASE_AUTH` na tarefa, e fechar `lojas/$loja/sonos/{fila,diario}` à escrita de
  qualquer cliente que não o serviço (a página só os lê).

### Leitura de faturas — Worker `gioco-faturas-proxy` (Dez/2026)

A leitura de faturas (Azure Document Intelligence, `prebuilt-invoice`) passa por um
**Cloudflare Worker**, `gioco-faturas-proxy` (`https://gioco-faturas-proxy.eatgioco.workers.dev/`),
na mesma conta Cloudflare do Worker do Jarvis. Antes a chave estava escrita no
`gioco-faturas.js` — num repo PÚBLICO, com a subscrição Azure em Pay-As-You-Go.

- **A chave vive SÓ no secret `AZURE_KEY` do Worker.** Nunca no repo, nunca no browser.
  Trocar: Cloudflare → Workers & Pages → gioco-faturas-proxy → Settings → Variables and
  Secrets, ou `cd servicos/faturas-proxy && npx wrangler secret put AZURE_KEY` (cola-se o
  valor quando pede; o Worker usa-o logo, sem novo deploy).
- Código em `servicos/faturas-proxy/` (`worker.js` + `wrangler.toml`); publicar com
  `npx wrangler deploy` nessa pasta.
- **Proxy fechado**: só `POST …/documentModels/prebuilt-invoice:analyze` e
  `GET …/documentModels/prebuilt-invoice/analyzeResults/{id}`, ambos com
  `api-version=2024-11-30`; tudo o resto dá 404. O `Operation-Location` do 202 é
  reescrito para o próprio Worker (o browser nunca vê o endpoint do Azure), e o
  `gioco-faturas.js` recusa um polling que não comece pelo `OCR_ENDPOINT`. Corpo ≤ 6 MB.
- **CORS**: só `https://eatgioco.github.io`, o site na Cloudflare Pages e os ensaios dele
  (nome do produto num único sítio: `config/product.mjs`) e `http://localhost`/`127.0.0.1` (qualquer
  porta). Sem Origin ou outra Origin → 403. Limite assumido: o Origin trava outros
  SITES, não um script que o falsifique — não é autenticação.
- Mudar o modelo ou a versão da API obriga a mudar os DOIS: `gioco-faturas.js` e
  `worker.js`.
- A chave antiga continua no histórico do git (o repo é público): só deixa de ser
  um risco quando for **regenerada na Azure** e o secret atualizado.

## Restrições críticas (não ignorar)

1. **Repo PÚBLICO** — zero segredos no código (tokens, passwords, app secrets). IBANs já existem, risco assumido. Chaves de APIs pagas vivem em secrets de Workers da Cloudflare (ex.: `gioco-faturas-proxy`), nunca no código.
2. **Firebase Storage não activado** (exige plano Blaze/cartão) — fotos ficam em base64 no RTDB.
3. **mailto: falha no POS** — o computador da loja não tem cliente de email. Não usar mailto para fluxos críticos do staff.
4. **Microsoft 365 write tools indisponíveis** — só leitura. Sem automações cloud que dependam de M365.
5. **Firebase Auth adiado** — não implementar auth sem instrução explícita. O que existe é
   só a **sessão anónima**, obrigatória antes de qualquer leitura/escrita.
   O padrão é **um só, igual nas 13 páginas com Firebase** (retrofit feito em Set/2026):
   `autenticarEContinuar(callback)` com timeout de 8 s, caixa `#authErro` visível e botão
   "Tentar de novo" que volta a tentar sem recarregar.
   - O timeout não é zelo: sem rede o `signInAnonymously` fica **pendurado para sempre e
     nunca rejeita**. Sem ele a página ficava em branco e muda para quem está ao balcão.
   - `authArrancou` impede que um retry bem sucedido depois de um timeout monte a página
     uma segunda vez por cima da primeira.
   - `authCallback` guarda o callback à primeira chamada, para o botão de retry o repetir
     sem obrigar cada página a dar-lhe um nome (todas passam uma função anónima).
   - O markup (`#authErro` + `#authErroDetalhe` + `#authRetryBtn`) fica a seguir ao
     `.page-subtitle`, e o CSS (`#authErro`, `.auth-box`) no `<style>` da página.
   Se este bloco mudar numa página, tem de mudar em todas.

5b. **A sessão Microsoft não é autenticação do OS.** A camada Outlook da `calendario.html`
   usa MSAL/Entra ID só para ler o calendário do Manel (`Calendars.Read`) — não autentica
   ninguém no GIOCO OS, não protege página nenhuma e não substitui a Restrição 5. As duas
   sessões são independentes: o Firebase anónimo continua obrigatório, e desligar a conta
   Microsoft não mexe nele. E são independentes também no ARRANQUE (Set/2026): o
   `GiocoOutlook.init()` corre fora do callback do `autenticarEContinuar`, em paralelo —
   pô-lo lá dentro atrasava o `handleRedirectPromise` até 8 s e partia o login em iOS. App registration `0450087b-b2a7-446b-babe-9116013ee5c8` (tenant
   `1c0bb082-...`), com `https://eatgioco.github.io/calendario.html` registado como SPA —
   o `redirectUri` é `origin + pathname` e tem de bater certo exactamente. Sem segredos:
   é fluxo público com PKCE, e o clientId não é segredo (Restrição 1 respeitada).

6. **Notificações push adiadas** — sem service worker e sem Web Push. Não implementar sem instrução explícita.
   O que já está feito é o **ícone de ecrã principal (iOS)**: `icons/` com os PNG 120→1024, e o bloco de tags
   (`apple-touch-icon` 180/167/152, `icon` 192/512, `theme-color`, `apple-mobile-web-app-*`) no `<head>` das
   14 páginas activas, logo a seguir ao `<meta charset>`. Ao criar uma página nova, copiar esse bloco e pôr o
   `apple-mobile-web-app-title` curto (é o nome debaixo do ícone no iPhone).
   **Sem `<link rel="manifest">`:** um manifest partilhado faz o iOS usar o `start_url` e o `short_name` dele,
   e todos os atalhos abrem no `index.html` com o mesmo nome. O `manifest.json` na raiz fica para as
   notificações, aí desenhado por página.
   Status bar fica em `black`: não há padding de safe-area, e com `black-translucent` o relógio/bateria
   sobrepunham-se ao header vermelho fixo.

7. **`contasBancarias` lê-se só por caminho, nunca inteiro** (Nov/2026). Nenhuma página escuta
   `contasBancarias` nem `contasBancarias/{conta}`: só `contasBancarias/{conta}/saldo` e
   `contasBancarias/{conta}/movimentos`. Desde a v6 do `eb_sync.py` (repo gioco-bank-sync) cada conta
   guarda também `movimentosBrutos` (a resposta inteira da Enable Banking, para auditoria) e `_estado`,
   que pesariam em cada abertura. A lista de contas está em `CONTAS_BANCARIAS` no `dashboard.html` e
   no `mrn-dashboard.html` — uma conta nova entra aí e no `eb_sync.py`.

## Padrão de desenvolvimento

- HTML puro num único ficheiro por módulo (CSS + JS inline)
- Firebase SDK via CDN (compat v8)
- **Bibliotecas de terceiros por CDN, nunca vendorizadas** (não há `vendor/` no repo, e não
  se cria um): Firebase compat v8 e pdf.js (`equipa.html`) do `gstatic`, e o **MSAL Browser
  2.38.2** do CDN da Microsoft (`https://alcdn.msauth.net/browser/2.38.2/js/msal-browser.min.js`),
  carregado pela `calendario.html` para a camada Outlook. Regras: **versão FIXA no URL,
  nunca `latest`**, e `integrity` + `crossorigin="anonymous"` sempre que o CDN sirva com
  CORS. O hash SRI do MSAL foi conferido contra o tarball oficial do npm (bytes idênticos)
  — ao subir de versão, refazer essa conferência. O `alcdn.msauth.net` só publica até à
  linha 2.x: as v3/v4 do `@azure/msal-browser` não existem lá.
- Sem frameworks JS (sem React, Vue, etc.)
- Sem build step, sem package.json
- Após editar, fazer `git add`, `git commit`, `git push` directamente

### Importação do SAF-T — uma só implementação (`gioco-saft.js`)

Desde Nov/2026 o SAF-T do ZoneSoft entra no OS por dois sítios — a `vendas.html` e o Jarvis
(o Manel envia o ficheiro ao bot no Telegram) — e o resultado tem de ser **exactamente o
mesmo**: mesmos nós, mesmas chaves, mesmos valores ao cêntimo, mesma regra do dia de operação,
mesma idempotência, mesmo mês recomposto. Por isso há UMA implementação, nunca duas que
"fazem o mesmo".

- **`gioco-saft.js` (na raiz deste repo) é a fonte canónica** e a única implementação. A
  `vendas.html` e o Worker do Jarvis são **consumidores**: só fazem entradas e saídas (ler o
  ficheiro, ler o estado, mostrar o resumo, aplicar as escritas devolvidas).
- **Cópia byte a byte no Worker.** O Worker vive fora deste repo (pasta `secretaria`, git
  local) e tem `src/gioco-saft.js`, cópia exacta deste ficheiro. `verifica-saft.mjs` (lá, e
  ligado ao `[build]` do `wrangler.toml`) compara o SHA-256 das duas cópias, exige que a
  deste repo esteja commitada e **trava o deploy** se falhar. Nunca se edita a cópia: altera-se
  aqui, corre-se o teste, faz-se commit, e lá `node verifica-saft.mjs --copiar`. O
  `.gitattributes` fixa o ficheiro em LF para os bytes não mudarem entre clones.
- **Mesmo código nos dois ambientes, sem excepções.** O Worker não tem `DOMParser` nem o
  JSZip, por isso o `gioco-saft.js` traz o seu próprio unzip, a tabela Windows-1252 e um
  leitor de XML, e a página passou a usar esses mesmos. Nunca "uma biblioteca no browser e
  outra no Worker".
- **EXCEPÇÃO DELIBERADA E FECHADA à regra "nunca `set()`"**: a importação grava com `set()`
  (PUT por REST, no Worker) o valor inteiro em exactamente **três caminhos-folha** —
  `vendas/catalogo/{produto}` (só a página), `vendasDiario/{AAAA-MM}/{AAAA-MM-DD}` e
  `vendas/{AAAA-MM}` — e nunca num nó pai. É assim porque o dia e o mês são sempre recompostos
  por inteiro, e um `update()` deixaria lixo (p.ex. o campo `madrugada` de um dia que deixou de
  a ter, ou um documento anulado no registo `documentos`). A lista não cresce: em tudo o resto
  a regra geral mantém-se — só `update()` em caminhos específicos, nunca `remove()` em dados
  de negócio.
- **O que o Jarvis nunca faz** (decisões do Manel, 5/11/2026): não escreve `vendas/catalogo`
  nem aceita a sugestão automática de categoria — com produtos por classificar não grava nada
  e manda importar na página; não grava sem o botão "Gravar" (o pedido expira em 15 min); não
  oferece "Gravar" se a verificação falhar ou se o mês encolhesse. Nenhum modelo (Haiku/Claude)
  toca nestes números.
- **PARADO desde 17/11/2026, por ordem do Manel: o SAF-T automático** (o terceiro consumidor,
  ligado a 16/11/2026). Não corre e não se volta a ligar sem instrução explícita do Manel. A versão
  Supabase (`secretaria/appsscript/gioco-saft-supabase.gs`, gerada do `src/saft-supabase.mjs` do
  Jarvis, atrás da propriedade `GIOCO_TARGET`; teste `testes/saft-supabase-gs.mjs`, ramo
  `supabase-migracao` da pasta `secretaria`) fica preparada e DESLIGADA. O que se segue descreve
  como funcionava quando estava ligado.
- **SAF-T automático — como funcionava** (Google Apps Script, projeto
  "GIOCO SAF-T" da conta `manel.reymao@eatgioco.com`; fonte em `secretaria/appsscript/
  gioco-saft-auto.gs`). De minuto a minuto, das 11:00 às 23:30 e às 23:45 (Lisboa), exporta o
  SAF-T do dia do backoffice ZSBMS (utilizador próprio, só "SAFT-PT → Exportação") e, se os
  documentos mudaram, grava com `GiocoSaft.construirPayload` em `vendasDiario/{mês}/{dia}` e
  `vendas/{mês}` **sem confirmação** (decisão do Manel). **Carrega este `gioco-saft.js` do site
  publicado** (`https://eatgioco.github.io/gioco-saft.js`, cache de 1 h) — não há cópia: um
  push aqui muda o que corre lá. Partir este ficheiro parte a gravação automática.
  - Não grava (e manda email ao Manel) se a verificação falhar ou se o mês encolhesse.
  - **Escreve `vendas/catalogo/{produto}`** para produtos novos, com `GiocoSaft.sugerirCategoria`
    (sem regra → "Outro"), e avisa no tópico Loja do Jarvis (`/api/saft-auto/aviso`) para o
    Manel corrigir. Isto muda, só para este consumidor, a regra antiga "o catálogo é só da
    página" — decisão do Manel, 16/11/2026. Melhorar `REGRAS_SUGESTAO` melhora estas sugestões.
  - Falhas seguidas durante 10 min → email ao Manel. Detalhes e medições: `secretaria/testes/
    ZONESOFT-SAFT-PASSO1.md`.
- **Ler por REST exige `GiocoSaft.normalizarLido()`.** Um mapa com chaves numéricas (`porHora`,
  `porDiaSemana`, `produtos` com código numérico) chega por REST como LISTA com `null` nos
  buracos; o SDK do browser entrega a mesma lista sem esses índices. Com os `null`, a soma dos
  dias rebenta.
- **Teste de aceitação (bloqueia o merge de qualquer alteração ao `gioco-saft.js`, à importação
  da `vendas.html` ou ao `saft.mjs` do Worker):** `node testes/saft-paridade.js`. Para cada
  SAF-T real compara, depois de serialização canónica, o que gravam a `vendas.html` anterior
  ao `gioco-saft.js` (commit `25f27cb`, em jsdom, com `DOMParser` e JSZip), o
  `GiocoSaft.construirPayload()`, o Worker do Jarvis e a `vendas.html` actual — em quatro
  cenários (base vazia, só catálogo, histórico acumulado, reimportação) e com ficheiros
  corrompidos. As escritas são interceptadas numa base em memória: **nenhum teste toca no
  Firebase de produção**. Uma diferença de um cêntimo é falha — reporta-se, não se ajusta o
  teste. `scripts/testa-vendas-operacao.js` continua a valer para a regra do dia de operação.
- **`testes/package.json` é a única excepção a "sem package.json"**: instala `jsdom` e `jszip`
  só para o teste de paridade (`cd testes && npm install`; `node_modules` está no
  `.gitignore`). Nada disso é carregado por nenhuma página.
- **Melhorias vistas e NÃO feitas, por paridade** (ficam para decisão do Manel): a aritmética
  devia ser em cêntimos inteiros, como no resto do OS (hoje soma decimais e arredonda no fim);
  o mês é lido antes de os dias serem gravados (equivalente, mas não atómico); o registo
  `documentos` só existe no dia, não há log de importações.

### Definição de página shell completa

A fonte de verdade é o `estilo.html` + `gioco-shell.css`/`.js`. Uma página só está
"migrada" quando cumpre TUDO isto (o `scripts/verifica-shell.sh` verifica a parte
mecânica e é obrigatório antes de qualquer push que toque em páginas):

1. **Fontes.** Antonio 700 SÓ no h1/hero (`.greet-row h1`) e na marca da sidebar.
   Inter em todo o resto — nav, botões, tabelas, labels e NÚMEROS (`.num` =
   Inter + `tabular-nums`). **ZERO Space Mono** (decisão do Manel, 31 Ago/2026):
   nem `font-family`, nem no URL do Google Fonts. Nada de imports de fontes
   antigas. (O parágrafo antigo "Space Mono só se a página tiver números
   monoespaçados" está revogado.)
2. **Tokens.** Só os do shell (`--dough`, `--ink`, `--red`, `--white`…). Nenhum
   hex da família antiga: `#F5F2EC`, `#E2DDD1`, `#E8E2D4` — nem como fallback
   em JS (`tok('--line', '#E2DDD1')` conta como violação).
3. **Estrutura.** `.shell` > `.sidebar glass collapsed` (com `.glass-bend`,
   `.brand` com logo real, `<nav id="giocoNav">` + `giocoNav('pagina.html')`
   síncrono, `.sidebar-foot`) + `.main` > `.greet-row` (pin btn, h1 com `<b>`,
   toggle de tema) e conteúdo dentro de `.page`. **Nada do header vermelho
   antigo `● GIOCO®` nem do botão `🏠 Home`.**
4. **Cartões.** `.card`/`.panel`/`.kpi` sempre com `.glass-light` (ou `.glass`)
   na mesma tag; o hover levanta e ganha a **sombra dura vermelha**
   `4px 4px 0 var(--red)` — vem do shell, nunca duplicada por página.
5. **Sidebar.** Via nav partilhada (`giocoNav`), entrada ativa correta,
   allow-list (ver "Regra da navegação").
6. **Mobile.** Páginas usadas ao telemóvel: viewport `device-width` + opt-in
   `shell-mobile` (body class + `#navOverlay` + `giocoToggleMenu()` no pin).
   As restantes: `width=1200`. Um `@media` de largura próprio só com uso móvel real e
   documentado na secção de identidade visual (regra "shell desktop-first").
7. **Tema.** Claro/escuro funcional via toggle do shell; qualquer cor local tem
   par `[data-theme="dark"]` quando o token não resolve sozinho.
8. **Ícones.** Sprite local do `gioco-shell.js` (`<use href="#i-…">`), zero CDN.
   O sprite tem 65 símbolos (Set/2026: entraram `check`, `rotate-ccw`, `maximize-2`, `minimize-2`, `map-pin`, `monitor` e `inbox` para o Bloco 1 da UX Notion da `obrigacoes.html` — pills, cadeado, desfazer/restaurar e expandir a página do projeto; antes `grip-vertical`, `more-horizontal`, `columns`, `filter`, `arrow-up-down` e `copy` para a UX Notion da `obrigacoes.html`; antes `sparkles`, para o «Sugerir passos» da `obrigacoes.html`; antes `video`, para a videochamada nos eventos do Outlook da `calendario.html`; antes disso `chevron-left`, `calendar` e
   `clock` para o calendario.html, `music`, `play`, `pause`, `skip-back`,
   `skip-forward`, `volume-2`, `volume-x` para o cartão Música, e `wallet` para
   o cartão Posição Financeira do dashboard). A lista vive em `GIOCO_ICON_NAMES`.
   Zero emoji pictográfico (📋💶🏦…) como ícone de UI — exceções: os emblemas
   de categoria dentro de `.cat-chip .circle` (conteúdo, não ícone) e o export
   PNG de turnos da equipa.html (artwork de marca, não UI). Glifos geométricos
   de texto (✓ ✕ ▸ ▾ ★ ⚠) são tolerados como affordance textual.
9. **Auth.** Bloco padrão `autenticarEContinuar` (ver Restrição 5) em todas as
   páginas com Firebase.
10. **Home.** Toda a página pública tem cartão no `index.html`; páginas privadas
    nunca são linkadas de páginas públicas.
11. **Cascata.** O `<style>` local vem depois do `<link>`: nunca criar classe
    local com nome de classe do shell.

Fora do âmbito (lista de exceções do script): `abanca-callback.html`,
`privacidade.html`, `termos.html` (páginas de suporte, design próprio),
`_referencia-fase0.html` (arquivo histórico), `estilo.html` (montra — nav à
mão de propósito) e `prototipo-barra-mobile.html` (protótipo descartável, sem shell), `vendas-v2.html` (redesenho isolado, `gioco-v2.css` em vez do shell).

### Design system (`gioco-shell.css` / `gioco-shell.js`)

Páginas já migradas: `receitas.html`, `gestao.html`, `pagamentos.html`, `vendas.html`,
`equipa.html`, `mrn-dashboard.html`, `contagens.html`, `compras.html`, `tesouraria.html`, `tarefas.html`, `conta-bancaria.html`, `leitura-faturas.html`, `caixa.html`, `loja-sao-bento.html`, `foodcost.html` (nova, já no shell), `obrigacoes.html` (nova, Set/2026), `horario.html` (nova, Nov/2026). Por migrar: `index.html` (e as de suporte:
`abanca-callback`, `privacidade`, `termos`).

Ao migrar uma página, no `<head>` a seguir ao bloco de ícones: as fontes
(`Antonio` + `Inter` — nunca Space Mono, ver checklist acima) e
`<link rel="stylesheet" href="gioco-shell.css">`. A seguir a
`<body>`, `<script src="gioco-shell.js"></script>` — antes de qualquer markup
com `<use href="#i-...">`, para o sprite já estar no DOM.

**Gráficos.** Qualquer página que precise de barras, colunas, linha ou donut
carrega `gioco-charts.css`/`.js` e usa `GiocoChart.*`. Nunca reimplementar por
página; correcções vão sempre para o `gioco-charts`, igual à regra do shell.

Funções disponíveis: `barra()` (linha de barra horizontal HTML/CSS, para
listas), `barrasHorizontais()` (conjunto horizontal com eixo e régua),
`barrasVerticais()` (colunas em SVG), `linha()` (linha suavizada, com
`opts.series` para multi-série), `donut()` e `cores()` (tokens do tema
activo). Ver o comentário de cabeçalho de `gioco-charts.js` para as opts de
cada uma.

`linha()` e `barrasVerticais()` não devolvem SVG directamente — devolvem um
`<div class="chart-host">` vazio, desenhado só depois de `GiocoChart.montar()`
medir a largura real do host (viewBox = essa largura, escala sempre 1:1,
nunca um viewBox fixo esticado por CSS). Chamar `GiocoChart.montar()` depois
de qualquer `innerHTML` que possa ter criado `.chart-host` novos — no
vendas.html isso é no fim de `renderVistas()` e ao expandir uma secção. Têm
também tooltip com realce ao passar o rato/tocar (snap à coluna/ponto mais
próximo).

O estilo é o padrão do OS para qualquer gráfico novo: gridlines ténues
(nunca eixos grossos), escala sempre em valores redondos — nunca presa ao
máximo exacto dos dados —, uma cor neutra para o que não é destaque e uma
única cor de destaque (nunca uma cor por barra, excepto no donut, que usa
as fatias `--fatia-*`).

**Tokens.** Nunca redeclarar num `<style>` de página o que o shell já dá. A
semântica é o que interessa, não o nome:

| Token | Papel |
|---|---|
| `--dough` | fundo da página |
| `--ink` | texto principal **e** superfície que inverte com o tema (`.cat-chip.active`) |
| `--white` | **superfície**, não branco: no tema escuro resolve para `#1f1c17` |
| `--red` | superfície vermelha e **títulos** — igual nos dois temas, decisão do Manel |
| `--red-ink` | vermelho **em texto** secundário: clareia no escuro (o `--red` dá lá 3,35:1) |
| `--on-red` | texto **por cima** de vermelho: branco fixo. Nunca `--white` aqui |
| `--lime` `--mustard` `--blush` `--navy` `--sky` | superfícies de selo (continuam claras no escuro). `--sky` (#CFE2F3 / #5A8FC4 no escuro) entrou em Set/2026 para a 6.ª categoria do calendário |
| `--green` `--amber` (+ `-bg`) | cores de **estado** em texto e rebordo |
| `--muted` `--line` | texto secundário e riscas |
| `--grupo-1` … `--grupo-5` | cores de **grupo** da vista Quadro da `obrigacoes.html` (Set/2026): versão texto-segura de lime/mustard/blush/sky/navy, com par escuro. Ponto da pill, texto do «+ Novo» e fundo da coluna a 6 % via `color-mix()`. Nunca o azul/amarelo do Notion |

Sobre um selo cuja superfície não inverte, o texto é um literal fixo
(`#141414` / `#FFFFFF`) com par `[data-theme="dark"]` quando o fundo clareia —
é o que o shell já faz em `.status.ok/.warn/.high`.

**Armadilhas conhecidas** (todas já custaram uma sessão):

- `<button>` sem `color` explícita herda o preto do browser, não o `--ink`:
  ilegível no tema escuro. Aconteceu no `.cat-chip` (receitas) e no
  `.notif-item` (dashboard).
- O `.card` do shell **não tem fundo**: dá só raio e folga. O vidro vem de
  `.glass-light` (ou `.glass`), que tem de estar na mesma tag.
- O `::before` do `.glass-light` pinta por cima do conteúdo estático. Empurrar
  o conteúdo com `.card > *{ position:relative; z-index:1 }`.
- O shell dá `table{width:100%}`, `th{}` e `td{}` a elementos nus. Uma tabela
  estreita da página precisa de `width:auto` explícito.
- As regras `:nth-child` da sidebar param na **8ª** entrada (alargadas quando as
  Contagens entraram no menu): uma nav com mais perde a animação escalonada nas
  seguintes.
- O `<style>` da página vem **depois** do `<link>`: em empate de
  especificidade, o local ganha. Uma classe local com o nome de uma do shell
  (`.card`, `.num`) anula-a em silêncio. **Já acontece na `compras.html`**, que
  tem um `.card` próprio (o cartão de fornecedor: `display:flex`,
  `flex-direction:column`, `cursor:pointer`, `height:100%`). Secções novas
  dessa página usam `.panel glass-light`, não `.card` — senão herdam a coluna
  e o cursor de mão sem se perceber porquê.
- O `body` não inverte a **sua própria** `color`/`background` no tema escuro:
  os tokens mudam (o `--ink` do `body` fica claro) mas o `color` computado do
  `body` fica no valor claro. Os descendentes com `color:var(--ink)` explícita
  ficam bem; quem só **herda** fica a preto sobre fundo escuro. Numa tabela ou
  bloco de texto novo, declarar `color:var(--ink)` em vez de contar com a
  herança.

**Regra da navegação.** A lista de links da sidebar vive no `gioco-shell.js`
(`GIOCO_NAV_CONJUNTOS`), numa única definição. Cada página só declara a entrada
activa:

```html
<nav id="giocoNav"></nav>
<script>giocoNav('receitas.html');</script>
```

O `giocoNav(ativo, conjunto)` corre **síncrono**, num `<script>` logo a seguir
ao `<nav>`. Tem de ser assim: a `contagens.html` e a `equipa.html` têm JS
próprio que percorre `#sidebarEl .nav-row` antes do `DOMContentLoaded` (o menu
ao toque), e com a nav a aparecer mais tarde esse JS não encontrava linha
nenhuma. Não passar isto para `DOMContentLoaded`.

Há dois conjuntos, e é **allow-list, nunca deny-list**. O conjunto por omissão
é `publica`, e desde Set/2026 é **em grupos** (`GIOCO_NAV_HOME` +
`GIOCO_NAV_GRUPOS` no `gioco-shell.js`; `GIOCO_NAV_CONJUNTOS.publica` é a
lista plana derivada):

- **Home** (`index.html`) — linha própria no topo, fora de qualquer grupo,
  sempre visível, sem chevron nem maiúsculas.
- **GERAL** — contactos · **ANÁLISE** — vendas · padroes · resultados ·
  reconciliacao · custos · tesouraria · **OPERAÇÕES** — compras · pagamentos ·
  leitura-faturas · contagens · equipa · horario · gestao ·
  **PRODUTO** — receitas · foodcost · **MARCA** — social · **LOJA** —
  loja-sao-bento · caixa · centro-de-controlo (Loja em último, decisão do
  Manel; o centro de controlo passou de Operações para Loja em Set/2026).

Acordeão **estrito** (abrir um grupo fecha os outros). Ao carregar uma página
abre o grupo dela; na Home não abre nenhum; o grupo aberto fica em
`localStorage['gioco-nav-grupo']` (fallback só para páginas com nav pública
sem entrada, como a `contabilidade.html`). Não há atalhos nem favoritos.
`calendario.html` e `tarefas.html` são pessoais e **não** entram na nav
pública (sem autenticação, o PC da loja não as pode mostrar). Páginas sem
entrada hoje (`contabilidade.html`) continuam sem entrada até decisão em
contrário.

**Sidebar sem hover-collapse.** Aberta a 230px por omissão; o `#sidebarPinBtn`
(clique) encolhe-a para 84px e o estado fica em `localStorage['gioco-sidebar']`.
O `giocoNav()` aplica esse estado síncrono, antes do primeiro paint — a classe
`collapsed` no markup das páginas é só o valor inicial. Encolhida: ícone da
Home (navega direto) e UM ícone por grupo; clicar num abre um **flyout**
(`#giocoNavFlyout`, `position:fixed`, criado uma vez no body) com as páginas
do grupo — por clique, nunca por hover; fecha com Esc, clique fora, scroll ou
ao mexer no pin. Não empurra conteúdo nem provoca reflow. O menu ao toque
(`shell-mobile`) não mudou: os grupos dissolvem-se em `display:contents` e a
barra/painel continuam planos.

O `mrn-dashboard.html` é privado e pede `giocoNav('index.html', 'privada')` —
lista própria e plana (Home, Dashboard [`dashboard.html`, Set/2026], Tesouraria,
Calendário, Tarefas, Obrigações, Conta bancária) que **nunca se lista a si
própria**. Nenhum conjunto contém
`mrn-dashboard.html`: numa deny-list, esquecer a flag numa página nova expunha
o link.

A primeira entrada de ambos os conjuntos chama-se "Home" e aponta para
`index.html` — nunca a "corrigir" para `mrn-dashboard.html`, que era assim que
o link privado saía.

O `estilo.html` mantém a nav escrita à mão de propósito: são `<div>` sem href,
uma montra do componente `.nav-row`, não navegação a sério.

Depois de mexer em navegação, correr:

```
grep -rn 'href=[^>]*mrn-dashboard' --include=*.html .
```

Só `tesouraria.html`, `conta-bancaria.html`, `reconciliacao.html` (os back-links
`← Dashboard`) e `calendario.html` (o link "Ver no dashboard →" do bloco "Pedido da
loja") podem aparecer. Mais alguma coisa é fuga do link privado.

## Equipa (referência)
- **Manel** — Fundador
- **Alfredo Giangaspero** — Head of Operations (usa a loja e a caixa)
- **Mattia Pivetta** — Head of Product
- **Leonor Borges** — Head of Brand

## Mudança para o Supabase (em curso, ramo `supabase-migracao`)

**Plano desde 10/12/2026 (decisão do Manel):** o OS antigo (eatgioco.github.io, Firebase, ramo `main`) está
CONGELADO: nenhuma mudança, exceto se alguma coisa avariar. A equipa e os programas automáticos continuam lá.
O OS novo é construído em backhouse-os.pages.dev, neste ramo, com os dados que já estão no Supabase. A cópia do
Firebase só se repete quando o Manel pedir e na noite da troca.

As regras do Firebase expiram a 01/01/2027. A pasta `supabase/` tem:
- `migrations/` — o esquema (tabelas, RLS por empresa e papel, auditoria, vistas, Storage). Molde único:
  `gioco.preparar_tabela(tabela, area, com_loja)` dá a cada tabela as colunas comuns, RLS, rasto, auditoria e
  o bloqueio de DELETE. Papéis × áreas em `gioco.permissao_padrao()`; ajustes na tabela `permissoes`.
- `ferramentas/` — `aplicar-migracoes.mjs`, `testes-acesso.mjs` (`--local` corre numa base em memória;
  contra o Supabase corre numa transacção desfeita no fim) e `copia-firebase.mjs` (lê o Firebase SÓ com GET,
  repetível, conferência ao cêntimo). `ferramentas/package.json` é a 2.ª excepção a "sem package.json".
- `relatorios/` — fora do git (podem descrever fraquezas; o repo é público).
**Nomes em inglês (10/12/2026):** a base do Supabase e o código novo usam nomes em inglês (`snake_case`, tabelas no plural,
`company_id`/`store_id`, dinheiro em `*_cents`, `voided_at`, `created_at`/`updated_at`, `audit_log`, `job_status`; papéis
admin/owner/manager/staff). O mapa único é `supabase/ferramentas/lib/nomes-en.mjs`; `gera-nomes-en.mjs` gera dele a migração
`20261210090000_english_names.sql` (renomeia, não recria) e o `supabase/GLOSSARIO.md` (português → inglês). O interruptor
dos programas passou a `GIOCO_TARGET` (firebase | supabase). Os textos dos ecrãs continuam em português.
Segredos só no `.env` da raiz (no `.gitignore`); o modelo é o `.env.exemplo`. As páginas continuam no Firebase
até ao passo 4.

## OS novo em React (pasta `web/`, desde 11/12/2026, ramo `supabase-migracao`)

Decisão do Manel: o OS novo é **feito quase do zero em React**, área a área, ligado ao Supabase. As páginas HTML
são só referência para o que cada área faz; aproveitam-se a base de dados, os Workers, os programas e as regras.
Publicado em `backhouse-os.pages.dev/app/` (a Cloudflare corre `scripts/monta-site.sh`, que testa e monta `web/`).

- **As páginas HTML no site novo não gravam no Firebase**: o `monta-site.sh` injeta `scripts/firebase-read-only.js`
  em cada uma, e a montagem falha se faltar. O site da equipa (ramo `main`) não é tocado.
- **Vite + TypeScript + Tailwind + shadcn/ui** (a exceção a "sem frameworks, sem build" vale só para `web/`).
  `cd web && npm run check` = regras + testes + montagem.
- **Design: ninguém decide nada sem o Manel.** Só o aspeto de base do shadcn/ui. Cores, letras e espaçamentos SÓ em
  `web/src/theme/tokens.css`; textos SÓ em `web/src/i18n/` (`t("chave")`; o eslint recusa texto ou cor nas
  páginas); logótipo e cor de destaque de cada empresa em `companies.branding` (`logo_url`, `accent`, `accent_foreground`).
- **Línguas (12/2026)**: o ecrã nasce em **inglês** (`i18n/en.ts` manda nas chaves); `i18n/pt.ts` é a tradução, e uma
  chave a mais ou a menos não monta. `companies.language` = a da empresa (por omissão `en`); `members.language` = a da
  pessoa, que ganha (`set_my_language`). Datas e números com `locale()`. Endereços em inglês; os antigos em
  `config/old-routes.json` (só `palavra-passe` fica, por estar registada no Supabase).
- **Página de administrador**: estrutura do Shadcn Admin (menu ao lado), só para o papel `admin`; as funções da base
  de dados confirmam-no com `gioco.must_be_admin()`. Uma conta é uma linha de `members`; desativar é `active=false`.
- **Nunca nos baseamos num só software.** Para cada ecrã comparam-se vários de referência dessa área e junta-se o que cada um faz
  melhor. Antes de construir: dizer ao Manel o que se tira de cada um, com a fonte, e esperar pelo sim.
- **Página de administrador: ler SEMPRE `docs/decisoes-administrador.md` antes de continuar** (também depois de a conversa
  compactar) e atualizá-lo a cada decisão do Manel.
- **Funções e permissões** (migração `20261215090000_permissions.sql`): `roles` (de origem: administrator, store_manager, supervisor,
  employee) + `grants` (permissão e valor `on`|`self`|`stores`|`company`, da função ou exceção da pessoa) + `roles.visibility`/`role_sees`
  (que pessoas se veem) + `member_stores`. Lista de permissões em `gioco.permission_catalog()`. `members.role` é só `admin`|`member`.
  Toda a mudança de acessos passa por `change_access` (só administradores): se altera os acessos de alguém, responde com o ganha/perde e
  não grava até ser confirmada. Fica em `gioco.access_history`. Para saber se alguém pode: `gioco.can_on(permissão, pessoa)`.
  As áreas (`gioco.can`) só abrem a administradores até cada uma ser construída. Quem entra com PIN tem conta própria (`pin_user_id`)
  e só chega aos próprios dados. Tabelas com `store_id` só mostram as lojas da pessoa (`own_stores`).
- **Página nova**: componente em `web/src/pages/`, rota em `web/src/app/app.tsx` e endereço em
  `web/src/config/routes.json` (a Cloudflare serve um ficheiro por endereço).
- **Pessoas e convites** (migração `20261216090000_people.sql`): `add_person`, `invite_person`; quem foi convidado é um `members` com `active=false` e sem `joined_at`. O código do convite só existe no link (a base guarda o hash); aceita-se pelo Worker (`/invite/open`, `/invite/accept`).
- **Página de cada pessoa e edição em tabela** (migração `20261217090000_person_page.sql`): ficha de RH e contrato em `member_details`, notas em `person_notes`, itens com datas em `handed_items`; tudo só por funções (`person_page`, `people_table`, `save_people` — uma pessoa ou várias, tudo ou nada, confirma como o `change_access` —, `hand_item`, `return_item`, `add_note`, `new_pin`, `set_my_pin`). O que cada um pode mudar vem de `gioco.person_can`. Permissões novas: `documents`, `notes`, `record_items` (+ `edit_in_bulk`). Tipos de contrato: três de origem (`gioco.builtin_contracts`) + os da empresa em `contract_types` (`save_contract_type`, só administradores). Os documentos vão para o site do SharePoint "Backhouse OS" (passos em `docs/sharepoint-backhouse-os.md`): nada ligado até o Manel dizer que sim.
- **Entrada**: email + palavra-passe (Supabase Auth; só por convite) para dono e gerentes; nome + PIN para o staff.
  O PIN é validado em `public.pin_sign_in` (só o `service_role` a chama), através do Worker `servicos/auth/`
  (`backhouse-os-auth`; secrets `SUPABASE_URL` e `SUPABASE_SECRET_KEY`). Limites: 5 erradas = 15 min; 20 em 24 h = até
  haver PIN novo; 30 em 15 min da mesma rede. Um PIN só dá acesso de staff. Quem sai da equipa perde-o logo.
  Sessão por PIN acaba ao fechar o browser. A app sabe o que mostrar por `my_access()`; quem manda é a RLS.
