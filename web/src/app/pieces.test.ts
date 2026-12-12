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
// "../components/x.tsx" → "components/x.tsx"; "./x.tsx" (this folder) → "app/x.tsx"
const norm = (f: string) => f.replace(/^\.\.\//, "").replace(/^\.\//, "app/")
const using = (pattern: RegExp) =>
  Object.entries(sources)
    .map(([f, text]) => [norm(f), text] as const)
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

test("pastas e nomes: a mesma lógica em todo o OS", async () => {
  const names = Object.keys(sources).map(norm)
  // components/ only holds the unique pieces of the whole OS
  expect(
    names
      .filter((f) => /^components\/[^/]+$/.test(f))
      .map((f) => f.replace(/^components\//, ""))
      .sort()
  ).toEqual(
    [
      "actions-button.tsx",
      "button.tsx",
      "columns-menu.tsx",
      "confirm.tsx",
      "entry-card.tsx",
      "filter-button.tsx",
      "language.tsx",
      "list.tsx",
      "page-header.tsx",
      "page-tabs.tsx",
      "status.tsx",
      "table.tsx",
      "window.tsx",
    ].sort()
  )
  // one page per address, with the same name
  const { default: routes } = await import("@/config/routes.json")
  const pages = names
    .filter((f) => /^pages\/[^/]+\.tsx$/.test(f))
    .map((f) => f.replace(/^pages\/|\.tsx$/g, ""))
  for (const page of pages)
    expect(Object.values(routes as Record<string, string>)).toContain(
      page === "password" ? "palavra-passe" : page
    )
  // file names: English, lower case with hyphens
  for (const f of names)
    expect(f).toMatch(/^[a-z0-9/-]+(\.test)?\.(ts|tsx|json|css)$/)
})

test("um só botão de filtro e uma só escolha de colunas", () => {
  expect(using(/\bListFilter\b/)).toEqual(["components/filter-button.tsx"])
  expect(using(/\bColumns3\b/)).toEqual(["components/columns-menu.tsx"])
  // no page imports another page
  expect(using(/from "@\/pages\//).filter((f) => f !== "app/app.tsx")).toEqual(
    []
  )
})
