import { MoreHorizontal } from "lucide-react"
import { useState } from "react"
import { Navigate, useNavigate, useSearchParams } from "react-router"

import { useAccess } from "@/app/access"
import { useAccessChange } from "@/components/access-change"
import { BackLink } from "@/components/back-link"
import { PersonStatus } from "@/components/person-status"
import { LoadFailed, Loading } from "@/components/status"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import routes from "@/config/routes.json"
import { t, type TextKey } from "@/i18n"
import {
  ADMINISTRATOR,
  choicesIn,
  permissionName,
  setGrant,
  statusOf,
  useOverview,
  valueName,
  type Grants,
  type Member,
  type Overview,
  type Permission,
  type Value,
} from "@/lib/permissions"

/** One person: /person?id=… */
export function PersonPage() {
  const [params] = useSearchParams()
  const { data, failed, reload } = useOverview(useAccess().company_id)
  const m = data?.members.find((x) => x.id === params.get("id"))
  if (data && !m) return <Navigate to={"/" + routes.people} replace />
  return (
    <>
      <BackLink to={"/" + routes.people} label={t("people.title")} />
      {failed && <LoadFailed retry={reload} />}
      {!data && !failed && <Loading />}
      {data && m && (
        <>
          <div className="flex max-w-2xl flex-wrap items-center gap-2">
            <h1 className="text-lg font-medium">{m.name}</h1>
            <PersonStatus status={statusOf(m)} />
            {data.can_edit && !m.is_me && !m.only_pin && (
              <AdminMenu member={m} onDone={reload} />
            )}
          </div>
          {m.is_admin ? (
            <p>{t("person.fullAccess")}</p>
          ) : (
            <AccessForm key={m.id} member={m} data={data} />
          )}
        </>
      )}
    </>
  )
}

/** Giving or taking the administrator status. */
function AdminMenu({
  member: m,
  onDone,
}: {
  member: Member
  onDone: () => void
}) {
  const { send, dialog } = useAccessChange(onDone)
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t("people.actions")}
          >
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuItem
            onSelect={() =>
              send({ type: "admin", member: m.id, admin: !m.is_admin })
            }
          >
            {t(m.is_admin ? "person.removeAdmin" : "person.makeAdmin")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {dialog}
    </>
  )
}

