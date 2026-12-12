import { useCallback, useState } from "react"

import { useAccess } from "@/app/access"
import { ContactCard, Grid } from "@/areas/contacts/contact-card"
import { ContactDialog } from "@/areas/contacts/contact-dialog"
import { Button } from "@/components/button"
import { PageHeader } from "@/components/page-header"
import { LoadFailed, Loading } from "@/components/status"
import { Input } from "@/components/ui/input"
import { Dialog } from "@/components/window"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/page-tabs"
import { t } from "@/i18n"
import {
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
