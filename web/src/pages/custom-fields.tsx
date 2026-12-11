import { MoreHorizontal, Plus, X } from "lucide-react"
import { useState } from "react"

import { useAccess } from "@/app/access"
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
import { Input } from "@/components/ui/input"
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
  FIELD_TYPES,
  refusal,
  useOverview,
  type CustomField,
} from "@/lib/permissions"
import { supabase } from "@/lib/supabase"

export function CustomFieldsPage() {
  const { data, failed, reload } = useOverview(useAccess().company_id)
  const [open, setOpen] = useState<CustomField | "new">()
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-lg font-medium">{t("fields.title")}</h1>
        <Button onClick={() => setOpen("new")}>
          <Plus />
          {t("fields.add")}
        </Button>
      </div>
      {failed && <LoadFailed retry={reload} />}
      {!data && !failed && <Loading />}
      {data && (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("fields.name")}</TableHead>
                <TableHead>{t("fields.typeShort")}</TableHead>
                <TableHead>{t("fields.required")}</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.custom_fields.map((f) => (
                <TableRow key={f.id}>
                  <TableCell className="font-medium">{f.title}</TableCell>
                  <TableCell>{t(`fields.type.${f.type}`)}</TableCell>
                  <TableCell>
                    {t(f.required ? "fields.yes" : "fields.no")}
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`${t("people.actions")}: ${f.title}`}
                        >
                          <MoreHorizontal />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => setOpen(f)}>
                          {t("common.edit")}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
              {data.custom_fields.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4}>{t("fields.empty")}</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}
      {open && (
        <FieldDialog
          field={open === "new" ? undefined : open}
          onClose={() => setOpen(undefined)}
          onSaved={() => {
            setOpen(undefined)
            reload()
          }}
        />
      )}
    </>
  )
}

function FieldDialog({
  field,
  onClose,
  onSaved,
}: {
  field?: CustomField
  onClose: () => void
  onSaved: () => void
}) {
  const access = useAccess()
  const [title, setTitle] = useState(field?.title ?? "")
  const [type, setType] = useState<CustomField["type"]>(field?.type ?? "text")
  const [options, setOptions] = useState(field?.options ?? [""])
  const [required, setRequired] = useState(field?.required ?? false)
  const [error, setError] = useState<TextKey>()
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.SubmitEvent) => {
    e.preventDefault()
    if (!title.trim()) return setError("fields.needsTitle")
    if (type === "choice" && !options.some((o) => o.trim()))
      return setError("fields.needsOptions")
    setBusy(true)
    const { error } = await supabase.rpc("save_custom_field", {
      p_company: access.company_id,
      p_field: field?.id ?? null,
      p: {
        title,
        type,
        required,
        options: type === "choice" ? options.filter((o) => o.trim()) : [],
      },
    })
    setBusy(false)
    if (error) return setError(refusal(error.message))
    onSaved()
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        aria-describedby={undefined}
        className="max-h-[85svh] overflow-y-auto"
      >
        <form onSubmit={submit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>{t(field ? "fields.edit" : "fields.add")}</DialogTitle>
          </DialogHeader>
          <Field>
            <FieldLabel htmlFor="field-title">{t("fields.name")}</FieldLabel>
            <Input
              id="field-title"
              maxLength={80}
              autoComplete="off"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="field-type">{t("fields.type")}</FieldLabel>
            <Select
              value={type}
              // What was already filled in would no longer make sense.
              disabled={!!field}
              onValueChange={(v) => setType(v as CustomField["type"])}
            >
              <SelectTrigger id="field-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FIELD_TYPES.map((x) => (
                  <SelectItem key={x} value={x}>
                    {t(`fields.type.${x}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          {type === "choice" && (
            <section className="flex flex-col gap-2">
              <h3 className="text-sm font-medium">{t("fields.options")}</h3>
              {options.map((o, n) => (
                <div key={n} className="flex gap-2">
                  <Input
                    aria-label={`${t("fields.option")} ${n + 1}`}
                    maxLength={80}
                    value={o}
                    onChange={(e) =>
                      setOptions(
                        options.map((x, i) => (i === n ? e.target.value : x))
                      )
                    }
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`${t("fields.removeOption")}: ${o || n + 1}`}
                    onClick={() =>
                      setOptions(options.filter((_, i) => i !== n))
                    }
                  >
                    <X />
                  </Button>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                className="self-start"
                onClick={() => setOptions([...options, ""])}
              >
                {t("fields.addOption")}
              </Button>
            </section>
          )}
          <Field orientation="horizontal">
            <Checkbox
              id="field-required"
              checked={required}
              onCheckedChange={(v) => setRequired(v === true)}
            />
            <FieldLabel htmlFor="field-required">
              {t("fields.required")}
            </FieldLabel>
          </Field>
          {error && <FieldError>{t(error)}</FieldError>}
          <DialogFooter>
            <Button type="submit" disabled={busy}>
              {t(
                busy ? "common.saving" : field ? "roles.save" : "fields.create"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
