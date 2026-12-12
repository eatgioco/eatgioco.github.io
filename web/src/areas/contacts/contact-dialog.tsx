import { useState } from "react"

import { Button } from "@/components/button"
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
import { type Contact, refusalOf, SERVICES } from "@/lib/contacts"
import { supabase } from "@/lib/supabase"

/** The longest each field may be. */
const MAX = {
  name: 120,
  category: 80,
  contact: 120,
  phone: 30,
  whatsapp: 200,
  email: 200,
  notes: 2000,
  order: 4,
}

/** New service, new emergency or edit a contact. Archiving is in the ⋯ of the card. */
export function ContactDialog({
  company,
  group,
  contact,
  nextOrder,
  onClose,
  onDone,
}: {
  company: string
  group: string
  contact?: Contact
  /** The number after the last one, for a new emergency. */
  nextOrder: number
  onClose: () => void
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
    order: contact
      ? (contact.sort_order?.toString() ?? "")
      : isService
        ? ""
        : String(nextOrder),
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
    const refused = refusalOf(error, data)
    if (refused) return setError(refused)
    onDone()
  }

  const submit = (e: React.SubmitEvent) => {
    e.preventDefault()
    const clean = (s: string) => s.trim() || null
    if (!clean(form.name) || (!isService && !clean(form.phone)))
      return setError("common.required")
    if (!isService && form.order.trim() && !/^\d+$/.test(form.order.trim()))
      return setError("contacts.invalidOrder")
    const data: Record<string, unknown> = { ...contact?.data }
    if (isService) {
      data.contacto = form.contact.trim()
      data.privado = form.isPrivate
    }
    data.whatsapp = form.whatsapp.trim()
    data.notas = form.notes.trim()
    return write({
      name: form.name.trim(),
      category: clean(form.category),
      phone: clean(form.phone),
      email: clean(form.email),
      data,
      ...(isService
        ? {}
        : { sort_order: form.order.trim() ? Number(form.order) : null }),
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
        maxLength={MAX[key]}
        inputMode={key === "order" ? "numeric" : undefined}
        value={form[key]}
        onChange={(e) =>
          set({
            [key]:
              key === "order"
                ? e.target.value.replace(/\D/g, "")
                : e.target.value,
          })
        }
      />
    </Field>
  )

  return (
    <DialogContent>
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
          {field("whatsapp", "contacts.whatsappField")}
          {field("email", "contacts.email", "email")}
          {!isService && field("order", "contacts.order")}
          {field("notes", "contacts.notes")}
          {isService && (
            <Field orientation="horizontal">
              <Checkbox
                id="isPrivate"
                checked={form.isPrivate}
                onCheckedChange={(v) => set({ isPrivate: v === true })}
              />
              <FieldLabel htmlFor="isPrivate">
                {t("contacts.private")}
              </FieldLabel>
            </Field>
          )}
          {error && <FieldError>{t(error)}</FieldError>}
        </FieldGroup>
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
  )
}
