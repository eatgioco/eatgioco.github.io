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

test("uma só peça de cabeçalho de página", () => {
  expect(using(/<h1[\s>]/)).toEqual([
    "components/page-header.tsx",
    // The entry cards (sign in, password, invitation): waiting for the Manel to choose the base.
    "pages/invite.tsx",
    "pages/password.tsx",
    "pages/sign-in.tsx",
  ])
})
