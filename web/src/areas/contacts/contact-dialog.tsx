import { useState } from "react"

import { Button } from "@/components/button"
import { useConfirm } from "@/components/confirm"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/window"
import { t, type TextKey } from "@/i18n"
import { type Contact, SERVICES } from "@/lib/contacts"
import { supabase } from "@/lib/supabase"

/** New service, new emergency or edit a contact; archive inside. */
export function ContactDialog({
  company,
  group,
  contact,
  onDone,
}: {
  company: string
  group: string
  contact?: Contact
  onDone: () => void
}) {
  const isService = group === SERVICES
  const [form, setForm] = useState({
    name: contact?.name ?? "",
    category: contact?.category ?? "",
    contact: contact?.data.contacto ?? "",
    phone: contact?.phone ?? "",
    whatsapp: contact?.data.whatsapp ?? "",
    email: contact?.email ?? "",
    notes: contact?.data.notas ?? "",
    order: contact?.sort_order?.toString() ?? "",
    isPrivate: !!contact?.data.privado,
  })
  const [error, setError] = useState<TextKey>()
  const [busy, setBusy] = useState(false)
  const set = (patch: Partial<typeof form>) => setForm({ ...form, ...patch })

  const write = async (values: object) => {
    setBusy(true)
    setError(undefined)
    const { data, error } = contact
      ? await supabase
          .from("contacts")
          .update(values)
          .eq("id", contact.id)
          .select("id")
      : await supabase
          .from("contacts")
          .insert({ ...values, company_id: company, group_name: group })
          .select("id")
    setBusy(false)
    // no row back = the database rules refused it
    if (error || !data?.length)
      return setError(
        error && error.code !== "42501" ? "error.save" : "error.forbidden"
      )
    onDone()
  }

  const { ask, dialog: confirmDialog } = useConfirm()
  const submit = (e: React.SubmitEvent) => {
    e.preventDefault()
    const clean = (s: string) => s.trim() || null
    if (!clean(form.name) || (!isService && !clean(form.phone)))
      return setError("common.required")
    const data: Record<string, unknown> = { ...contact?.data }
    if (isService) {
      data.contacto = form.contact.trim()
      data.whatsapp = form.whatsapp.trim()
      data.privado = form.isPrivate
    }
    data.notas = form.notes.trim()
    return write({
      name: form.name.trim(),
      category: clean(form.category),
      phone: clean(form.phone),
      data,
      ...(isService
        ? { email: clean(form.email) }
        : { sort_order: form.order ? Number(form.order) : null }),
    })
  }

  const field = (
    key: Exclude<keyof typeof form, "isPrivate">,
    label: TextKey,
    type = "text"
  ) => (
    <Field>
      <FieldLabel htmlFor={key}>{t(label)}</FieldLabel>
      <Input
        id={key}
        type={type}
        autoComplete="off"
        value={form[key]}
        onChange={(e) => set({ [key]: e.target.value })}
      />
    </Field>
  )

  return (
    <DialogContent>
      {confirmDialog}
      <form onSubmit={submit} className="contents">
        <DialogHeader>
          <DialogTitle>
            {t(
              contact
                ? "contacts.editTitle"
                : isService
                  ? "contacts.newService"
                  : "contacts.newEmergency"
            )}
          </DialogTitle>
        </DialogHeader>
        <FieldGroup>
          {field("name", "contacts.name")}
          {field("category", "contacts.category")}
          {isService && field("contact", "contacts.contact")}
          {field(
            "phone",
            isService ? "contacts.phone" : "contacts.phoneRequired",
            "tel"
          )}
          {isService && field("whatsapp", "contacts.whatsappField")}
          {isService && field("email", "contacts.email", "email")}
          {!isService && field("order", "contacts.order", "number")}
          {field("notes", "contacts.notes")}
          {isService && (
            <Field orientation="horizontal">
              <Checkbox
                id="isPrivate"
                checked={form.isPrivate}
                onCheckedChange={(v) => set({ isPrivate: v === true })}
              />
              <FieldLabel htmlFor="isPrivate">
                {t("contacts.privateField")}
              </FieldLabel>
            </Field>
          )}
          {error && <FieldError>{t(error)}</FieldError>}
        </FieldGroup>
        <DialogFooter>
          {contact && (
            <Button
              type="button"
              variant="ghost"
              disabled={busy}
              onClick={() =>
                ask(
                  t("contacts.archiveConfirm"),
                  () => void write({ voided_at: new Date().toISOString() })
                )
              }
            >
              {t("contacts.archive")}
            </Button>
          )}
          <Button type="submit" disabled={busy}>
            {t(busy ? "common.saving" : "common.save")}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  )
}
