import { useSyncExternalStore } from "react"

import { en } from "./en"
import { pt } from "./pt"

export type TextKey = keyof typeof en
export type Language = "en" | "pt"

// English is the base. A new language is one more file, and one more line here.
const TEXTS: Record<Language, Record<TextKey, string>> = { en, pt }
export const LANGUAGES: { code: Language; name: string; locale: string }[] = [
  { code: "en", name: "English", locale: "en-GB" },
  { code: "pt", name: "Português", locale: "pt-PT" },
]

// The last language seen on this device: what the sign-in page uses.
const STORED = "bos.language"
const known = (code?: string | null): Language | undefined =>
  LANGUAGES.find((l) => l.code === code)?.code

let current: Language = known(localStorage.getItem(STORED)) ?? "en"
const listeners = new Set<() => void>()
document.documentElement.lang = current

/** An unknown language is English. */
export function setLanguage(code?: string | null) {
  const next = known(code) ?? "en"
  localStorage.setItem(STORED, next)
  if (next === current) return
  current = next
  document.documentElement.lang = next
  listeners.forEach((l) => l())
}

let picked: Language | undefined
/** The language chosen on the sign-in page, before we know who it is. */
export function pickLanguage(code: string) {
  picked = known(code)
  setLanguage(code)
}
export function takePicked() {
  const p = picked
  picked = undefined
  return p
}

export const useLanguage = () =>
  useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => current
  )

/** For dates and numbers. */
export const locale = () => LANGUAGES.find((l) => l.code === current)!.locale

/** The text of a key, with {name} style values filled in. */
export function t(key: TextKey, values: Record<string, string | number> = {}) {
  return TEXTS[current][key].replace(/\{(\w+)\}/g, (all, name) =>
    name in values ? String(values[name]) : all
  )
}
