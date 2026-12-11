import { useCallback } from "react"

import { locale, t, type TextKey } from "@/i18n"
import {
  contractOptions,
  keepContractTypes,
  type ContractType,
} from "@/lib/contracts"
import type { CustomField, Status } from "@/lib/permissions"
import { supabase } from "@/lib/supabase"
import { useLoad } from "@/lib/use-load"

/** What I can do on the page of a person. */
type Can =
  | "see"
  | "edit"
  | "hr"
  | "email"
  | "access"
  | "bulk"
  | "documents"
  | "see_documents"
  | "items"
  | "see_items"
  | "notes"
  | "invite"
  | "pin"
  | "deactivate"
export type Person = {
  id: string
  name: string
  is_me: boolean
  is_admin: boolean
  only_pin: boolean
  status: Status
  invite: { sent: string; expires: string; failed: string | null } | null
  role_id: string | null
  role_name: string | null
  all_stores: boolean
  stores: { id: string; name: string }[]
  start: string | null
  can: Record<Can, boolean>
  /** Only for whoever may see their personal info. */
  fields: Record<string, string> | null
  custom: Record<string, string> | null
}
export type PersonPageData = Person & {
  by_pin: boolean
  has_pin: boolean
  custom_fields: CustomField[]
  contract_types: ContractType[]
  items:
    | { id: string; name: string; handed: string; returned: string | null }[]
    | null
  notes: { id: string; body: string; author: string; at: string }[] | null
}

export function usePerson(company: string, id: string | null) {
  return useLoad(
    useCallback(async () => {
      const { data, error } = await supabase.rpc("person_page", {
        p_company: company,
        p_member: id,
      })
      if (error) throw error
      keepContractTypes((data as PersonPageData).contract_types)
      return data as PersonPageData
    }, [company, id])
  )
}

export type Kind =
  | "text"
  | "email"
  | "tel"
  | "date"
  | "hours"
  | "money"
  | "contract"
  | "role"
  | "stores"
  | "custom"
export type Group = "general" | "hr" | "agreement" | "custom"
export type PersonField = {
  key: string
  group: Group
  kind: Kind
  /** What it takes to change it. */
  can: Can
  label: TextKey
  placeholder?: TextKey
  custom?: CustomField
}
const field = (
  key: string,
  group: Group,
  kind: Kind,
  can: Can,
  placeholder?: TextKey
): PersonField => ({
  key,
  group,
  kind,
  can,
  label: `person.field.${key}` as TextKey,
  placeholder,
})

/** The fields of a person: the same in Add person, on their page and in the table. */
export const FIELDS: PersonField[] = [
  field("email", "general", "email", "email"),
  field("phone", "general", "tel", "edit", "add.phonePlaceholder"),
  field("role", "general", "role", "access"),
  field("stores", "general", "stores", "access"),
  field("start", "general", "date", "edit"),
  field("id_number", "hr", "text", "hr"),
  field("nif", "hr", "text", "hr"),
  field("niss", "hr", "text", "hr"),
  field("iban", "hr", "text", "hr", "add.ibanPlaceholder"),
  field("address", "hr", "text", "hr"),
  field("emergency_contact", "hr", "text", "hr"),
  field("contract_type", "agreement", "contract", "edit"),
  field("weekly_hours", "agreement", "hours", "edit"),
  field("gross_pay", "agreement", "money", "edit", "add.euro"),
  field("meal_allowance", "agreement", "money", "edit", "add.euroPerDay"),
]
export const fieldsOf = (group: Group) =>
  FIELDS.filter((f) => f.group === group)
export const customFields = (list: CustomField[]): PersonField[] =>
  list.map((f) => ({
    key: "custom:" + f.id,
    group: "custom",
    kind: "custom",
    can: "edit",
    label: "fields.title",
    custom: f,
  }))
export const fieldName = (f: PersonField) => f.custom?.title ?? t(f.label)

/** Every value is a text while it is being edited. Stores: "all", or their ids. */
export const ALL_STORES = "all"
export const storeIds = (v: string) =>
  v === ALL_STORES ? [] : v.split(",").filter(Boolean)
export function valueOf(p: Person, f: PersonField) {
  if (f.kind === "role") return p.role_id ?? ""
  if (f.kind === "stores")
    return p.all_stores ? ALL_STORES : p.stores.map((s) => s.id).join(",")
  if (f.custom) return p.custom?.[f.custom.id] ?? ""
  if (f.key === "start") return p.start ?? ""
  return p.fields?.[f.key] ?? ""
}
export const canChange = (p: Person, f: PersonField) =>
  p.can[f.can] && !(f.kind === "stores" && p.is_admin)

/** What save_people takes. */
export function toSave(values: [PersonField, string][]) {
  const out: Record<string, unknown> = {}
  const custom: Record<string, string> = {}
  for (const [f, v] of values) {
    if (f.custom) custom[f.custom.id] = v
    else if (f.kind === "stores") {
      out.all_stores = v === ALL_STORES
      out.stores = storeIds(v)
    } else out[f.key] = v
  }
  return Object.keys(custom).length > 0 ? { ...out, custom } : out
}

/** "1.234,56" and "1234.56" are the same number. */
export function numberText(v: string) {
  const s = v.replace(/[^\d.,-]/g, "")
  const at = Math.max(s.lastIndexOf(","), s.lastIndexOf("."))
  if (at < 0) return s
  // Three digits after the only mark: it separates the thousands.
  const marks = s.replace(/[^.,]/g, "").length
  if (s.length - at === 4 && marks === 1 && s[at] === ".")
    return s.replace(".", "")
  return s.slice(0, at).replace(/[.,]/g, "") + "." + s.slice(at + 1)
}
/** A value as it is read. */
export function shown(
  f: PersonField,
  v: string,
  names: {
    roles: { id: string; name: string }[]
    stores: { id: string; name: string }[]
  }
): string {
  if (!v) return ""
  const nameOf = (list: { id: string; name: string }[], id: string) =>
    list.find((x) => x.id === id)?.name ?? ""
  if (f.kind === "role") return nameOf(names.roles, v)
  if (f.kind === "stores")
    return v === ALL_STORES
      ? t("person.allStores")
      : storeIds(v)
          .map((id) => nameOf(names.stores, id))
          .join(", ")
  if (f.kind === "contract") return nameOf(contractOptions(), v)
  if (f.kind === "date" || f.custom?.type === "date") return dateText(v)
  if (f.kind === "money")
    return Number(v).toLocaleString(locale(), {
      style: "currency",
      currency: "EUR",
    })
  return v
}

/** 2026-12-14 → 14/12/2026 */
export function dateText(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number)
  const at = iso.length > 10 ? new Date(iso) : new Date(y, m - 1, d)
  return at.toLocaleDateString(locale(), {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  })
}
/** 14/12 */
export const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString(locale(), {
    day: "2-digit",
    month: "2-digit",
  })

export const initials = (name: string) => {
  const w = name.trim().split(/\s+/)
  return (
    (w[0]?.[0] ?? "") + (w.length > 1 ? w[w.length - 1][0] : "")
  ).toUpperCase()
}
