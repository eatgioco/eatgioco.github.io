import { useCallback } from "react"

import type { Level } from "@/app/access"
import type { TextKey } from "@/i18n"
import { supabase } from "@/lib/supabase"
import { useLoad } from "@/lib/use-load"

export type Levels = Record<string, Level>
export type Role = { id: string; name: string; people: number; levels: Levels }
export type Member = {
  id: string
  name: string
  role_id: string | null
  is_admin: boolean
  can_grant_admin: boolean
  active: boolean
  is_me: boolean
  only_pin: boolean
  all_stores: boolean
  stores: string[]
  exceptions: Levels
}
export type Overview = {
  areas: string[]
  pin_limits: Levels
  can_grant_admin: boolean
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

export const areaName = (area: string) => `area.${area}` as TextKey

const rank = (l: Level | undefined) =>
  l === "write" ? 2 : l === "read" ? 1 : 0
/** Does someone with level `mine` have everything `l` gives? */
export const within = (l: Level | undefined, mine: Level | undefined) =>
  rank(l) <= rank(mine)

/** The level after ticking or clearing a box. Edit always includes view. */
export const tick = (box: "read" | "write", on: boolean): Level =>
  on ? box : box === "write" ? "read" : ""

/** What a person can do in an area: their exception, or else their role. */
export function levelOf(m: Member, roles: Role[], area: string): Level {
  if (m.is_admin) return "write"
  const role = roles.find((r) => r.id === m.role_id)
  return m.exceptions[area] ?? role?.levels[area] ?? ""
}

/** The exceptions of a person with one area changed; the same as the role is not one. */
export function withLevel(
  m: Member,
  roles: Role[],
  area: string,
  level: Level | undefined
): Levels {
  const next = { ...m.exceptions }
  const role = roles.find((r) => r.id === m.role_id)?.levels[area] ?? ""
  if (level === undefined || level === role) delete next[area]
  else next[area] = level
  return next
}

const REFUSALS: Record<string, TextKey> = {
  forbidden: "error.forbidden",
  more_than_you: "access.moreThanYou",
  own_access: "access.own",
  is_admin: "access.isAdmin",
  needs_email: "access.needsEmail",
  role_in_use: "roles.inUse",
  name_taken: "roles.nameTaken",
  invalid_name: "roles.nameInvalid",
}
export const refusal = (message: string): TextKey =>
  REFUSALS[message] ?? "error.save"
