import { EllipsisVertical } from "lucide-react"
import { useState } from "react"
import { useNavigate } from "react-router"

import { useAccess } from "@/app/access"
import { Button } from "@/components/ui/button"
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
import { Input } from "@/components/ui/input"
import routes from "@/config/routes.json"
import { t, type TextKey } from "@/i18n"
import { ADMINISTRATOR, EMPLOYEE, refusal, type Role } from "@/lib/permissions"
import { supabase } from "@/lib/supabase"

/** Asks for the name of a role: a new one, a copy, or another name for this one. */
export function RoleNameDialog({
  heading,
  initial = "",
  copy,
  rename,
  onClose,
  onRenamed,
}: {
  heading: TextKey
  initial?: string
  copy?: string
  rename?: string
  onClose: () => void
  onRenamed?: () => void
}) {
  const access = useAccess()
  const go = useNavigate()
  const [name, setName] = useState(initial)
  const [error, setError] = useState<TextKey>()
  const [busy, setBusy] = useState(false)
  const submit = async (e: React.SubmitEvent) => {
    e.preventDefault()
    if (!name.trim()) return setError("roles.nameInvalid")
    setBusy(true)
    const { data, error } = rename
      ? await supabase.rpc("rename_role", {
          p_role: rename,
          p_name: name.trim(),
        })
      : await supabase.rpc("create_role", {
          p_company: access.company_id,
          p_name: name.trim(),
          p_copy: copy ?? null,
        })
    setBusy(false)
    if (error) return setError(refusal(error.message))
    onClose()
    if (rename) onRenamed?.()
    else go(`/${routes.role}?id=${data}&tab=permissions`)
  }
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent aria-describedby={undefined}>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>{t(heading)}</DialogTitle>
          </DialogHeader>
          <Field>
            <FieldLabel htmlFor="role-name">{t("roles.nameField")}</FieldLabel>
            <Input
              id="role-name"
              maxLength={60}
              autoComplete="off"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
          {error && <FieldError>{t(error)}</FieldError>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" disabled={busy}>
              {t(busy ? "common.saving" : "common.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/** The ⋮ of a role. What is not allowed is not there. */
export function RoleMenu({
  role,
  onChanged,
}: {
  role: Role
  onChanged: () => void
}) {
  const go = useNavigate()
  const [open, setOpen] = useState<"rename" | "duplicate" | "delete">()
  const [error, setError] = useState<TextKey>()
  const [busy, setBusy] = useState(false)
  const close = () => (setOpen(undefined), setError(undefined))
  const editable = role.key !== ADMINISTRATOR
  const deletable = editable && role.key !== EMPLOYEE && role.people === 0
  const remove = async () => {
    setBusy(true)
    const { error } = await supabase.rpc("archive_role", { p_role: role.id })
    setBusy(false)
    if (error) return setError(refusal(error.message))
    close()
    onChanged()
    go("/" + routes.roles)
  }
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`${t("people.actions")}: ${role.name}`}
          >
            <EllipsisVertical />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {editable && (
            <DropdownMenuItem onSelect={() => setOpen("rename")}>
              {t("roles.rename")}
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onSelect={() => setOpen("duplicate")}>
            {t("roles.duplicate")}
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => go(`/${routes.role}?id=${role.id}&tab=visibility`)}
          >
            {t("visibility.title")}
          </DropdownMenuItem>
          {deletable && (
            <DropdownMenuItem onSelect={() => setOpen("delete")}>
              {t("roles.delete")}
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      {open === "rename" && (
        <RoleNameDialog
          heading="roles.rename"
          initial={role.name}
          rename={role.id}
          onClose={close}
          onRenamed={onChanged}
        />
      )}
      {open === "duplicate" && (
        <RoleNameDialog
          heading="roles.duplicate"
          initial={t("roles.copyOf", { name: role.name })}
          copy={role.id}
          onClose={close}
        />
      )}
      <Dialog open={open === "delete"} onOpenChange={(o) => !o && close()}>
        <DialogContent aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>
              {t("roles.deleteTitle", { name: role.name })}
            </DialogTitle>
          </DialogHeader>
          {error && <FieldError>{t(error)}</FieldError>}
          <DialogFooter>
            <Button variant="outline" onClick={close}>
              {t("common.cancel")}
            </Button>
            <Button disabled={busy} onClick={remove}>
              {t("roles.delete")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
