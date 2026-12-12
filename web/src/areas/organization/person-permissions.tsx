import { useState } from "react"

import { useAccessChange } from "@/areas/organization/access-change"
import { Button } from "@/components/button"
import { PermissionList } from "@/areas/organization/permission-list"
import { t } from "@/i18n"
import {
  choicesIn,
  setGrant,
  type Grants,
  type Member,
  type Overview,
  type Permission,
  type Value,
} from "@/lib/permissions"

/** The permissions of one person: the role's, changed only for them. */
export function PersonPermissions({
  member: m,
  data,
  reload,
}: {
  member: Member
  data: Overview
  reload: () => void
}) {
  const role = data.roles.find((r) => r.id === m.role_id)
  const ofRole = (key: string): Value => role?.grants?.[key] ?? ""
  const start: Grants = {}
  for (const p of data.catalog)
    start[p.key] = m.exceptions?.[p.key] ?? ofRole(p.key)
  const [grants, setGrants] = useState<Grants>(start)
  const { send, busy, dialog } = useAccessChange(reload)
  // With only a PIN, nothing beyond their own data.
  const choices = (p: Permission): Value[] =>
    p.admin_only || (m.only_pin && p.key !== "see_personal_info")
      ? []
      : choicesIn(p, role).filter((v) => !m.only_pin || v === "self")
  const differs = (key: string) => (grants[key] ?? "") !== ofRole(key)
  const exceptions = Object.fromEntries(
    data.catalog
      .filter((p) => choices(p).length > 0 && differs(p.key))
      .map((p) => [p.key, grants[p.key] ?? ""])
  )
  const same = (a: Grants, b: Grants) =>
    data.catalog.every((p) => (a[p.key] ?? "") === (b[p.key] ?? ""))
  return (
    <div className="flex flex-col gap-6">
      <PermissionList
        catalog={data.catalog}
        role={role}
        grants={grants}
        choices={choices}
        change={(key, v) => setGrants(setGrant(grants, data.catalog, key, v))}
        differs={differs}
      />
      {dialog}
      <Button
        className="self-start"
        disabled={busy || same(grants, start)}
        onClick={() =>
          send({
            type: "person",
            member: m.id,
            role: m.role_id,
            exceptions,
            all_stores: m.all_stores,
            stores: m.all_stores ? [] : m.stores,
          })
        }
      >
        {t(busy ? "common.saving" : "common.save")}
      </Button>
    </div>
  )
}
