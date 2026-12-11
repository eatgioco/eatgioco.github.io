import { RotateCcw } from "lucide-react"
import { useState } from "react"

import { useAccess, type Level } from "@/app/access"
import { LevelBoxes } from "@/components/level-boxes"
import { LoadFailed, Loading } from "@/components/status"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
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
  FieldError,
  FieldGroup,
  Field,
  FieldLabel,
} from "@/components/ui/field"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { t, type TextKey } from "@/i18n"
import {
  areaName,
  levelOf,
  refusal,
  useOverview,
  withLevel,
  within,
  type Member,
  type Overview,
} from "@/lib/levels"
import { supabase } from "@/lib/supabase"

const save = (
  m: Member,
  changes: Partial<
    Pick<Member, "role_id" | "exceptions" | "all_stores" | "stores">
  >
) => {
  const next = { ...m, ...changes }
  return supabase.rpc("save_access", {
    p_member: m.id,
    p_role: next.role_id,
    p_exceptions: next.exceptions,
    p_all_stores: next.all_stores,
    p_stores: next.all_stores ? [] : next.stores,
  })
}

export function AccessPage() {
  const access = useAccess()
  const { data, failed, reload } = useOverview(access.company_id)
  const [editing, setEditing] = useState<string>()
  const [saving, setSaving] = useState<string>()
  const [error, setError] = useState<TextKey>()
  const member = data?.members.find((m) => m.id === editing)

  const setLevel = async (m: Member, area: string, l: Level | undefined) => {
    setSaving(m.id)
    setError(undefined)
    const { error } = await save(m, {
      exceptions: withLevel(m, data!.roles, area, l),
    })
    if (error) setError(refusal(error.message))
    reload()
    setSaving(undefined)
  }
  return (
    <>
      <div>
        <h1 className="text-lg font-medium">{t("access.title")}</h1>
        <p className="text-sm text-muted-foreground">{t("access.hint")}</p>
        <p className="text-sm text-muted-foreground">{t("access.pinNote")}</p>
      </div>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{t(error)}</AlertDescription>
        </Alert>
      )}
      {failed && <LoadFailed retry={reload} />}
      {!data && !failed && <Loading />}
      {data && (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="sticky left-0 z-10 bg-background">
                  {t("accounts.name")}
                </TableHead>
                <TableHead>{t("access.role")}</TableHead>
                <TableHead>{t("access.stores")}</TableHead>
                {data.areas.map((a) => (
                  <TableHead key={a}>{t(areaName(a))}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.members.map((m) => (
                <MemberRow
                  key={m.id}
                  member={m}
                  data={data}
                  busy={saving === m.id}
                  onLevel={(a, l) => setLevel(m, a, l)}
                  onEdit={() => setEditing(m.id)}
                />
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      <Dialog open={!!member} onOpenChange={(o) => !o && setEditing(undefined)}>
        {member && data && (
          <AccessDialog
            member={member}
            data={data}
            onDone={() => (setEditing(undefined), reload())}
          />
        )}
      </Dialog>
    </>
  )
}

function MemberRow({
  member: m,
  data,
  busy,
  onLevel,
  onEdit,
}: {
  member: Member
  data: Overview
  busy: boolean
  onLevel: (area: string, level: Level | undefined) => void
  onEdit: () => void
}) {
  const access = useAccess()
  const canEdit = access.areas.people === "write" && !m.is_me
  const role = data.roles.find((r) => r.id === m.role_id)
  const stores =
    m.is_admin || m.all_stores
      ? t("access.allStores")
      : data.stores
          .filter((s) => m.stores.includes(s.id))
          .map((s) => s.name)
          .join(", ") || t("access.noStores")
  return (
    <TableRow>
      <TableCell className="sticky left-0 z-10 bg-background font-medium">
        <div className="flex flex-col items-start gap-1">
          <span>
            {m.name}{" "}
            {m.is_me && <Badge variant="outline">{t("accounts.you")}</Badge>}
          </span>
          {m.only_pin && <Badge variant="outline">{t("access.onlyPin")}</Badge>}
          {!m.active && (
            <Badge variant="secondary">{t("accounts.status.inactive")}</Badge>
          )}
          {canEdit && (!m.is_admin || data.can_grant_admin) && (
            <Button
              variant="outline"
              size="sm"
              aria-label={t("access.editFor", { name: m.name })}
              onClick={onEdit}
            >
              {t("common.edit")}
            </Button>
          )}
        </div>
      </TableCell>
      <TableCell>
        {m.is_admin ? t("role.admin") : (role?.name ?? t("access.noRole"))}
      </TableCell>
      <TableCell>{stores}</TableCell>
      {data.areas.map((a) => {
        const level = levelOf(m, data.roles, a)
        const most = within(
          access.areas[a],
          m.only_pin ? data.pin_limits[a] : "write"
        )
          ? access.areas[a]
          : data.pin_limits[a]
        const exception = !m.is_admin && a in m.exceptions
        // with only a PIN, what is above the limit does not work: it is not shown as given
        const shown =
          m.only_pin && !within(level, data.pin_limits[a])
            ? data.pin_limits[a]
            : level
        return (
          <TableCell key={a}>
            <LevelBoxes
              area={a}
              who={m.name}
              level={shown}
              most={most}
              disabled={busy || !canEdit || m.is_admin || !role}
              onChange={(l) => onLevel(a, l)}
            />
            {exception && (
              <div className="mt-2 flex items-center gap-1">
                <Badge variant="secondary">{t("access.exception")}</Badge>
                {canEdit && (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    disabled={busy}
                    aria-label={t("access.resetFor", {
                      name: m.name,
                      area: t(areaName(a)),
                    })}
                    onClick={() => onLevel(a, undefined)}
                  >
                    <RotateCcw />
                  </Button>
                )}
              </div>
            )}
          </TableCell>
        )
      })}
    </TableRow>
  )
}

/** Role, stores and the administrator status of one person. */
function AccessDialog({
  member: m,
  data,
  onDone,
}: {
  member: Member
  data: Overview
  onDone: () => void
}) {
  const access = useAccess()
  const [role, setRole] = useState(m.role_id ?? "")
  const [allStores, setAllStores] = useState(m.all_stores)
  const [stores, setStores] = useState(m.stores)
  const [admin, setAdmin] = useState(m.is_admin)
  const [canGrant, setCanGrant] = useState(m.can_grant_admin)
  const [error, setError] = useState<TextKey>()
  const [busy, setBusy] = useState(false)
  // an exception equal to the new role stops being one, in the database
  const roles = data.roles.filter(
    (r) =>
      r.id === m.role_id ||
      Object.entries(r.levels).every(([a, l]) => within(l, access.areas[a]))
  )

  const submit = async (e: React.SubmitEvent) => {
    e.preventDefault()
    if (!admin && !role) return setError("access.chooseRole")
    setBusy(true)
    setError(undefined)
    const adminChanged = admin !== m.is_admin || canGrant !== m.can_grant_admin
    let failed: string | undefined
    if (adminChanged)
      failed = (
        await supabase.rpc("set_admin", {
          p_member: m.id,
          p_admin: admin,
          p_can_grant: canGrant,
        })
      ).error?.message
    if (!failed && !admin)
      failed = (await save(m, { role_id: role, all_stores: allStores, stores }))
        .error?.message
    setBusy(false)
    if (failed) setError(refusal(failed))
    else onDone()
  }
  const check = (
    id: string,
    label: string,
    on: boolean,
    set: (on: boolean) => void
  ) => (
    <Field orientation="horizontal" key={id}>
      <Checkbox id={id} checked={on} onCheckedChange={(v) => set(v === true)} />
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
    </Field>
  )
  return (
    <DialogContent
      className="max-h-[90svh] overflow-y-auto"
      aria-describedby={undefined}
    >
      <form onSubmit={submit} className="contents">
        <DialogHeader>
          <DialogTitle>{t("access.editFor", { name: m.name })}</DialogTitle>
        </DialogHeader>
        <FieldGroup>
          {data.can_grant_admin &&
            !m.only_pin &&
            check("admin", t("access.admin"), admin, setAdmin)}
          {admin && check("grant", t("access.canGrant"), canGrant, setCanGrant)}
          {!admin && (
            <>
              <Field>
                <FieldLabel htmlFor="role">{t("access.role")}</FieldLabel>
                <Select value={role} onValueChange={setRole}>
                  <SelectTrigger id="role">
                    <SelectValue placeholder={t("access.chooseRole")} />
                  </SelectTrigger>
                  <SelectContent>
                    {roles.map((r) => (
                      <SelectItem key={r.id} value={r.id}>
                        {r.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              {check("all", t("access.allStores"), allStores, setAllStores)}
              {!allStores &&
                data.stores.map((s) =>
                  check("s-" + s.id, s.name, stores.includes(s.id), (on) =>
                    setStores(
                      on ? [...stores, s.id] : stores.filter((x) => x !== s.id)
                    )
                  )
                )}
            </>
          )}
          {error && <FieldError>{t(error)}</FieldError>}
        </FieldGroup>
        <DialogFooter>
          <Button type="submit" disabled={busy}>
            {t(busy ? "common.saving" : "common.save")}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  )
}
