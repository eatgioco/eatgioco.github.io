import { useCallback, useState } from "react"

import { useAccess } from "@/app/access"
import { useConfirm } from "@/components/confirm"
import { PageHeader } from "@/components/page-header"
import { LoadFailed, Loading } from "@/components/status"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/window"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/page-tabs"
import { t, type TextKey } from "@/i18n"
import { matches, telHref, whatsappHref } from "@/lib/contacts"
import { supabase } from "@/lib/supabase"
import { useLoad } from "@/lib/use-load"

// Values in the database (they came from the old system).
const SERVICES = "servicos"
const EMERGENCIES = "emergencias"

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
}
type Contact = {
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
async function loadAll(company: string) {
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
    a.name.localeCompare(b.name, "pt")
  return {
    suppliers: (suppliers.data as Supplier[]).sort(
      (a, b) => Number(!!b.favorite) - Number(!!a.favorite) || byName(a, b)
    ),
    people: (people.data as Person[]).sort(byName),
    contacts: (contacts.data as Contact[]).sort(
      (a, b) => (a.sort_order ?? 999) - (b.sort_order ?? 999) || byName(a, b)
    ),
  }
}

export function ContactsPage() {
  const access = useAccess()
  const company = access.company_id
  const canEdit = access.areas.suppliers === "write"
  const { data, failed, reload } = useLoad(
    useCallback(() => loadAll(company), [company])
  )
  const [term, setTerm] = useState("")
  const [editing, setEditing] = useState<{ group: string; contact?: Contact }>()

  if (!data) return failed ? <LoadFailed retry={reload} /> : <Loading />

  const suppliers = data.suppliers.filter((s) =>
    matches(term, [s.name, ...(s.categories ?? []), s.contact, s.products])
  )
  const people = data.people.filter((p) => matches(term, [p.name, p.job_title]))
  const group = (g: string) =>
    data.contacts.filter(
      (c) =>
        c.group_name === g &&
        matches(term, [c.name, c.category, c.data.contacto])
    )

  const contactCards = (g: string) => (
    <>
      {canEdit && (
        <Button
          variant="outline"
          className="mb-4"
          onClick={() => setEditing({ group: g })}
        >
          {t(g === SERVICES ? "contacts.newService" : "contacts.newEmergency")}
        </Button>
      )}
      <Grid>
        {group(g).map((c) => (
          <ContactCard
            key={c.id}
            name={c.name}
            detail={c.category}
            badge={c.data.privado ? t("contacts.private") : undefined}
            rows={[
              ["contacts.contact", c.data.contacto],
              ["contacts.phone", c.phone],
              ["contacts.email", c.email],
            ]}
            notes={c.data.notas}
            phone={c.phone}
            email={c.email}
            whatsapp={c.data.whatsapp}
            onEdit={
              canEdit ? () => setEditing({ group: g, contact: c }) : undefined
            }
          />
        ))}
      </Grid>
    </>
  )

  return (
    <>
      <PageHeader title={t("contacts.title")} />
      {failed && <LoadFailed retry={reload} />}
      <Input
        type="search"
        value={term}
        onChange={(e) => setTerm(e.target.value)}
        placeholder={t("contacts.search")}
        aria-label={t("contacts.search")}
      />
      <Tabs defaultValue="suppliers" className="gap-4">
        <TabsList>
          <TabsTrigger value="suppliers">
            {t("contacts.suppliers")} ({suppliers.length})
          </TabsTrigger>
          <TabsTrigger value="team">
            {t("contacts.team")} ({people.length})
          </TabsTrigger>
          <TabsTrigger value="services">
            {t("contacts.services")} ({group(SERVICES).length})
          </TabsTrigger>
          <TabsTrigger value="emergencies">
            {t("contacts.emergencies")} ({group(EMERGENCIES).length})
          </TabsTrigger>
        </TabsList>
        <TabsContent value="suppliers">
          <Grid>
            {suppliers.map((s) => (
              <ContactCard
                key={s.id}
                name={s.name}
                detail={s.categories?.join(" · ")}
                badge={s.favorite ? t("contacts.favorite") : undefined}
                rows={[
                  ["contacts.contact", s.contact],
                  ["contacts.phone", s.phone],
                  ["contacts.email", s.email],
                  [
                    "contacts.orders",
                    s.order_email !== s.email ? s.order_email : null,
                  ],
                ]}
                notes={[s.products, s.notes].filter(Boolean).join("\n")}
                phone={s.phone}
                email={s.order_email || s.email}
                whatsapp={s.whatsapp}
              />
            ))}
          </Grid>
        </TabsContent>
        <TabsContent value="team">
          <Grid>
            {people.map((p) => (
              <ContactCard
                key={p.id}
                name={p.name}
                detail={p.job_title}
                rows={[
                  ["contacts.phone", p.phone],
                  ["contacts.email", p.email],
                ]}
                phone={p.phone}
                email={p.email}
              />
            ))}
          </Grid>
        </TabsContent>
        <TabsContent value="services">{contactCards(SERVICES)}</TabsContent>
        <TabsContent value="emergencies">
          {contactCards(EMERGENCIES)}
        </TabsContent>
      </Tabs>
      <Dialog
        open={!!editing}
        onOpenChange={(open) => !open && setEditing(undefined)}
      >
        {editing && (
          <ContactDialog
            company={company}
            group={editing.group}
            contact={editing.contact}
            onDone={() => (setEditing(undefined), reload())}
          />
        )}
      </Dialog>
    </>
  )
}

function Grid({ children }: { children: React.ReactNode[] }) {
  if (!children.length)
    return <p className="text-muted-foreground">{t("contacts.empty")}</p>
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {children}
    </div>
  )
}

