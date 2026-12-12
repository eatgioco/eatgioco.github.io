import { useEffect, useState } from "react"
import { Navigate, useLocation } from "react-router"

import { useAccessState } from "@/app/access"
import { BASE_PATH } from "@/config/app"
import routes from "@/config/routes.json"
import { locale, t } from "@/i18n"
import type { MapNode, SiteMap, State } from "@/lib/inventory"
import { supabase } from "@/lib/supabase"

// Not part of the product: only the owner of the platform sees it, and it is in no menu.
// The map is made from docs/inventory.md at every publication (vite.config.ts).
const STATES: State[] = ["done", "waiting", "loose", "leaves"]
const EVERY_MINUTE = 60_000
const COLOUR: Record<State, string> = {
  done: "bg-(--map-done)",
  waiting: "bg-(--map-waiting)",
  loose: "bg-(--map-loose)",
  leaves: "bg-(--map-leaves)",
}

function Dot({ state }: { state: State }) {
  return (
    <span
      className={`mt-1.5 inline-block size-2 shrink-0 rounded-full ${COLOUR[state]}`}
    />
  )
}

/** One line per item, with the ├─ └─ │ of a tree. */
type Line = { prefix: string; node: MapNode }
function lines(node: MapNode, prefix = "", last = true, root = true): Line[] {
  const here = { prefix: root ? "" : prefix + (last ? "└─ " : "├─ "), node }
  const next = root ? "" : prefix + (last ? "   " : "│  ")
  const rest = node.children.flatMap((c, i) =>
    lines(c, next, i === node.children.length - 1, false)
  )
  return [here, ...rest]
}

export function MapPage() {
  const state = useAccessState()
  const from = useLocation().pathname
  const [owner, setOwner] = useState<boolean>()
  const [map, setMap] = useState<SiteMap>()

  useEffect(() => {
    if (state.status !== "ready") return
    void supabase
      .rpc("i_own_the_platform")
      .then(({ data }) => setOwner(data === true))
  }, [state.status])

  // Fetches the small map file every minute and draws again only when it changed.
  useEffect(() => {
    if (!owner) return
    let last = ""
    const get = () =>
      fetch(BASE_PATH + "/map.json", { cache: "no-store" })
        .then((r) => (r.ok ? r.text() : ""))
        .then((text) => {
          if (!text || text === last) return
          last = text
          setMap(JSON.parse(text) as SiteMap)
        })
        .catch(() => {})
    void get()
    const id = setInterval(get, EVERY_MINUTE)
    return () => clearInterval(id)
  }, [owner])

  if (state.status === "signedOut")
    return <Navigate to={"/" + routes.signIn} state={{ from }} replace />
  if (state.status === "noAccess" || owner === false)
    return <Navigate to="/" replace />
  if (!map) return null

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-3 p-4 font-mono text-sm">
      <div>
        <p>{t("map.summary", map.count)}</p>
        <p className="text-muted-foreground">
          {t("map.published", {
            when: new Date(map.published).toLocaleString(locale(), {
              dateStyle: "medium",
              timeStyle: "short",
            }),
          })}
        </p>
      </div>
      <p className="flex flex-wrap gap-x-4 gap-y-1 text-muted-foreground">
        {STATES.map((s) => (
          <span key={s} className="flex gap-1.5">
            <Dot state={s} />
            {t(`map.${s}`)}
          </span>
        ))}
      </p>
      <ul>
        {lines(map.tree).map(({ prefix, node }, i) => (
          <li key={i} className="flex gap-1.5">
            <span className="whitespace-pre text-muted-foreground">
              {prefix}
            </span>
            <Dot state={node.state} />
            <span>
              {node.name}
              {node.reason && (
                <span className="text-muted-foreground">
                  {" — "}
                  {node.reason}
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>
    </main>
  )
}
