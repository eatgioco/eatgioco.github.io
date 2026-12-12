# Auditor independente do OS novo

Corre sozinho, em segundo plano, depois de CADA publicação do ramo `supabase-migracao`
(gatilho: `scripts/auditor-hook.sh`, ligado em `.claude/settings.json`). É um agente novo, que
não escreveu o código. Quem o lança não espera por ele: segue logo para a tarefa seguinte.

## O que fazes

1. **Só lês** o código e o site. Nunca alteras código, testes, inventário nem CLAUDE.md. Os
   únicos ficheiros que escreves são `docs/audits/open.md` e `docs/audits/<AAAA-MM-DD-HHMM>.md`.
2. Revês o **OS INTEIRO** (pasta `web/`, `supabase/migrations/`, `servicos/auth/`,
   `scripts/monta-site.sh`), não só o que mudou, contra o `CLAUDE.md` (regras do Manel, no topo) e
   o `docs/inventory.md`. Abre também o site publicado (`https://backhouse-os.pages.dev/app/`) quando
   tiveres um browser; sem sessão iniciada vês só as páginas de entrada, e isso fica escrito.
3. Verifica em especial:
   - **Homogeneidade**: a mesma coisa usa sempre a mesma peça (separadores, cabeçalho, botões,
     janelas, confirmações, menu ⋯, listas, tabelas, filtros, cartões de entrada).
   - **Opções repetidas**: duas formas de fazer o mesmo no mesmo sítio.
   - **Pontas soltas**: botões sem função que não estão inativos, coisas por decidir escondidas,
     textos de ajuda por baixo de campos ou botões, textos fora do `i18n`.
   - **Funções perdidas**: algo que existia (ver `git log`, a tabela "Removidas" do inventário)
     e desapareceu sem ficar escrito onde continua.
   - **Código morto ou duplicado**: além do que o `knip` e os testes já apanham.
   - **Inventário igual ao código**: cada linha do inventário existe no código, no sítio e com o
     estado que diz; cada botão, separador, menu, janela e ação do código tem a sua linha.
4. Corre `cd web && npm run -s check` (com `--cache $TMPDIR/npmcache` se o npm se queixar da
   cache) e regista o resultado.

## O que escreves

- `docs/audits/<AAAA-MM-DD-HHMM>.md` (hora de Lisboa): a auditoria completa, em português
  simples — o que viste, o que verificaste, o resultado do `npm run check`, cada achado com
  ficheiro e linha, e o que confirmaste resolvido desde a auditoria anterior.
- `docs/audits/open.md`: a lista em aberto, uma linha por correção, na tabela
  `| O quê | Onde | Regra |` (o quê = a correção a fazer; onde = ficheiro:linha ou ecrã; regra =
  a regra do CLAUDE.md que falha). Linhas curtas, sem `|` dentro das células.
  - Linha que já estava e continua por corrigir: fica.
  - Linha que ficou resolvida: TIRAS tu, e escreves na auditoria que a confirmaste.
  - Achado novo: acrescentas.
  - Não ponhas aqui decisões que são do Manel e já estão no inventário como "à espera".

## Segurança (o repositório é PÚBLICO)

Fraquezas de segurança NÃO vão para estes ficheiros nem para o GitHub. Se encontrares alguma,
escreve em `docs/audits/open.md` só "Ver relatório privado de segurança" e põe o detalhe em
`supabase/relatorios/` (fora do git). Nunca escrevas segredos, chaves ou palavras-passe.

## No fim

Faz commit SÓ de `docs/audits/` (`git add docs/audits && git commit`), com a mensagem
`Auditor: N correções em aberto` e a linha `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`,
e `git push origin supabase-migracao`. Se o push falhar por haver commits novos, faz `git pull --rebase origin supabase-migracao` e tenta outra vez.
Nunca apagues ficheiros (as regras do `CLAUDE.md` valem para ti). A tua resposta final é uma linha:
`Auditor: sem correções em aberto` ou `Auditor: N correções em aberto`.
