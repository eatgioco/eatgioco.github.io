import { createContext, useContext, useEffect, useState } from "react"

import { setLanguage, takePicked } from "@/i18n"
import { supabase } from "@/lib/supabase"

export type Level = "" | "read" | "write"
export type Branding = {
  logo_url?: string
  accent?: string
  accent_foreground?: string
}
export type Access = {
  company_id: string
  company_name: string
  branding: Branding
  company_language: string
  language: string | null
  name: string
  is_admin: boolean
  role_name: string | null
  areas: Record<string, Level>
  /** Are there other people this person may see? */
  sees_people: boolean
}

type State =
  | { status: "loading" | "signedOut" | "noAccess" | "failed" }
  | { status: "ready"; access: Access }

const Context = createContext<State & { retry: () => void }>({
  status: "loading",
  retry: () => {},
})

/** The logo and accent colour of the company replace the base ones. */
function applyBranding(b: Branding = {}) {
  const set = (name: string, value?: string) =>
    value
      ? document.documentElement.style.setProperty(name, value)
      : document.documentElement.style.removeProperty(name)
  set("--primary", b.accent)
  set("--primary-foreground", b.accent_foreground)
}

export function AccessProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<string | null>()
  const [state, setState] = useState<State>({ status: "loading" })
  const [turn, setTurn] = useState(0)

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) =>
      setUser(session?.user.id ?? null)
    )
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!user) return
    let alive = true
    supabase.rpc("my_access").then(({ data, error }) => {
      if (!alive) return
      if (error) return setState({ status: "failed" })
      const first = (data as Access[])[0]
      if (first) {
        // Chosen on the sign-in page a moment ago: from now on it is theirs.
        const picked = takePicked()
        if (picked && picked !== first.language) {
          first.language = picked
          void supabase
            .rpc("set_my_language", {
              p_company: first.company_id,
              p_language: picked,
            })
            .then()
        }
        setLanguage(first.language ?? first.company_language)
      }
      applyBranding(first?.branding)
      setState(
        first ? { status: "ready", access: first } : { status: "noAccess" }
      )
    })
    return () => {
      alive = false
      applyBranding()
      setState({ status: "loading" })
    }
  }, [user, turn])

  const value: State =
    user === undefined
      ? { status: "loading" }
      : user === null
        ? { status: "signedOut" }
        : state
  return (
    <Context value={{ ...value, retry: () => setTurn((n) => n + 1) }}>
      {children}
    </Context>
  )
}

export const useAccessState = () => useContext(Context)

/** The access, where there may be no session (the invitation page). */
export function useMaybeAccess() {
  const s = useContext(Context)
  return s.status === "ready" ? s.access : undefined
}

/** The access, only inside the signed-in pages. */
export function useAccess() {
  const s = useContext(Context)
  if (s.status !== "ready") throw new Error("no access")
  return s.access
}
