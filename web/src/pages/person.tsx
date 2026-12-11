import { MoreHorizontal } from "lucide-react"
import { useState } from "react"
import { Navigate, useNavigate, useSearchParams } from "react-router"

import { useAccess, type Level } from "@/app/access"
import { BackLink } from "@/components/back-link"
import { PersonStatus } from "@/components/person-status"
import { LoadFailed, Loading } from "@/components/status"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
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
  areaName,
  LEVELS,
  levelName,
  refusal,
  statusOf,
  useOverview,
  within,
  withinAll,
  type Levels,
  type Member,
  type Overview,
} from "@/lib/levels"
import { supabase } from "@/lib/supabase"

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
            {data.can_grant_admin && !m.is_me && !m.only_pin && (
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
  type Change = { title: TextKey; admin: boolean; canGrant: boolean }
  const [change, setChange] = useState<Change>()
  const [error, setError] = useState<TextKey>()
  const [busy, setBusy] = useState(false)
  const changes: Change[] = m.is_admin
    ? [
        {
          title: m.can_grant_admin ? "person.stopGrant" : "person.letGrant",
          admin: true,
          canGrant: !m.can_grant_admin,
        },
        { title: "person.removeAdmin", admin: false, canGrant: false },
      ]
    : [{ title: "person.makeAdmin", admin: true, canGrant: false }]
  const confirm = async (c: Change) => {
    setBusy(true)
    const { error } = await supabase.rpc("set_admin", {
      p_member: m.id,
      p_admin: c.admin,
      p_can_grant: c.canGrant,
    })
    setBusy(false)
    if (error) return setError(refusal(error.message))
    setChange(undefined)
    onDone()
  }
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
          {changes.map((c) => (
            <DropdownMenuItem
              key={c.title}
              onSelect={() => (setError(undefined), setChange(c))}
            >
              {t(c.title)}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <Dialog
        open={!!change}
        onOpenChange={(open) => !open && setChange(undefined)}
      >
        {change && (
          <DialogContent aria-describedby={undefined}>
            <DialogHeader>
              <DialogTitle>
                {m.name}: {t(change.title)}?
              </DialogTitle>
            </DialogHeader>
            {error && <FieldError>{t(error)}</FieldError>}
            <DialogFooter>
              <Button variant="outline" onClick={() => setChange(undefined)}>
                {t("common.cancel")}
              </Button>
              <Button disabled={busy} onClick={() => confirm(change)}>
                {t("common.confirm")}
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </>
  )
}

/** Role, stores and exceptions. What cannot be given is not offered. */
function AccessForm({ member: m, data }: { member: Member; data: Overview }) {
  const access = useAccess()
  const go = useNavigate()
  const [roleId, setRoleId] = useState(m.role_id ?? "")
  const [allStores, setAllStores] = useState(m.all_stores)
  const [stores, setStores] = useState(m.stores)
  const [exceptions, setExceptions] = useState<Levels>(m.exceptions)
  const [pending, setPending] = useState<string[]>([])
  const [error, setError] = useState<TextKey>()
  const [busy, setBusy] = useState(false)

  const me = data.members.find((x) => x.is_me)
  const mySight = me && (me.is_admin || me.all_stores)
  const myStores = (id: string) => !!mySight || !!me?.stores.includes(id)
  const roleLevels = (id: string | null) =>
    data.roles.find((r) => r.id === id)?.levels ?? {}
  const canEdit =
    access.areas.people === "write" &&
    !m.is_me &&
    withinAll({ ...roleLevels(m.role_id), ...m.exceptions }, access.areas) &&
    (!!mySight || (!m.all_stores && m.stores.every(myStores)))

  const role = roleLevels(roleId)
  // the most this person can be given in an area
  const allowed = (area: string, l: Level) =>
    within(l, access.areas[area]) &&
    (!m.only_pin || within(l, data.pin_limits[area]))
  const choices = (area: string) =>
    LEVELS.filter((l) => l !== (role[area] ?? "") && allowed(area, l))
  const reachable = (area: string) => !m.only_pin || !!data.pin_limits[area]
  const isException = (area: string) =>
    area in exceptions && exceptions[area] !== (role[area] ?? "")
  const shown = data.areas.filter(
    (a) => reachable(a) && (isException(a) || pending.includes(a))
  )
  const addable = data.areas.filter(
    (a) => reachable(a) && !shown.includes(a) && choices(a).length > 0
  )
  const reset = (area: string) => {
    const next = { ...exceptions }
    delete next[area]
    setExceptions(next)
    setPending(pending.filter((a) => a !== area))
  }

  const submit = async (e: React.SubmitEvent) => {
    e.preventDefault()
    if (!roleId) return setError("person.chooseRole")
    if (pending.some((a) => !(a in exceptions)))
      return setError("person.chooseLevel")
    setBusy(true)
    setError(undefined)
    const { error } = await supabase.rpc("save_access", {
      p_member: m.id,
      p_role: roleId,
      p_exceptions: Object.fromEntries(
        Object.entries(exceptions).filter(([a]) => isException(a))
      ),
      p_all_stores: allStores,
      p_stores: allStores ? [] : stores,
    })
    setBusy(false)
    if (error) setError(refusal(error.message))
    else go("/" + routes.people)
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
              .filter(
                (r) => r.id === m.role_id || withinAll(r.levels, access.areas)
              )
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
        {(mySight || allStores) &&
          check("all-stores", t("person.allStores"), allStores, setAllStores)}
        {!allStores &&
          data.stores
            .filter((s) => myStores(s.id) || stores.includes(s.id))
            .map((s) =>
              check("store-" + s.id, s.name, stores.includes(s.id), (on) =>
                setStores(
                  on ? [...stores, s.id] : stores.filter((x) => x !== s.id)
                )
              )
            )}
      </section>
      {(canEdit || shown.length > 0) && (
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-medium">{t("person.exceptions")}</h2>
          {shown.map((a) => {
            const area = t(areaName(a))
            const mine = exceptions[a]
            const options = choices(a)
            return (
              <div
                key={a}
                className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border p-3"
              >
                <span className="flex-1 font-medium">{area}</span>
                <span className="text-sm text-muted-foreground">
                  {t("person.role")}: {t(levelName(role[a] ?? ""))}
                </span>
                <span className="flex items-center gap-2 text-sm">
                  {t("person.this")}:
                  {canEdit ? (
                    <Select
                      value={mine === undefined ? "" : mine || "none"}
                      onValueChange={(v) =>
                        setExceptions({
                          ...exceptions,
                          [a]: LEVELS.find((l) => l === v) ?? "",
                        })
                      }
                    >
                      <SelectTrigger aria-label={area}>
                        <SelectValue placeholder={t("person.choose")} />
                      </SelectTrigger>
                      <SelectContent>
                        {options.map((l) => (
                          <SelectItem key={l} value={l || "none"}>
                            {t(levelName(l))}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    t(levelName(mine ?? ""))
                  )}
                </span>
                {canEdit && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    aria-label={`${t("person.reset")}: ${area}`}
                    onClick={() => reset(a)}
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
                {addable.map((a) => (
                  <DropdownMenuItem
                    key={a}
                    onSelect={() => {
                      const next = { ...exceptions }
                      delete next[a]
                      setExceptions(next)
                      setPending([...pending, a])
                    }}
                  >
                    {t(areaName(a))}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </section>
      )}
      {error && <FieldError>{t(error)}</FieldError>}
      {canEdit && (
        <Button type="submit" disabled={busy} className="self-start">
          {t(busy ? "common.saving" : "common.save")}
        </Button>
      )}
    </form>
  )
}
