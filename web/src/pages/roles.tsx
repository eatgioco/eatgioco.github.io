import { MoreHorizontal, Plus } from "lucide-react"
import { useState } from "react"

import { useAccess } from "@/app/access"
import { LevelBoxes } from "@/components/level-boxes"
import { LoadFailed, Loading } from "@/components/status"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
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
  refusal,
  useOverview,
  within,
  type Levels,
  type Role,
} from "@/lib/levels"
import { supabase } from "@/lib/supabase"

type Draft = { id: string | null; name: string; levels: Levels }
type Opened = { what: "edit"; draft: Draft } | { what: "archive"; role: Role }

export function RolesPage() {
  const access = useAccess()
  const canEdit = access.areas.people === "write"
  const { data, failed, reload } = useOverview(access.company_id)
  const [opened, setOpened] = useState<Opened>()
  const [message, setMessage] = useState<string>()

  const finish = (text: string) => {
    setOpened(undefined)
    setMessage(text)
    reload()
  }
  // nobody changes a role that has more than they do
  const mine = (r: Role) =>
    Object.entries(r.levels).every(([a, l]) => within(l, access.areas[a]))
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-lg font-medium">{t("roles.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("roles.hint")}</p>
        </div>
        {canEdit && (
          <Button
            onClick={() =>
              setOpened({
                what: "edit",
                draft: { id: null, name: "", levels: {} },
              })
            }
          >
            <Plus />
            {t("roles.new")}
          </Button>
        )}
      </div>
      {message && (
        <Alert>
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      )}
      {failed && <LoadFailed retry={reload} />}
      {!data && !failed && <Loading />}
      {data && (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("roles.name")}</TableHead>
                <TableHead>{t("roles.people")}</TableHead>
                <TableHead>{t("level.edit")}</TableHead>
                <TableHead>{t("roles.onlyView")}</TableHead>
                <TableHead>
                  <span className="sr-only">{t("accounts.actions")}</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.roles.map((r) => {
                const names = (level: string) =>
                  data.areas
                    .filter((a) => r.levels[a] === level)
                    .map((a) => t(areaName(a)))
                    .join(", ") || t("accounts.nothing")
                return (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium">{r.name}</TableCell>
                    <TableCell>{r.people}</TableCell>
                    <TableCell className="whitespace-normal">
                      {names("write")}
                    </TableCell>
                    <TableCell className="whitespace-normal">
                      {names("read")}
                    </TableCell>
                    <TableCell className="text-right">
                      {canEdit && mine(r) && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label={t("accounts.actionsFor", {
                                name: r.name,
                              })}
                            >
                              <MoreHorizontal />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onSelect={() =>
                                setOpened({ what: "edit", draft: r })
                              }
                            >
                              {t("common.edit")}
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onSelect={() =>
                                setOpened({
                                  what: "edit",
                                  draft: {
                                    id: null,
                                    name: t("roles.copyOf", { name: r.name }),
                                    levels: r.levels,
                                  },
                                })
                              }
                            >
                              {t("roles.duplicate")}
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              disabled={r.people > 0}
                              onSelect={() =>
                                setOpened({ what: "archive", role: r })
                              }
                            >
                              {t("roles.archive")}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}
      <Dialog open={!!opened} onOpenChange={(o) => !o && setOpened(undefined)}>
        {opened?.what === "edit" && data && (
          <RoleDialog
            draft={opened.draft}
            areas={data.areas}
            onDone={(name) => finish(t("roles.saved", { name }))}
          />
        )}
        {opened?.what === "archive" && (
          <ArchiveDialog
            role={opened.role}
            onCancel={() => setOpened(undefined)}
            onDone={() =>
              finish(t("roles.archived", { name: opened.role.name }))
            }
          />
        )}
      </Dialog>
    </>
  )
}

function RoleDialog({
  draft,
  areas,
  onDone,
}: {
  draft: Draft
  areas: string[]
  onDone: (name: string) => void
}) {
  const access = useAccess()
  const [name, setName] = useState(draft.name)
  const [levels, setLevels] = useState(draft.levels)
  const [error, setError] = useState<TextKey>()
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.SubmitEvent) => {
    e.preventDefault()
    if (!name.trim()) return setError("roles.nameInvalid")
    setBusy(true)
    setError(undefined)
    const { error } = await supabase.rpc("save_role", {
      p_company: access.company_id,
      p_role: draft.id,
      p_name: name.trim(),
      p_levels: levels,
    })
    setBusy(false)
    if (error) setError(refusal(error.message))
    else onDone(name.trim())
  }
  return (
    <DialogContent
      className="max-h-[90svh] overflow-y-auto"
      aria-describedby={undefined}
    >
      <form onSubmit={submit} className="contents">
        <DialogHeader>
          <DialogTitle>
            {draft.id ? t("roles.edit", { name: draft.name }) : t("roles.new")}
          </DialogTitle>
        </DialogHeader>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="role-name">{t("roles.name")}</FieldLabel>
            <Input
              id="role-name"
              maxLength={60}
              autoComplete="off"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
          <Table>
            <TableBody>
              {areas.map((a) => (
                <TableRow key={a}>
                  <TableCell>{t(areaName(a))}</TableCell>
                  <TableCell>
                    <LevelBoxes
                      area={a}
                      level={levels[a] ?? ""}
                      most={access.areas[a]}
                      onChange={(l) => setLevels({ ...levels, [a]: l })}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <p className="text-sm text-muted-foreground">{t("access.pinNote")}</p>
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

function ArchiveDialog({
  role,
  onDone,
  onCancel,
}: {
  role: Role
  onDone: () => void
  onCancel: () => void
}) {
  const [error, setError] = useState<TextKey>()
  const [busy, setBusy] = useState(false)
  const confirm = async () => {
    setBusy(true)
    const { error } = await supabase.rpc("archive_role", { p_role: role.id })
    setBusy(false)
    if (error) setError(refusal(error.message))
    else onDone()
  }
  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>
          {t("roles.archiveTitle", { name: role.name })}
        </DialogTitle>
        <DialogDescription>{t("roles.archiveHint")}</DialogDescription>
      </DialogHeader>
      {error && <FieldError>{t(error)}</FieldError>}
      <DialogFooter>
        <Button variant="outline" onClick={onCancel}>
          {t("common.cancel")}
        </Button>
        <Button disabled={busy} onClick={confirm}>
          {t("roles.archive")}
        </Button>
      </DialogFooter>
    </DialogContent>
  )
}
