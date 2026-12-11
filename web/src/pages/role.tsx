import { useState } from "react"
import { Link, Navigate, useNavigate, useSearchParams } from "react-router"

import { useAccess } from "@/app/access"
import { BackLink } from "@/components/back-link"
import { LoadFailed, Loading } from "@/components/status"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table"
import routes from "@/config/routes.json"
import { t, type TextKey } from "@/i18n"
import {
  areaName,
  LEVELS,
  levelName,
  refusal,
  useOverview,
  within,
  withinAll,
  type Role,
} from "@/lib/levels"
import { supabase } from "@/lib/supabase"

/** One role: /role?id=… to edit, /role?copy=… to duplicate, /role for a new one. */
export function RolePage() {
  const access = useAccess()
  const [params] = useSearchParams()
  const { data, failed, reload } = useOverview(access.company_id)
  const id = params.get("id")
  const copy = params.get("copy")
  const found = data?.roles.find((r) => r.id === (id ?? copy))
  const canEdit = access.areas.people === "write"
  if (data && (id || copy ? !found : !canEdit))
    return <Navigate to={"/" + routes.roles} replace />
  return (
    <>
      <BackLink to={"/" + routes.roles} label={t("roles.title")} />
      {failed && <LoadFailed retry={reload} />}
      {!data && !failed && <Loading />}
      {data && (
        <RoleForm
          key={id ?? "copy" + copy}
          role={id ? found : undefined}
          source={found}
          areas={data.areas}
          canEdit={canEdit && (!found || withinAll(found.levels, access.areas))}
        />
      )}
    </>
  )
}

function RoleForm({
  role,
  source,
  areas,
  canEdit,
}: {
  role?: Role
  source?: Role
  areas: string[]
  canEdit: boolean
}) {
  const access = useAccess()
  const go = useNavigate()
  const [name, setName] = useState(
    role?.name ?? (source ? t("roles.copyOf", { name: source.name }) : "")
  )
  const [levels, setLevels] = useState(source?.levels ?? {})
  const [error, setError] = useState<TextKey>()
  const [busy, setBusy] = useState(false)
  const [archiving, setArchiving] = useState(false)

  const finish = (message: string | undefined) => {
    setBusy(false)
    if (message) setError(refusal(message))
    else go("/" + routes.roles)
  }
  const submit = async (e: React.SubmitEvent) => {
    e.preventDefault()
    if (!name.trim()) return setError("roles.nameInvalid")
    setBusy(true)
    setError(undefined)
    const { error } = await supabase.rpc("save_role", {
      p_company: access.company_id,
      p_role: role?.id ?? null,
      p_name: name.trim(),
      p_levels: levels,
    })
    finish(error?.message)
  }
  const archive = async () => {
    setBusy(true)
    setArchiving(false)
    const { error } = await supabase.rpc("archive_role", { p_role: role!.id })
    finish(error?.message)
  }
  return (
    <form onSubmit={submit} className="flex max-w-2xl flex-col gap-4">
      <h1 className="text-lg font-medium">{role?.name ?? t("roles.new")}</h1>
      <Field>
        <FieldLabel htmlFor="role-name">{t("roles.name")}</FieldLabel>
        <Input
          id="role-name"
          maxLength={60}
          autoComplete="off"
          disabled={!canEdit}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </Field>
      <div className="rounded-md border">
        <Table>
          <TableBody>
            {areas.map((a) => {
              const level = levels[a] ?? ""
              return (
                <TableRow key={a}>
                  <TableCell className="whitespace-normal">
                    {t(areaName(a))}
                  </TableCell>
                  <TableCell>
                    {canEdit && access.areas[a] ? (
                      <RadioGroup
                        aria-label={t(areaName(a))}
                        className="flex justify-end gap-4"
                        value={level || "none"}
                        onValueChange={(v) =>
                          setLevels({
                            ...levels,
                            [a]: LEVELS.find((l) => l === v) ?? "",
                          })
                        }
                      >
                        {LEVELS.filter((l) => within(l, access.areas[a])).map(
                          (l) => (
                            <label key={l} className="flex items-center gap-2">
                              <RadioGroupItem value={l || "none"} />
                              {t(levelName(l))}
                            </label>
                          )
                        )}
                      </RadioGroup>
                    ) : (
                      <p className="text-right">{t(levelName(level))}</p>
                    )}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>
      {error && <FieldError>{t(error)}</FieldError>}
      {canEdit && (
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={busy}>
            {t(busy ? "common.saving" : "common.save")}
          </Button>
          {role && (
            <>
              <Button variant="outline" asChild>
                <Link to={`/${routes.role}?copy=${role.id}`}>
                  {t("roles.duplicate")}
                </Link>
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={busy || role.people > 0}
                onClick={() => setArchiving(true)}
              >
                {t("roles.archive")}
              </Button>
            </>
          )}
        </div>
      )}
      <Dialog open={archiving} onOpenChange={setArchiving}>
        <DialogContent aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>{t("roles.archiveTitle", { name })}</DialogTitle>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setArchiving(false)}
            >
              {t("common.cancel")}
            </Button>
            <Button type="button" onClick={archive}>
              {t("roles.archive")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </form>
  )
}
