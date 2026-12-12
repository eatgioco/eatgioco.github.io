import { keepContractTypes, type ContractType } from "@/lib/contracts"
import { useCallback } from "react"

import type { TextKey } from "@/i18n"
import { supabase } from "@/lib/supabase"
import { useLoad } from "@/lib/use-load"

/** What a permission is worth: off, on, or over whom. */
export type Value = "" | "on" | "self" | "stores" | "company"
export type Grants = Record<string, Value>
export const VISIBILITIES = [
  "company",
  "roles",
  "stores",
  "manual",
  "self",
] as const
export type Visibility = (typeof VISIBILITIES)[number]
export type Permission = {
  key: string
  theme: string
  scopes: Value[]
  needs: string | null
  admin_only: boolean
}
// Only an administrator gets the optional parts of a role and a member.
export type Role = {
  id: string
  name: string
  key: string | null
  people?: number
  visibility?: Visibility
  seen?: string[]
  grants?: Grants
  /** Can I add someone with it? */
  can_give: boolean
}
export type Member = {
  id: string
  name: string
  role_id: string | null
  is_admin: boolean
  active: boolean
  external: boolean
  is_me: boolean
  all_stores: boolean
  stores: string[]
  hired: string | null
  status: Status
  invite: { sent: string; expires: string; failed: string | null } | null
  can_invite: boolean
  can_bulk: boolean
  can_deactivate: boolean
  only_pin?: boolean
  exceptions?: Grants
}
export const FIELD_TYPES = [
  "text",
  "long_text",
  "date",
  "number",
  "choice",
] as const
export type CustomField = {
  id: string
  title: string
  type: (typeof FIELD_TYPES)[number]
  options: string[]
  required: boolean
}
export type PeopleView = {
  id: string
  name: string
  config: object
  is_default: boolean
  mine: boolean
}
export type Overview = {
  can_edit: boolean
  can_add: boolean
  /** May write personal and contract details when adding someone. */
  can_add_details: boolean
  can_export: boolean
  /** Do I have every store, including the ones created later? */
  all_stores: boolean
  can_bulk: boolean
  custom_fields: CustomField[]
  contract_types: ContractType[]
  views: PeopleView[]
  catalog: Permission[]
  stores: { id: string; name: string }[]
  roles: Role[]
  members: Member[]
}

export function useOverview(company: string) {
  return useLoad<Overview | undefined>(
    useCallback(async () => {
      // Without a company, nothing to load (whoever does not see other people).
      if (!company) return undefined
      const { data, error } = await supabase.rpc("access_overview", {
        p_company: company,
      })
      if (error) throw error
      keepContractTypes((data as Overview).contract_types)
      return data as Overview
    }, [company])
  )
}

export const ADMINISTRATOR = "administrator"
export const EMPLOYEE = "employee"

export const permissionName = (key: string) => `permission.${key}` as TextKey
export const themeName = (theme: string) => `theme.${theme}` as TextKey

const sees = (r?: Role) => r?.visibility ?? "self"
/** "The whole company" reads differently in a role that only sees some people. */
export const valueName = (v: Value | undefined, r?: Role): TextKey =>
  v === "company" && ["roles", "manual"].includes(sees(r))
    ? "value.seen"
    : `value.${v || "off"}`

const ORDER: Value[] = ["", "self", "stores", "company"]
const rank = (v: Value | undefined) =>
  v === "on" ? ORDER.length : ORDER.indexOf(v ?? "")

/** What a permission can be worth in a role: never beyond the people it sees. */
export const choicesIn = (p: Permission, r?: Role) =>
  p.scopes.filter(
    (v) =>
      v === "on" ||
      rank(v) <= (sees(r) === "self" ? 1 : sees(r) === "stores" ? 2 : 3)
  )

/** Changes one permission; the ones it depends on, or that depend on it, follow. */
export function setGrant(
  grants: Grants,
  catalog: Permission[],
  key: string,
  value: Value
): Grants {
  let next = { ...grants, [key]: value }
  const needs = catalog.find((p) => p.key === key)?.needs
  if (value && needs && rank(next[needs]) < rank(value))
    next = setGrant(next, catalog, needs, value)
  for (const p of catalog)
    if (p.needs === key && rank(next[p.key]) > rank(value))
      next = setGrant(
        next,
        catalog,
        p.key,
        p.scopes.includes(value) ? value : ""
      )
  return next
}

/** Only what is on. */
export const onlyOn = (grants: Grants): Grants =>
  Object.fromEntries(Object.entries(grants).filter(([, v]) => v))
export const sameGrants = (a: Grants, b: Grants) =>
  [...Object.keys(a), ...Object.keys(b)].every(
    (k) => (a[k] ?? "") === (b[k] ?? "")
  )

/** Why someone is not active yet, or no longer is. */
export const INACTIVE = ["notInvited", "invited", "deactivated"] as const
export type Status = "active" | (typeof INACTIVE)[number]

const REFUSALS: Record<string, TextKey> = {
  forbidden: "error.forbidden",
  fixed_role: "error.forbidden",
  own_access: "access.own",
  is_admin: "access.isAdmin",
  needs_email: "access.needsEmail",
  role_in_use: "roles.inUse",
  name_taken: "roles.nameTaken",
  invalid_name: "roles.nameInvalid",
  invalid_person_name: "add.needsName",
  needs_contact: "add.needsContact",
  invalid_email: "add.invalidEmail",
  invalid_phone: "add.invalidPhone",
  email_taken: "add.emailTaken",
  person_taken: "add.personTaken",
  needs_store: "add.needsStore",
  needs_field: "common.required",
  more_than_you: "error.forbidden",
  invalid_title: "fields.needsTitle",
  title_taken: "fields.titleTaken",
  invalid_contract_name: "contracts.needsName",
  contract_name_taken: "contracts.nameTaken",
  invalid_contract_type: "contracts.invalid",
  needs_options: "fields.needsOptions",
  invalid_start: "add.invalidStart",
  invalid_nif: "add.invalidNif",
  invalid_niss: "add.invalidNiss",
  invalid_iban: "add.invalidIban",
  invalid_weekly_hours: "add.invalidHours",
  invalid_gross_pay: "add.invalidPay",
  invalid_meal_allowance: "add.invalidMeal",
  invalid_field: "add.invalidField",
  invalid_item: "items.invalid",
  invalid_note: "notes.invalid",
  invalid_pin: "pin.invalid",
  invalid_view: "views.needsName",
  too_many_views: "views.tooMany",
}
export const refusal = (message: string): TextKey =>
  REFUSALS[message] ?? "error.save"
