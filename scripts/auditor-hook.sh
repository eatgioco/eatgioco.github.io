#!/bin/bash
# Ligado em .claude/settings.json. Dois usos:
#   auditor-hook.sh push   — depois de um "git push": pede ao Claude que lance o auditor em segundo plano.
#   auditor-hook.sh inicio — a cada pedido novo: diz quantas correções do auditor estão em aberto.
cd "$(dirname "$0")/.." || exit 0
# Linhas da tabela depois da linha |---|---|---| (a do cabeçalho «| O quê |» não conta).
ABERTAS=$(awk '/^\|---/{t=1;next} t&&/^\| /{n++} END{print n+0}' docs/audits/open.md 2>/dev/null); ABERTAS=${ABERTAS:-0}

if [ "$1" = "inicio" ]; then
  [ "$ABERTAS" -gt 0 ] || exit 0
  jq -n --arg n "$ABERTAS" '{hookSpecificOutput:{hookEventName:"UserPromptSubmit",
    additionalContext:("Auditor: \($n) correções em aberto em docs/audits/open.md. Regra do Manel: num trabalho novo, corrige-as PRIMEIRO; não mexas em docs/audits/ (é o auditor que confirma e tira).")}}'
  exit 0
fi

CMD=$(jq -r '.tool_input.command // ""')
case "$CMD" in *"git push"*) ;; *) exit 0 ;; esac
[ "$(git rev-parse --abbrev-ref HEAD 2>/dev/null)" = "supabase-migracao" ] || exit 0
# O push do próprio auditor (só docs/audits/) não lança outro auditor.
FICHEIROS=$(git diff --name-only HEAD~1 HEAD 2>/dev/null | grep -v '^docs/audits/')
[ -n "$FICHEIROS" ] || exit 0
jq -n '{hookSpecificOutput:{hookEventName:"PostToolUse",
  additionalContext:"Publicação feita. Regra do Manel: lança AGORA, em segundo plano, o auditor independente — Agent com subagent_type general-purpose, run_in_background true, description \"Auditor do OS\", e como prompt o conteúdo de scripts/auditor-prompt.md (lê o ficheiro e passa-o tal e qual). Se já houver um auditor a correr, não lances outro. Não esperes por ele: segue logo com a tarefa seguinte."}}'
