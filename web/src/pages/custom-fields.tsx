import { MoreHorizontal, Plus, X } from "lucide-react"
import { useState } from "react"

import { useAccess } from "@/app/access"
import { FieldInput } from "@/components/field-input"
import { LoadFailed, Loading } from "@/components/status"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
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
import { Switch } from "@/components/ui/switch"
import { t, type TextKey } from "@/i18n"
import {
  FIELD_TYPES,
  refusal,
  useOverview,
  type CustomField,
} from "@/lib/permissions"
import { customFields } from "@/lib/person"
import { supabase } from "@/lib/supabase"

export function CustomFieldsPage() {
  const { data, failed, reload } = useOverview(useAccess().company_id)
  const [open, setOpen] = useState<CustomField | "new">()
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">{t("fields.title")}</h1>
        <Button onClick={() => setOpen("new")}>
          <Plus />
          {t("fields.add")}
        </Button>
      </div>
      {failed && <LoadFailed retry={reload} />}
      {!data && !failed && <Loading />}
      {data && (
        <div>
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
  const [options, setOptions] = useState(field?.options ?? [])
  const [option, setOption] = useState("")
  const [required, setRequired] = useState(field?.required ?? false)
  const [error, setError] = useState<TextKey>()
  const [busy, setBusy] = useState(false)

  const addOption = () => {
    const o = option.trim()
    if (o && !options.includes(o)) setOptions([...options, o])
    setOption("")
  }
  const submit = async (e: React.SubmitEvent) => {
    e.preventDefault()
    if (!title.trim()) return setError("fields.needsTitle")
    const typed = option.trim() && !options.includes(option.trim())
    const all = typed ? [...options, option.trim()] : options
    if (type === "choice" && all.length === 0)
      return setError("fields.needsOptions")
    setBusy(true)
    const { error } = await supabase.rpc("save_custom_field", {
      p_company: access.company_id,
      p_field: field?.id ?? null,
      p: {
        title,
        type,
        required,
        options: type === "choice" ? all : [],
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
            <Field>
              <FieldLabel htmlFor="field-option">
                {t("fields.options")}
              </FieldLabel>
              <div className="flex flex-wrap items-center gap-2">
                {options.map((o) => (
                  <Badge key={o} variant="secondary" className="gap-1">
                    {o}
                    <button
                      type="button"
                      aria-label={`${t("fields.removeOption")}: ${o}`}
                      onClick={() => setOptions(options.filter((x) => x !== o))}
                    >
                      <X className="size-3" />
                    </button>
                  </Badge>
                ))}
              </div>
              <div className="flex gap-2">
                <Input
                  id="field-option"
                  maxLength={80}
                  value={option}
                  onChange={(e) => setOption(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key !== "Enter") return
                    e.preventDefault()
                    addOption()
                  }}
                />
                <Button type="button" variant="outline" onClick={addOption}>
                  <Plus />
                  {t("fields.addOption")}
                </Button>
              </div>
            </Field>
          )}
          <Field orientation="horizontal">
            <FieldLabel htmlFor="field-required">
              {t("fields.required")}
            </FieldLabel>
            <Switch
              id="field-required"
              checked={required}
              onCheckedChange={setRequired}
            />
          </Field>
          <Preview
            field={{
              id: "preview",
              title: title.trim(),
              type,
              required,
              options:
                option.trim() && !options.includes(option.trim())
                  ? [...options, option.trim()]
                  : options,
            }}
          />
          {error && <FieldError>{t(error)}</FieldError>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              {t("common.cancel")}
            </Button>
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

/** How the field will look on the person's page; changes while typing. */
function Preview({ field }: { field: CustomField }) {
  const [value, setValue] = useState("")
  const [f] = customFields([field])
  return (
    <section
      aria-label={t("fields.preview")}
      className="flex flex-col gap-3 rounded-lg border p-4"
    >
      <h3 className="text-xs font-medium text-muted-foreground uppercase">
        {t("fields.preview")}
      </h3>
      <Field>
        <FieldLabel htmlFor="field-preview">
          {field.title}
          {field.required && " *"}
        </FieldLabel>
        <FieldInput
          key={field.type}
          field={f}
          id="field-preview"
          value={value}
          onChange={setValue}
        />
      </Field>
    </section>
  )
}
