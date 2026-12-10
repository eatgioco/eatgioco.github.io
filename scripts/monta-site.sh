#!/usr/bin/env bash
# monta-site.sh — junta em _site/ SÓ os ficheiros que o browser precisa.
#
# É o "Build command" da Cloudflare Pages (pasta de saída: _site). Sem isto a Cloudflare publicava
# o repositório inteiro (CLAUDE.md, supabase/, servicos/, scripts/…), mesmo com o código privado.
# É uma lista do que ENTRA, nunca do que fica de fora: um ficheiro novo que não seja uma página,
# um gioco-*.js/.css ou um dos nomes de baixo não é publicado. Se uma página carregar um ficheiro
# que não está em _site/, a montagem FALHA e a Cloudflare mantém no ar a versão anterior.
#
# Correr à mão:  bash scripts/monta-site.sh [pasta]   (por omissão _site; a pasta tem de não existir)
set -euo pipefail
cd "$(dirname "$0")/.."

SAIDA="${1:-_site}"
if [ -e "$SAIDA" ]; then echo "A pasta $SAIDA já existe: escolhe outra ou move-a." >&2; exit 1; fi
mkdir -p "$SAIDA"

# Páginas da raiz, menos as que começam por "_" (arquivo histórico).
for f in *.html; do case "$f" in _*) ;; *) cp "$f" "$SAIDA/" ;; esac; done
cp gioco-*.js gioco-*.css "$SAIDA/"
cp Logo_Tomato_5x.png manifest.json robots.txt "$SAIDA/"
cp -R icons "$SAIDA/"
if [ -d img ]; then cp -R img "$SAIDA/"; fi

# Sem um 404.html a Cloudflare respondia a qualquer endereço errado com a página inicial.
cat > "$SAIDA/404.html" <<'HTML'
<!doctype html><html lang="pt"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>GIOCO OS</title></head>
<body style="font-family:Inter,system-ui,sans-serif;background:#FFEDDA;color:#141414;padding:40px"><h1>Página não encontrada</h1><p><a href="/index.html" style="color:#D91124">Ir para o GIOCO OS</a></p></body></html>
HTML

# Que ramo e versão estão no ar (a Cloudflare preenche estas variáveis na montagem).
printf '{"branch":"%s","commit":"%s"}\n' "${CF_PAGES_BRANCH:-}" "${CF_PAGES_COMMIT_SHA:-}" > "$SAIDA/version.json"

# Todos os ficheiros nossos que as páginas carregam têm de estar lá.
faltam=0
for f in "$SAIDA"/*.html; do
  for alvo in $(grep -oE '(src|href)="[^"#:?{}+ ]+\.(js|css|png|jpg|svg|json|ico|webp)(\?[^"]*)?"' "$f" | sed -E 's/^(src|href)="//; s/"$//; s/\?.*$//' | sort -u); do
    if [ ! -f "$SAIDA/${alvo#/}" ]; then echo "FALTA $alvo (pedido por $(basename "$f"))" >&2; faltam=1; fi
  done
done
[ "$faltam" = 0 ] || exit 1

echo "Site montado em $SAIDA: $(find "$SAIDA" -type f | wc -l | tr -d ' ') ficheiros, $(ls "$SAIDA"/*.html | wc -l | tr -d ' ') páginas."
