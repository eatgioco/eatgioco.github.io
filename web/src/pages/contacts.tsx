import { Plus } from "lucide-react"
import { useCallback, useState } from "react"

import { useAccess } from "@/app/access"
import { ContactCard, Grid } from "@/areas/contacts/contact-card"
import { ContactDialog } from "@/areas/contacts/contact-dialog"
import { Button } from "@/components/button"
import { PageHeader } from "@/components/page-header"
import { LoadFailed, Loading } from "@/components/status"
import { useConfirm } from "@/components/confirm"
import { Search } from "@/components/search"
import { Dialog } from "@/components/window"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/page-tabs"
import { t } from "@/i18n"
import {
  archiveContact,
  type Contact,
  EMERGENCIES,
  loadContacts,
  matches,
  SERVICES,
} from "@/lib/contacts"
import { useLoad } from "@/lib/use-load"

export function ContactsPage() {
  const access = useAccess()
  const company = access.company_id
  const canEdit = access.areas.suppliers === "write"
  const { data, failed, reload } = useLoad(
    useCallback(() => loadContacts(company), [company])
  )
  const [term, setTerm] = useState("")
  const [tab, setTab] = useState("suppliers")
  const [editing, setEditing] = useState<{ group: string; contact?: Contact }>()
  const confirm = useConfirm()

  if (!data) return failed ? <LoadFailed retry={reload} /> : <Loading />

  const suppliers = data.suppliers.filter((s) =>
    matches(term, [s.name, ...(s.categories ?? []), s.contact, s.products])
  )
  const people = data.people.filter((p) => matches(term, [p.name, p.job_title]))
  // Private contacts only for who edits them (the database rules say the same).
  const inGroup = (g: string) =>
    data.contacts.filter(
      (c) => c.group_name === g && (canEdit || !c.data.privado)
    )
  const group = (g: string) =>
    inGroup(g).filter((c) =>
      matches(term, [c.name, c.category, c.data.contacto])
    )
  const nextOrder =
    Math.max(0, ...inGroup(EMERGENCIES).map((c) => c.sort_order ?? 0)) + 1
  const archive = (c: Contact) =>
    confirm.ask(
      t("contacts.archiveConfirm"),
      async () => {
        const refused = await archiveContact(c.id)
        if (!refused) reload()
        return refused
      },
      "contacts.archive"
    )
  const newIn =
    tab === "services" ? SERVICES : tab === "emergencies" ? EMERGENCIES : null

  const contactCards = (g: string) => (
    <>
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
            onArchive={canEdit ? () => archive(c) : undefined}
          />
        ))}
      </Grid>
    </>
  )

  return (
    <>
      <PageHeader title={t("contacts.title")} />
      {failed && <LoadFailed retry={reload} />}
      {confirm.dialog}
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Search value={term} onChange={setTerm} label={t("contacts.search")} />
        {canEdit && newIn && (
          <Button onClick={() => setEditing({ group: newIn })}>
            <Plus />
            {t(
              newIn === SERVICES
                ? "contacts.newService"
                : "contacts.newEmergency"
            )}
          </Button>
        )}
      </div>
      <Tabs value={tab} onValueChange={setTab} className="gap-4">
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
            nextOrder={nextOrder}
            onClose={() => setEditing(undefined)}
            onDone={() => (setEditing(undefined), reload())}
          />
        )}
      </Dialog>
    </>
  )
}