/** Role, stores and exceptions. What cannot be given is not offered. */
function AccessForm({ member: m, data }: { member: Member; data: Overview }) {
  const go = useNavigate()
  const [roleId, setRoleId] = useState(m.role_id ?? "")
  const [allStores, setAllStores] = useState(m.all_stores)
  const [stores, setStores] = useState(m.stores)
  const [exceptions, setExceptions] = useState<Grants>(m.exceptions ?? {})
  const [pending, setPending] = useState<string[]>([])
  const [error, setError] = useState<TextKey>()
  const { send, busy, dialog } = useAccessChange(() => go("/" + routes.people))
  const canEdit = data.can_edit && !m.is_me

  const role = data.roles.find((r) => r.id === roleId)
  const ofRole = (key: string): Value => role?.grants?.[key] ?? ""
  // What this person can be given; with only a PIN, nothing beyond their own data.
  const choices = (p: Permission): Value[] =>
    p.admin_only || (m.only_pin && p.key !== "see_personal_info")
      ? []
      : ["", ...choicesIn(p, role).filter((v) => !m.only_pin || v === "self")]
  // Only what differs from the role, and is possible in it.
  const real = Object.fromEntries(
    data.catalog
      .filter(
        (p) =>
          p.key in exceptions &&
          exceptions[p.key] !== ofRole(p.key) &&
          choices(p).includes(exceptions[p.key])
      )
      .map((p) => [p.key, exceptions[p.key]])
  )
  const set = (key: string, v: Value) => {
    const all: Grants = {}
    for (const p of data.catalog) all[p.key] = real[p.key] ?? ofRole(p.key)
    setExceptions(setGrant(all, data.catalog, key, v))
    setPending(pending.filter((k) => k !== key))
    setError(undefined)
  }
  const shown = data.catalog.filter(
    (p) => p.key in real || pending.includes(p.key)
  )
  const addable = data.catalog.filter(
    (p) => !shown.includes(p) && choices(p).some((v) => v !== ofRole(p.key))
  )

  const submit = (e: React.SubmitEvent) => {
    e.preventDefault()
    if (!roleId) return setError("person.chooseRole")
    if (pending.length > 0) return setError("person.chooseLevel")
    setError(undefined)
    void send({
      type: "person",
      member: m.id,
      role: roleId,
      exceptions: real,
      all_stores: allStores,
      stores: allStores ? [] : stores,
    })
  }
  const check = (
    id: string,
    label: string,
    on: boolean,
    set: (on: boolean) => void
  ) => (
    <Field orientation="horizontal" key={id}>
      <Checkbox
        id={id}
        checked={on}
        disabled={!canEdit}
        onCheckedChange={(v) => set(v === true)}
      />
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
    </Field>
  )
  return (
    <form onSubmit={submit} className="flex max-w-2xl flex-col gap-6">
      <Field>
        <FieldLabel htmlFor="role">{t("person.role")}</FieldLabel>
        <Select value={roleId} onValueChange={setRoleId} disabled={!canEdit}>
          <SelectTrigger id="role">
            <SelectValue placeholder={t("person.chooseRole")} />
          </SelectTrigger>
          <SelectContent>
            {data.roles
              .filter((r) => r.key !== ADMINISTRATOR)
              .map((r) => (
                <SelectItem key={r.id} value={r.id}>
                  {r.name}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
      </Field>
      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium">{t("person.stores")}</h2>
        {(canEdit || allStores) &&
          check("all-stores", t("person.allStores"), allStores, setAllStores)}
        {!allStores &&
          data.stores.map((s) =>
            check("store-" + s.id, s.name, stores.includes(s.id), (on) =>
              setStores(
                on ? [...stores, s.id] : stores.filter((x) => x !== s.id)
              )
            )
          )}
      </section>
      {(canEdit ? shown.length + addable.length : shown.length) > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-medium">{t("person.exceptions")}</h2>
          {shown.map((p) => {
            const name = t(permissionName(p.key))
            return (
              <div
                key={p.key}
                className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border p-3"
              >
                <span className="flex-1 font-medium">{name}</span>
                <span className="text-sm text-muted-foreground">
                  {t("person.role")}: {t(valueName(ofRole(p.key), role))}
                </span>
                <span className="flex items-center gap-2 text-sm">
                  {t("person.this")}:
                  {canEdit ? (
                    <Select
                      value={p.key in real ? real[p.key] || "off" : ""}
                      onValueChange={(v) =>
                        set(p.key, v === "off" ? "" : (v as Value))
                      }
                    >
                      <SelectTrigger aria-label={name}>
                        <SelectValue placeholder={t("person.choose")} />
                      </SelectTrigger>
                      <SelectContent>
                        {choices(p)
                          .filter((v) => v !== ofRole(p.key))
                          .map((v) => (
                            <SelectItem key={v} value={v || "off"}>
                              {t(valueName(v, role))}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    t(valueName(real[p.key], role))
                  )}
                </span>
                {canEdit && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    aria-label={`${t("person.reset")}: ${name}`}
                    onClick={() => set(p.key, ofRole(p.key))}
                  >
                    {t("person.reset")}
                  </Button>
                )}
              </div>
            )
          })}
          {canEdit && addable.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button type="button" variant="outline" className="self-start">
                  {t("person.addException")}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                {addable.map((p) => (
                  <DropdownMenuItem
                    key={p.key}
                    onSelect={() => setPending([...pending, p.key])}
                  >
                    {t(permissionName(p.key))}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </section>
      )}
      {error && <FieldError>{t(error)}</FieldError>}
      {dialog}
      {canEdit && (
        <Button type="submit" disabled={busy} className="self-start">
          {t(busy ? "common.saving" : "common.save")}
        </Button>
      )}
    </form>
  )
}
