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
    "areas/contacts/contact-card.tsx", // the contact cards are content, not a page
    "components/entry-card.tsx",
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
      "contract-dialog.tsx",
      "entry-card.tsx",
      "field-input.tsx",
      "filter-button.tsx",
      "language.tsx",
      "list.tsx",
      "page-header.tsx",
      "page-tabs.tsx",
      "password-form.tsx",
      "search.tsx",
      "status.tsx",
      "stores-input.tsx",
      "table.tsx",
      "window.tsx",
    ].sort()
  )
  // one page per address, with the same name
  const { default: routes } = await import("@/config/routes.json")
  const pages = names
    .filter((f) => /^pages\/[^/]+\.tsx$/.test(f))
    .map((f) => f.replace(/^pages\/|\.tsx$/g, ""))
  const file = (route: string) =>
    route === "palavra-passe" ? "password" : route
  for (const page of pages)
    expect(Object.values(routes as Record<string, string>).map(file)).toContain(
      page
    )
  // …and the other way: every address has its own page file
  for (const route of Object.values(routes as Record<string, string>))
    expect(pages, route).toContain(file(route))
  // file names: English, lower case with hyphens
  for (const f of names)
    expect(f).toMatch(/^[a-z0-9/-]+(\.test)?\.(ts|tsx|json|css)$/)
})

test("uma só peça de pesquisa", () => {
  expect(using(/type="search"/)).toEqual(["components/search.tsx"])
})

test("um só botão de filtro e uma só escolha de colunas", () => {
  expect(using(/\bListFilter\b/)).toEqual(["components/filter-button.tsx"])
  expect(using(/\bColumns3\b/)).toEqual(["components/columns-menu.tsx"])
  // no page imports another page
  expect(using(/from "@\/pages\//).filter((f) => f !== "app/app.tsx")).toEqual(
    []
  )
})

// Each common piece wraps its shadcn/ui base, and only it may use that base.
const ONLY = {
  tabs: ["components/page-tabs.tsx"],
  button: ["components/button.tsx"],
  dialog: ["components/window.tsx"],
  table: ["components/table.tsx"],
  sheet: [] as string[],
  skeleton: [] as string[],
  tooltip: ["app/layout.tsx"],
  sidebar: ["app/layout.tsx"],
}
test("cada peça comum é a única a usar a sua base", () => {
  for (const [base, owners] of Object.entries(ONLY))
    expect(using(new RegExp(`@/components/ui/${base}["']`)), base).toEqual(
      owners
    )
  // every common piece is used somewhere
  for (const piece of Object.keys(sources)
    .map(norm)
    .filter((f) => /^components\/[^/]+\.tsx$/.test(f))) {
    const name = piece.replace(/^components\/|\.tsx$/g, "")
    expect(using(new RegExp(`@/components/${name}["']`)), piece).not.toEqual([])
  }
})

// Every area: its pages in config/areas.json, a folder areas/<area>/ with its own tests,
// and its parts used only by that area.
const tests = Object.keys(import.meta.glob("../areas/*/*.test.tsx")).map(norm)
test("cada área tem a sua pasta, os seus testes e as suas peças só para si", async () => {
  const { default: areas } = await import("@/config/areas.json")
  const { default: routes } = await import("@/config/routes.json")
  const listed = Object.values(areas as Record<string, string[]>).flat()
  expect([...listed].sort()).toEqual(Object.keys(routes).sort())
  for (const [area, keys] of Object.entries(
    areas as Record<string, string[]>
  )) {
    expect(tests, area).toContain(`areas/${area}/${area}.test.tsx`)
    const own = keys.map(
      (k) =>
        `pages/${(routes as Record<string, string>)[k] === "palavra-passe" ? "password" : (routes as Record<string, string>)[k]}.tsx`
    )
    for (const f of using(new RegExp(`@/areas/${area}/`)))
      expect(
        f.startsWith(`areas/${area}/`) || own.includes(f),
        `${f} uses areas/${area}`
      ).toBe(true)
  }
  for (const f of Object.keys(sources)
    .map(norm)
    .filter((f) => f.startsWith("areas/")))
    expect(Object.keys(areas)).toContain(f.split("/")[1])
})
