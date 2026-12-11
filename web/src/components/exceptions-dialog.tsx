import { useState } from "react"

import { useAccessChange } from "@/components/access-change"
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
import { FieldError } from "@/components/ui/field"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { t, type TextKey } from "@/i18n"
import {
  choicesIn,
  permissionName,
  setGrant,
  valueName,
  type Grants,
  type Member,
  type Overview,
  type Permission,
  type Value,
} from "@/lib/permissions"

/** What someone has that differs from their role. What cannot be given is not offered. */
export function ExceptionsDialog({
  member: m,
  data,
  onClose,
  onDone,
}: {
  member: Member
  data: Overview
  onClose: () => void
  onDone: () => void
}) {
  const [exceptions, setExceptions] = useState<Grants>(m.exceptions ?? {})
  const [pending, setPending] = useState<string[]>([])
  const [error, setError] = useState<TextKey>()
  const { send, busy, dialog } = useAccessChange(onDone)

  const role = data.roles.find((r) => r.id === m.role_id)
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
  const save = () => {
    if (pending.length > 0) return setError("person.chooseLevel")
    void send({
      type: "person",
      member: m.id,
      role: m.role_id,
      exceptions: real,
      all_stores: m.all_stores,
      stores: m.all_stores ? [] : m.stores,
    })
  }
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        aria-describedby={undefined}
        className="max-h-[85svh] overflow-y-auto sm:max-w-2xl"
      >
        <DialogHeader>
          <DialogTitle>
            {m.name}: {t("person.exceptions")}
          </DialogTitle>
        </DialogHeader>
        {shown.map((p) => {
          const name = t(permissionName(p.key))
          return (
            <div
              key={p.key}
              className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border p-3"
            >
              <span className="flex-1 font-medium">{name}</span>
              <span className="text-muted-foreground">
                {t("person.role")}: {t(valueName(ofRole(p.key), role))}
              </span>
              <span className="flex items-center gap-2">
                {t("person.this")}:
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
              </span>
              <Button
                variant="outline"
                size="sm"
                aria-label={`${t("person.reset")}: ${name}`}
                onClick={() => set(p.key, ofRole(p.key))}
              >
                {t("person.reset")}
              </Button>
            </div>
          )
        })}
        {addable.length > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="self-start">
                {t("person.addException")}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-auto">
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
        {error && <FieldError>{t(error)}</FieldError>}
        {dialog}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button disabled={busy} onClick={save}>
            {t(busy ? "common.saving" : "common.save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