function ContactCard(props: {
  name: string
  detail?: string | null
  badge?: string
  rows: [TextKey, string | null | undefined][]
  notes?: string | null
  phone?: string | null
  email?: string | null
  whatsapp?: string | null
  onEdit?: () => void
}) {
  const whatsapp = props.whatsapp ? whatsappHref(props.whatsapp) : undefined
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {props.name}{" "}
          {props.badge && <Badge variant="outline">{props.badge}</Badge>}
        </CardTitle>
        {props.detail && <CardDescription>{props.detail}</CardDescription>}
      </CardHeader>
      <CardContent className="flex-1">
        <dl>
          {props.rows.map(
            ([label, value]) =>
              value && (
                <div key={label} className="flex gap-2">
                  <dt className="text-muted-foreground">{t(label)}</dt>
                  <dd className="min-w-0 break-words">{value}</dd>
                </div>
              )
          )}
        </dl>
        {props.notes && (
          <p className="mt-2 break-words whitespace-pre-line text-muted-foreground">
            {props.notes}
          </p>
        )}
      </CardContent>
      {(props.phone || props.email || whatsapp || props.onEdit) && (
        <CardFooter className="flex-wrap gap-2">
          {props.phone && (
            <Button variant="outline" asChild>
              <a href={telHref(props.phone)}>{t("contacts.call")}</a>
            </Button>
          )}
          {props.email && (
            <Button variant="outline" asChild>
              <a href={"mailto:" + props.email.trim()}>{t("contacts.email")}</a>
            </Button>
          )}
          {whatsapp && (
            <Button variant="outline" asChild>
              <a href={whatsapp} target="_blank" rel="noopener noreferrer">
                {t("contacts.whatsapp")}
              </a>
            </Button>
          )}
          {props.onEdit && (
            <Button variant="ghost" onClick={props.onEdit}>
              {t("common.edit")}
            </Button>
          )}
        </CardFooter>
      )}
    </Card>
  )
}

function ContactDialog({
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
              <input
                id="isPrivate"
                type="checkbox"
                checked={form.isPrivate}
                onChange={(e) => set({ isPrivate: e.target.checked })}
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
