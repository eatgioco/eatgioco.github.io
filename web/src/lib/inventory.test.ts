import { describe, expect, it } from "vitest"

import md from "../../../docs/inventory.md?raw"
import { buildMap } from "@/lib/inventory"

describe("inventory → map", () => {
  it("every line of docs/inventory.md has a valid state, and the map is made from it", () => {
    const map = buildMap(md, "2026-12-12T10:00:00Z", "OS")
    const all = Object.values(map.count).reduce((a, b) => a + b, 0)
    expect(all).toBe(
      md
        .split("## Removidas")[0]
        .split("\n")
        .filter((l: string) => /^\| (?!Função)/.test(l)).length
    )
    expect(map.tree.children.map((a) => a.name)).toContain("Administrator")
  })

  it("tabs hold the rows that name them, and a branch takes its worst colour", () => {
    const map = buildMap(
      `## Área: A\n### P (x)\n| Função | Tipo | Onde está | O que faz | Estado |\n|---|---|---|---|---|\n| Notes | separador | separadores | x | feito |\n| Add note | botão | separador Notes | x | ponta solta: falta |\n| Back | botão | topo | x | feito |\n`,
      "t",
      "OS"
    )
    const page = map.tree.children[0].children[0]
    expect(page.name).toBe("P")
    expect(page.children.map((c) => c.name)).toEqual(["Notes", "Back"])
    expect(page.children[0].children[0]).toMatchObject({
      name: "Add note",
      state: "loose",
      reason: "falta",
    })
    expect(map.tree.state).toBe("loose")
  })

  it("the auditor's open corrections show in red at the top of the map", () => {
    const map = buildMap(
      `## Área: A\n### P\n| Back | botão | topo | x | feito |\n`,
      "t",
      "OS",
      `| O quê | Onde | Regra |\n|---|---|---|\n| Botão duplicado | pages/x.tsx | opções repetidas |\n`
    )
    expect(map.tree.children[0]).toMatchObject({
      name: "Auditor",
      state: "loose",
      children: [
        { name: "Botão duplicado", reason: "pages/x.tsx · opções repetidas" },
      ],
    })
    expect(map.count.loose).toBe(1)
    expect(map.tree.state).toBe("loose")
  })

  it("a line without a state stops the publication", () => {
    expect(() =>
      buildMap(
        `## Área: A\n### P\n| X | botão | topo | x | talvez |\n`,
        "t",
        "OS"
      )
    ).toThrow(/no valid state/)
  })
})
