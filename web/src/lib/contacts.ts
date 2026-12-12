// Contacts: the reading of the three sources and the rules carried over from the old page.
import { locale, type TextKey } from "@/i18n"
import { supabase } from "@/lib/supabase"
import { normalize } from "@/lib/text"

export function matches(term: string, fields: unknown[]) {
  const wanted = normalize(term.trim())
  return !wanted || fields.some((f) => normalize(f).includes(wanted))
}

export const telHref = (phone: string) => "tel:" + phone.replace(/[^\d+]/g, "")

/**
 * wa.me takes digits with the country code: a 9 digit number is Portuguese (351).
 * Some suppliers have the LINK of a group instead of a number: used as it is.
 */
export function whatsappHref(value: string): string | undefined {
  const v = value.trim()
  if (/^https:\/\//i.test(v)) return v
  let digits = v.replace(/\D/g, "").replace(/^00/, "")
  if (digits.length === 9) digits = "351" + digits
  return digits.length >= 10 ? "https://wa.me/" + digits : undefined
}

// Values in the database (they came from the old system).
export const SERVICES = "servicos"
export const EMERGENCIES = "emergencias"

type Supplier = {
  id: string
  name: string
  categories: string[] | null
  favorite: boolean | null
  contact: string | null
  phone: string | null
  email: string | null
  order_email: string | null
  whatsapp: string | null
  products: string | null
  notes: string | null
}
type Person = {
  id: string
  name: string
  job_title: string | null
  phone: string | null
  email: string | null
}
type ContactData = {
  contacto?: string
  whatsapp?: string
  notas?: string
  privado?: boolean
  /** Archived in the old system: not shown, as the old page did. */
  arquivado?: boolean | string
}
export type Contact = {
  id: string
  group_name: string
  name: string
  category: string | null
  phone: string | null
  email: string | null
  sort_order: number | null
  data: ContactData
}

/** One shape for the three sources. Bank details of suppliers are never asked for. */
export async function loadContacts(company: string) {
  const [suppliers, people, contacts] = await Promise.all([
    supabase
      .from("suppliers")
      .select(
        "id, name, categories, favorite, contact:data->>contacto, phone:data->>telefone, email:data->>email, order_email:data->>emailord, whatsapp:data->>whatsappEncomenda, products:data->>produtos, notes:data->>notas"
      )
      .eq("company_id", company)
      .is("voided_at", null),
    supabase
      .from("people")
      .select("id, name, job_title, phone:data->>telefone, email:data->>email")
      .eq("company_id", company)
      .eq("active", true)
      .is("voided_at", null),
    supabase
      .from("contacts")
      .select("id, group_name, name, category, phone, email, sort_order, data")
      .eq("company_id", company)
      .is("voided_at", null),
  ])
  const error = suppliers.error ?? people.error ?? contacts.error
  if (error) throw error
  const byName = (a: { name: string }, b: { name: string }) =>
    a.name.localeCompare(b.name, locale())
  return {
    suppliers: (suppliers.data as Supplier[]).sort(
      (a, b) => Number(!!b.favorite) - Number(!!a.favorite) || byName(a, b)
    ),
    people: (people.data as Person[]).sort(byName),
    contacts: (contacts.data as Contact[])
      .filter((c) => String(c.data?.arquivado) !== "true")
      .sort(
        (a, b) => (a.sort_order ?? 999) - (b.sort_order ?? 999) || byName(a, b)
      ),
  }
}

/** No row back means the rules of the database refused it. */
export const refusalOf = (
  error: { code?: string } | null,
  rows: unknown[] | null
): TextKey | undefined =>
  error
    ? error.code === "42501"
      ? "error.forbidden"
      : "error.save"
    : rows?.length
      ? undefined
      : "error.forbidden"

/** Archiving keeps the contact (voided_at), never deletes it. */
export async function archiveContact(id: string): Promise<TextKey | undefined> {
  const { data, error } = await supabase
    .from("contacts")
    .update({ voided_at: new Date().toISOString() })
    .eq("id", id)
    .select("id")
  return refusalOf(error, data)
}
