import { pt } from "./pt"

export type TextKey = keyof typeof pt
type Texts = Record<TextKey, string>

const languages: Record<string, Texts> = { pt }
const current: Texts = languages.pt

/** The text of a key, with {name} style values filled in. */
export function t(key: TextKey, values: Record<string, string | number> = {}) {
  return current[key].replace(/\{(\w+)\}/g, (all, name) =>
    name in values ? String(values[name]) : all
  )
}
