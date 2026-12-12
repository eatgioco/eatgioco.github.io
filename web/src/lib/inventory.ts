// Reads docs/inventory.md into the map shown at /app/map. Runs at every build (vite.config.ts)
// and in the tests: an inventory line without a valid state stops the publication.
// No imports on purpose: vite.config.ts loads this file directly.

export type State = "done" | "waiting" | "loose" | "leaves"
export type MapNode = {
  name: string
  state: State
  /** Why it is waiting or loose. */
  reason?: string
  children: MapNode[]
}
export type SiteMap = {
  published: string
  count: Record<State, number>
  tree: MapNode
}

const STATES: Record<string, State> = {
  feito: "done",
  "à espera": "waiting",
  "ponta solta": "loose",
  "sai na troca": "leaves",
}
// The colour of a branch is the worst one inside it.
const WORST: State[] = ["loose", "waiting", "done", "leaves"]

/** "Upload [Carregar]" → "Upload"; "People (lista de pessoas)" → "People". */
const clean = (s: string) =>
  s
    .replace(/\s*\[[^\]]*\]/g, "")
    .replace(/\s*\([^)]*\)\s*$/, "")
    .trim()

function parseState(cell: string, line: number) {
  const m = cell.match(
    /^(feito|à espera|ponta solta|sai na troca)(?::\s*(.+))?$/
  )
  if (!m)
    throw new Error(
      `docs/inventory.md, line ${line}: no valid state («${cell}»)`
    )
  return { state: STATES[m[1]], reason: m[2] }
}

function branch(name: string, children: MapNode[]): MapNode {
  const states = children.map((c) => c.state)
  const state = WORST.find((s) => states.includes(s)) ?? "done"
  return { name, state, children }
}

/** docs/audits/open.md: one row per open correction, «| O quê | Onde | Regra |». */
function auditBranch(audits: string): MapNode | null {
  const items: MapNode[] = []
  for (const line of audits.split("\n")) {
    if (!line.startsWith("| ") || line.startsWith("| O quê")) continue
    const cells = line
      .split("|")
      .slice(1, -1)
      .map((c) => c.trim())
    if (cells.length !== 3 || /^-+$/.test(cells[0])) continue
    items.push({
      name: cells[0],
      state: "loose",
      reason: `${cells[1]} · ${cells[2]}`,
      children: [],
    })
  }
  return items.length ? branch("Auditor", items) : null
}

export function buildMap(
  md: string,
  published: string,
  root: string,
  audits = ""
): SiteMap {
  type Row = {
    name: string
    type: string
    where: string
    state: State
    reason?: string
  }
  const areas: { name: string; pages: { name: string; rows: Row[] }[] }[] = []
  const lines = md.split("\n")
  for (const [i, line] of lines.entries()) {
    if (line.startsWith("## Removidas")) break
    const area = line.match(/^## Área: (.+)$/)
    if (area) {
      areas.push({ name: clean(area[1]), pages: [] })
      continue
    }
    const page = line.match(/^### (.+)$/)
    if (page) {
      if (!areas.length)
        throw new Error(
          `docs/inventory.md, line ${i + 1}: page outside an area`
        )
      areas.at(-1)!.pages.push({ name: clean(page[1]), rows: [] })
      continue
    }
    if (!line.startsWith("| ") || line.startsWith("| Função")) continue
    const cells = line
      .split("|")
      .slice(1, -1)
      .map((c) => c.trim())
    if (cells.length !== 5)
      throw new Error(`docs/inventory.md, line ${i + 1}: expected 5 columns`)
    const p = areas.at(-1)?.pages.at(-1)
    if (!p)
      throw new Error(`docs/inventory.md, line ${i + 1}: row outside a page`)
    p.rows.push({
      name: clean(cells[0]),
      type: cells[1],
      where: cells[2],
      ...parseState(cells[4], i + 1),
    })
  }

  const count: Record<State, number> = {
    done: 0,
    waiting: 0,
    loose: 0,
    leaves: 0,
  }
  const audit = auditBranch(audits)
  if (audit) count.loose += audit.children.length
  const tree = branch(root, [
    ...(audit ? [audit] : []),
    ...areas.map((a) =>
      branch(
        a.name,
        a.pages.map((p) => {
          // Rows of type "separador" are tabs; a row whose place names a tab goes inside it.
          const tabs = p.rows
            .filter((r) => r.type.startsWith("separador"))
            .map((r) => ({
              row: r,
              key: r.name.replace(/^\d+ /, "").toLowerCase(),
              inside: [] as MapNode[],
            }))
          const top: (MapNode | (typeof tabs)[number])[] = []
          for (const r of p.rows) {
            count[r.state]++
            const tab = tabs.find((t) => t.row === r)
            if (tab) {
              top.push(tab)
              continue
            }
            const where = clean(
              r.where.replace(/^separador /, "")
            ).toLowerCase()
            const home = tabs.find(
              (t) =>
                where.length > 2 &&
                (t.key.startsWith(where) || where.startsWith(t.key))
            )
            const node = {
              name: r.name,
              state: r.state,
              reason: r.reason,
              children: [],
            }
            if (home) home.inside.push(node)
            else top.push(node)
          }
          return branch(
            p.name,
            top.map((n) =>
              "row" in n
                ? n.inside.length
                  ? {
                      ...branch(n.row.name, n.inside),
                      ...worstWith(n.row, n.inside),
                    }
                  : {
                      name: n.row.name,
                      state: n.row.state,
                      reason: n.row.reason,
                      children: [],
                    }
                : n
            )
          )
        })
      )
    ),
  ])
  return { published, count, tree }
}

/** A tab with rows inside: its own state counts too. */
function worstWith(row: { state: State; reason?: string }, inside: MapNode[]) {
  const states = [row.state, ...inside.map((c) => c.state)]
  return { state: WORST.find((s) => states.includes(s))!, reason: row.reason }
}
