import { createClient } from "@supabase/supabase-js"

import {
  AUTH_WORKER_URL,
  SUPABASE_PUBLISHABLE_KEY,
  SUPABASE_URL,
} from "@/config/app"

export const isConfigured = SUPABASE_PUBLISHABLE_KEY !== ""

// Email sign-ins stay on the device. A PIN sign-in is for shared devices: it ends
// when the browser closes, so it lives in sessionStorage only.
const PIN_FLAG = "bos.pinSession"
const storage = {
  getItem: (k: string) => sessionStorage.getItem(k) ?? localStorage.getItem(k),
  setItem: (k: string, v: string) =>
    (sessionStorage.getItem(PIN_FLAG) ? sessionStorage : localStorage).setItem(
      k,
      v
    ),
  removeItem: (k: string) => {
    sessionStorage.removeItem(k)
    localStorage.removeItem(k)
  },
}

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY || "missing",
  { auth: { storage, flowType: "implicit", detectSessionInUrl: true } }
)

type WorkerReply = {
  ok: boolean
  error?: string
  data: Record<string, unknown>
}

/** Calls the sign-in Worker. Never throws: no network is error "unavailable". */
export async function callWorker(
  path: "/pin" | "/invite/open" | "/invite/accept",
  body: object,
  token?: string
): Promise<WorkerReply> {
  try {
    const r = await fetch(AUTH_WORKER_URL + path, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: "Bearer " + token } : {}),
      },
      body: JSON.stringify(body),
    })
    const data = await r.json()
    return { ok: r.ok, error: r.ok ? undefined : data.error, data }
  } catch {
    return { ok: false, error: "unavailable", data: {} }
  }
}

/** The session of whoever just accepted an invitation. True when it worked. */
export async function startSession(data: Record<string, unknown>) {
  sessionStorage.removeItem(PIN_FLAG)
  const { error } = await supabase.auth.setSession({
    access_token: String(data.access_token),
    refresh_token: String(data.refresh_token),
  })
  return !error
}

/** Did this session come in with a PIN? */
export const signedInByPin = () => !!sessionStorage.getItem(PIN_FLAG)

/** Signs in with name + PIN. Returns undefined when it worked, or an error code. */
export async function signInWithPin(name: string, pin: string) {
  const r = await callWorker("/pin", { name, pin })
  if (!r.ok) return r.error ?? "unavailable"
  sessionStorage.setItem(PIN_FLAG, "1")
  const { error } = await supabase.auth.setSession({
    access_token: String(r.data.access_token),
    refresh_token: String(r.data.refresh_token),
  })
  return error ? "unavailable" : undefined
}

export async function signInWithPassword(email: string, password: string) {
  sessionStorage.removeItem(PIN_FLAG)
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (!error) return undefined
  if (error.status === 429) return "tooMany"
  return error.code === "invalid_credentials" ? "wrongPassword" : "unavailable"
}

export async function signOut() {
  await supabase.auth.signOut({ scope: "local" })
  sessionStorage.removeItem(PIN_FLAG)
}
