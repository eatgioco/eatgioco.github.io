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
  only_pin?: boolean
  exceptions?: Grants
}
export type Overview = {
  can_edit: boolean
  catalog: Permission[]
  stores: { id: string; name: string }[]
  roles: Role[]
  members: Member[]
}

export function useOverview(company: string) {
  return useLoad(
    useCallback(async () => {
      const { data, error } = await supabase.rpc("access_overview", {
        p_company: company,
      })
      if (error) throw error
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
export const statusOf = (m: Member): Status =>
  m.active ? "active" : "deactivated"

const REFUSALS: Record<string, TextKey> = {
  forbidden: "error.forbidden",
  fixed_role: "error.forbidden",
  own_access: "access.own",
  is_admin: "access.isAdmin",
  needs_email: "access.needsEmail",
  role_in_use: "roles.inUse",
  name_taken: "roles.nameTaken",
  invalid_name: "roles.nameInvalid",
}
export const refusal = (message: string): TextKey =>
  REFUSALS[message] ?? "error.save"
