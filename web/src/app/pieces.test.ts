// The OS uses one piece for each thing (CLAUDE.md). If one of these fails, the site does not change.
import { expect, test } from "vitest"

// Every source file, as text (the pieces of shadcn/ui themselves stay out).
const sources = import.meta.glob<string>(
  ["../**/*.{ts,tsx}", "!../**/*.test.*"],
  {
    query: "?raw",
    import: "default",
    eager: true,
  }
)
const using = (pattern: RegExp) =>
  Object.entries(sources)
    .map(([f, text]) => [f.replace(/^\.\.\//, ""), text] as const)
    .filter(
      ([f, text]) => !f.startsWith("components/ui/") && pattern.test(text)
    )
    .map(([f]) => f)
    .sort()

test("uma só peça de separadores", () => {
  expect(using(/@\/components\/ui\/tabs["']/)).toEqual([
    "components/page-tabs.tsx",
  ])
})

test("uma só peça de botões", () => {
  expect(using(/@\/components\/ui\/button["']/)).toEqual([
    "components/button.tsx",
  ])
})

test("uma só peça de cabeçalho de página, e o cartão nas páginas de entrada", () => {
  expect(using(/<h1[\s>]/)).toEqual([
    "components/entry-card.tsx",
    "components/page-header.tsx",
  ])
  // A detail page has one level: "[section] › [name ⌄]".
  expect(using(/<PageHeader\b[^>]*?\b(path|here)=/)).toEqual([])
  expect(using(/@\/components\/ui\/card["']/)).toEqual([
    "components/entry-card.tsx",
    "pages/contacts.tsx", // the contact cards are content, not a page
  ])
})

test("uma só peça de janela, em dois tamanhos", () => {
  expect(using(/@\/components\/ui\/dialog["']/)).toEqual([
    "components/window.tsx",
  ])
  expect(using(/<DialogContent[^>]*className=/)).toEqual([])
})

test("confirmações sempre numa janela do OS", () => {
  expect(using(/(^|[^\w.])(window\.)?confirm\(/m)).toEqual([])
})

test("um só ícone de menu de ações", () => {
  expect(
    using(/\b(MoreHorizontal|MoreVertical|EllipsisVertical|Ellipsis)\b/)
  ).toEqual(["components/actions-button.tsx"])
})

test("o botão de gravar diz sempre Save", async () => {
  const { en } = await import("@/i18n/en")
  const saves = Object.entries(en).filter(
    ([k, v]) => /^Save\b/.test(v as string) && k !== "views.save"
  )
  expect(saves).toEqual([["common.save", "Save"]])
})

test("uma só peça de lista e de tabela, com caixa e contorno", () => {
  expect(using(/@\/components\/ui\/table["']/)).toEqual([
    "components/table.tsx",
  ])
  expect(using(/\bdivide-y\b/)).toEqual(["components/list.tsx"])
})
