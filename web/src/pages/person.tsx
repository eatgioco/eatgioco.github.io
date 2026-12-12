import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileText,
  Pencil,
  Plus,
  Upload,
} from "lucide-react"
import { useState } from "react"
import { useNavigate, useSearchParams } from "react-router"

import { useAccess } from "@/app/access"
import { useAccessChange } from "@/components/access-change"
import { FieldInput } from "@/components/field-input"
import { PageHeader } from "@/components/page-header"
import { PersonPermissions } from "@/components/person-permissions"
import {
  PersonMenu,
  usePersonActions,
  type PersonActions,
} from "@/components/person-actions"
import { LoadFailed, Loading } from "@/components/status"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/button"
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
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/page-tabs"
import { Textarea } from "@/components/ui/textarea"
import routes from "@/config/routes.json"
import { t, type TextKey } from "@/i18n"
import {
  ADMINISTRATOR,
  refusal,
  useOverview,
  type Overview,
} from "@/lib/permissions"
import {
  customFields,
  dateText,
  fieldName,
  FIELDS,
  fieldsOf,
  initials,
  shortDate,
  shown,
  toSave,
  usePerson,
  valueOf,
  canChange,
  type PersonField,
  type PersonPageData,
} from "@/lib/person"
import { supabase } from "@/lib/supabase"
import { PasswordForm } from "@/pages/password"

const field = (key: string) => FIELDS.find((f) => f.key === key)!

/** The page of one person (/person?id=…), or one's own (/my-page). */
export function PersonPage({ mine }: { mine?: boolean }) {
  const access = useAccess()
  const [params] = useSearchParams()
  const id = mine ? null : params.get("id")
  const { data: p, failed, reload } = usePerson(access.company_id, id)
  // Who manages people sees the others: the role, the stores and the ⋯ come from here.
  const org = useOverview(access.sees_people ? access.company_id : "")
  const all = () => {
    reload()
    org.reload()
  }
  const actions = usePersonActions(org.data, all)
  if (failed) return <LoadFailed retry={reload} />
  if (!p || (access.sees_people && !org.data && !org.failed)) return <Loading />
  return (
    <PersonView
      key={p.id}
      p={p}
      org={org.data}
      actions={actions}
      reload={all}
    />
  )
}

function PersonView({
  p,
  org,
  actions,
  reload,
}: {
  p: PersonPageData
  org?: Overview
  actions: PersonActions
  reload: () => void
}) {
  const member = org?.members.find((m) => m.id === p.id)
  // Only who changes access, never their own, and an administrator has everything.
  const canChange =
    !!member &&
    !!org?.can_edit &&
    !member.is_me &&
    !member.is_admin &&
    !!member.role_id
  const own = p.is_me
  const custom = customFields(p.custom_fields)
  const tabs: { id: string; name: TextKey; show: boolean }[] = [
    { id: "overview", name: "person.overview", show: true },
    { id: "hr", name: "add.hr", show: !!p.fields },
    { id: "agreement", name: "add.agreement", show: !!p.fields },
    { id: "custom", name: "fields.title", show: custom.length > 0 },
    { id: "documents", name: "person.documents", show: p.can.see_documents },
    { id: "items", name: "add.items", show: p.can.see_items },
    {
      id: "security",
      name: own ? "person.passwordAndPin" : "person.security",
      show: true,
    },
    { id: "notes", name: "person.notes", show: !!p.notes },
    { id: "permissions", name: "person.permissions", show: canChange },
  ]
  return (
    <>
      <PageHeader
        path={org && [{ label: t("org.title"), to: "/" + routes.people }]}
        here={org && <PersonPicker p={p} org={org} />}
        aside={org && <PersonSteps p={p} org={org} />}
        lead={
          <Avatar className="size-16" aria-hidden>
            <AvatarFallback className="text-xl">
              {initials(p.name)}
            </AvatarFallback>
          </Avatar>
        }
        title={p.name}
        sub={[
          p.role_name ?? t("common.nothing"),
          p.all_stores
            ? t("person.allStores")
            : p.stores.map((s) => s.name).join(", "),
        ]
          .filter(Boolean)
          .join(" · ")}
        actions={
          <div className="flex gap-2">
            {p.can.access && (
              // Works with part C.
              <Button variant="outline" disabled>
                {t("person.enterAs")}
              </Button>
            )}
            {member && org && (
              <PersonMenu
                member={member}
                data={org}
                actions={actions}
                outlined
              />
            )}
          </div>
        }
      />
      {actions.windows}
      <Tabs defaultValue="overview" className="gap-6">
        <TabsList>
          {tabs
            .filter((x) => x.show)
            .map((x) => (
              <TabsTrigger key={x.id} value={x.id}>
                {t(x.name)}
              </TabsTrigger>
            ))}
        </TabsList>
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
          <div className="min-w-0 flex-1">
            <TabsContent value="overview">
              <div className="min-h-64 rounded-lg border border-dashed" />
            </TabsContent>
            {(["hr", "agreement"] as const).map((g) => (
              <TabsContent key={g} value={g}>
                <Fields p={p} fields={fieldsOf(g)} reload={reload} />
              </TabsContent>
            ))}
            <TabsContent value="custom">
              <Fields p={p} fields={custom} reload={reload} />
            </TabsContent>
            <TabsContent value="documents">
              <Documents p={p} />
            </TabsContent>
            <TabsContent value="items">
              <Items p={p} reload={reload} />
            </TabsContent>
            <TabsContent value="security">
              {own ? (
                <Own p={p} />
              ) : (
                <Security p={p} actions={actions} reload={reload} />
              )}
            </TabsContent>
            {canChange && member && org && (
              <TabsContent value="permissions">
                <PersonPermissions
                  key={JSON.stringify(member.exceptions ?? {}) + member.role_id}
                  member={member}
                  data={org}
                  reload={reload}
                />
              </TabsContent>
            )}
            <TabsContent value="notes">
              <Notes p={p} reload={reload} />
            </TabsContent>
          </div>
          <Details p={p} org={org} reload={reload} />
        </div>
      </Tabs>
    </>
  )
}

function usePeopleList(p: PersonPageData, org: Overview) {
  const go = useNavigate()
  const list = org.members.filter(
    (m) => !m.external && m.status !== "deactivated"
  )
  const at = list.findIndex((m) => m.id === p.id)
  const to = (id: string) => go(`/${routes.person}?id=${id}`)
  return { list, at, to }
}

/** The last step of the path: the name, to jump to another person. */
function PersonPicker({ p, org }: { p: PersonPageData; org: Overview }) {
  const { list, to } = usePeopleList(p, org)
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm">
          {p.name}
          <ChevronDown />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="max-h-80 w-auto overflow-y-auto"
      >
        {list.map((m) => (
          <DropdownMenuItem key={m.id} onSelect={() => to(m.id)}>
            {m.name}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** The previous and next person. */
function PersonSteps({ p, org }: { p: PersonPageData; org: Overview }) {
  const { list, at, to } = usePeopleList(p, org)
  if (at < 0) return null
  const step = (n: number) => list[at + n] && to(list[at + n].id)
  return (
    <div className="flex items-center gap-1">
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={t("person.previous")}
        disabled={at === 0}
        onClick={() => step(-1)}
      >
        <ChevronLeft />
      </Button>
      <span className="text-muted-foreground tabular-nums">
        {at + 1}/{list.length}
      </span>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={t("person.next")}
        disabled={at === list.length - 1}
        onClick={() => step(1)}
      >
        <ChevronRight />
      </Button>
    </div>
  )
}

/** The column on the right. */
function Details({
  p,
  org,
  reload,
}: {
  p: PersonPageData
  org?: Overview
  reload: () => void
}) {
  const roles = (org?.roles ?? []).filter(
    (r) => r.key !== ADMINISTRATOR || (p.status === "active" && !p.only_pin)
  )
  // Changed in the Permissions tab; here it is only seen.
  const exceptions = Object.keys(
    org?.members.find((m) => m.id === p.id)?.exceptions ?? {}
  ).length
  return (
    <aside className="flex flex-col gap-4 rounded-lg border p-4 lg:w-80">
      <h2 className="text-xs font-medium text-muted-foreground uppercase">
        {t("person.details")}
      </h2>
      {p.fields &&
        ["email", "phone"].map((k) => (
          <EditField
            key={k}
            p={p}
            f={field(k)}
            reload={reload}
            copy={k === "email"}
          />
        ))}
      <EditField
        p={p}
        f={field("role")}
        reload={reload}
        roles={roles}
        text={p.role_name ?? ""}
      />
      <EditField
        p={p}
        f={field("stores")}
        reload={reload}
        stores={org?.stores}
        text={
          p.all_stores
            ? t("person.allStores")
            : p.stores.map((s) => s.name).join(", ")
        }
      />
      <EditField p={p} f={field("start")} reload={reload} />
      {exceptions > 0 && (
        <div className="flex flex-col gap-1">
          <span className="text-muted-foreground">
            {t("person.exceptions")}
          </span>
          <span className="flex min-h-8 items-center">{exceptions}</span>
        </div>
      )}
    </aside>
  )
}

function Fields({
  p,
  fields,
  reload,
}: {
  p: PersonPageData
  fields: PersonField[]
  reload: () => void
}) {
  return (
    <div className="grid max-w-3xl gap-6 sm:grid-cols-2">
      {fields.map((f) => (
        <EditField key={f.key} p={p} f={f} reload={reload} />
      ))}
    </div>
  )
}

/** A field with a pencil: it becomes editable, with Cancel and Save. */
function EditField({
  p,
  f,
  reload,
  copy,
  text,
  roles,
  stores,
}: {
  p: PersonPageData
  f: PersonField
  reload: () => void
  copy?: boolean
  /** What is read, when it is not the value itself. */
  text?: string
  roles?: { id: string; name: string }[]
  stores?: { id: string; name: string }[]
}) {
  const value = valueOf(p, f)
  const [draft, setDraft] = useState<string>()
  const [saved, setSaved] = useState(false)
  const { send, busy, dialog } = useAccessChange(() => {
    setDraft(undefined)
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
    reload()
  }, "save_people")
  const name = fieldName(f)
  const id = "field-" + f.key
  const read = text ?? shown(f, value, { roles: [], stores: [] })
  return (
    <div className="flex flex-col gap-1">
      <span className="text-muted-foreground" id={id + "-label"}>
        {name}
      </span>
      {draft === undefined ? (
        <div className="flex min-h-8 items-center gap-2">
          <span className="flex-1 break-words">
            {read || t("common.nothing")}
          </span>
          {copy && value && (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`${t("invite.copy")}: ${name}`}
              onClick={() => void navigator.clipboard.writeText(value)}
            >
              <Copy />
            </Button>
          )}
          {saved ? (
            <Check aria-label={t("common.saved")} className="size-4" />
          ) : (
            canChange(p, f) && (
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`${t("common.edit")}: ${name}`}
                onClick={() => setDraft(value)}
              >
                <Pencil />
              </Button>
            )
          )}
        </div>
      ) : (
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            void send({
              changes: [{ member: p.id, fields: toSave([[f, draft]]) }],
            })
          }}
        >
          <FieldInput
            field={f}
            id={id}
            label={name}
            value={draft}
            onChange={setDraft}
            roles={roles}
            stores={stores}
            autoFocus
          />
          {dialog}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setDraft(undefined)}
            >
              {t("common.cancel")}
            </Button>
            <Button type="submit" size="sm" disabled={busy}>
              {t(busy ? "common.saving" : "common.save")}
            </Button>
          </div>
        </form>
      )}
    </div>
  )
}

function TabHeader({ children }: { children?: React.ReactNode }) {
  return <div className="mb-4 flex justify-end gap-2">{children}</div>
}

function Documents({ p }: { p: PersonPageData }) {
  return (
    <>
      <TabHeader>
        {p.can.documents && (
          // The files will live in SharePoint: waiting for Manel's yes on where.
          <Button variant="outline" disabled>
            <Upload />
            {t("person.upload")}
          </Button>
        )}
      </TabHeader>
      <ul className="divide-y">
        <li className="flex items-center gap-2 py-3 text-muted-foreground">
          <FileText className="size-4" />
          {t("person.noDocuments")}
        </li>
      </ul>
    </>
  )
}

function Items({ p, reload }: { p: PersonPageData; reload: () => void }) {
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState<TextKey>()
  const run = async (q: PromiseLike<{ error: { message: string } | null }>) => {
    setError(undefined)
    const { error } = await q
    if (error) return setError(refusal(error.message))
    setAdding(false)
    reload()
  }
  return (
    <>
      <TabHeader>
        {p.can.items && (
          <Button variant="outline" onClick={() => setAdding(true)}>
            <Plus />
            {t("add.addItem")}
          </Button>
        )}
      </TabHeader>
      {error && <FieldError>{t(error)}</FieldError>}
      <ul className="divide-y">
        {(p.items ?? []).map((i) => (
          <li key={i.id} className="flex flex-wrap items-center gap-4 py-3">
            <span
              className={
                "flex-1 " +
                (i.returned ? "text-muted-foreground" : "font-medium")
              }
            >
              {i.name}
            </span>
            <span className="text-muted-foreground">
              {t("items.handed", { date: dateText(i.handed) })}
              {i.returned &&
                ` · ${t("items.returnedOn", { date: dateText(i.returned) })}`}
            </span>
            {i.returned ? (
              <Badge variant="secondary">{t("items.returned")}</Badge>
            ) : (
              p.can.items && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    run(supabase.rpc("return_item", { p_item: i.id }))
                  }
                >
                  {t("items.markReturned")}
                </Button>
              )
            )}
          </li>
        ))}
        {p.items?.length === 0 && (
          <li className="py-3 text-muted-foreground">{t("items.none")}</li>
        )}
      </ul>
      {adding && (
        <AddItem
          onClose={() => setAdding(false)}
          onSave={(name, on) =>
            run(
              supabase.rpc("hand_item", {
                p_member: p.id,
                p_name: name,
                p_on: on,
              })
            )
          }
        />
      )}
    </>
  )
}

function AddItem({
  onClose,
  onSave,
}: {
  onClose: () => void
  onSave: (name: string, on: string) => void
}) {
  const [name, setName] = useState("")
  const [on, setOn] = useState(() => {
    const d = new Date()
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
  })
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent aria-describedby={undefined}>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            if (name.trim() && on) onSave(name, on)
          }}
        >
          <DialogHeader>
            <DialogTitle>{t("add.addItem")}</DialogTitle>
          </DialogHeader>
          <Field>
            <FieldLabel htmlFor="item-name">{t("add.item")}</FieldLabel>
            <Input
              id="item-name"
              maxLength={120}
              autoFocus
              value={name}
              placeholder={t("add.itemExamples")}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="item-on">{t("items.handedOn")}</FieldLabel>
            <Input
              id="item-on"
              type="date"
              value={on}
              onChange={(e) => setOn(e.target.value)}
            />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" disabled={!name.trim() || !on}>
              {t("common.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function Notes({ p, reload }: { p: PersonPageData; reload: () => void }) {
  const [writing, setWriting] = useState(false)
  const [body, setBody] = useState("")
  const [error, setError] = useState<TextKey>()
  const save = async (e: React.SubmitEvent) => {
    e.preventDefault()
    const { error } = await supabase.rpc("add_note", {
      p_member: p.id,
      p_body: body,
    })
    if (error) return setError(refusal(error.message))
    setWriting(false)
    setBody("")
    reload()
  }
  return (
    <>
      <TabHeader>
        <Button variant="outline" onClick={() => setWriting(true)}>
          <Plus />
          {t("notes.add")}
        </Button>
      </TabHeader>
      <ul className="divide-y">
        {(p.notes ?? []).map((n) => (
          <li key={n.id} className="flex flex-wrap gap-4 py-3">
            <span className="flex-1 whitespace-pre-line">{n.body}</span>
            <span className="text-muted-foreground">
              {n.author} · {shortDate(n.at)}
            </span>
          </li>
        ))}
        {p.notes?.length === 0 && (
          <li className="py-3 text-muted-foreground">{t("notes.none")}</li>
        )}
      </ul>
      <Dialog open={writing} onOpenChange={setWriting}>
        <DialogContent aria-describedby={undefined}>
          <form onSubmit={save} className="flex flex-col gap-4">
            <DialogHeader>
              <DialogTitle>{t("notes.add")}</DialogTitle>
            </DialogHeader>
            <Textarea
              aria-label={t("notes.add")}
              maxLength={4000}
              autoFocus
              value={body}
              onChange={(e) => setBody(e.target.value)}
            />
            {error && <FieldError>{t(error)}</FieldError>}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setWriting(false)}
              >
                {t("common.cancel")}
              </Button>
              <Button type="submit" disabled={!body.trim()}>
                {t("common.save")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}

function Row({
  label,
  value,
  children,
}: {
  label: TextKey
  value?: string
  children?: React.ReactNode
}) {
  return (
    <li className="flex flex-wrap items-center gap-4 py-4">
      <span className="w-40 font-medium">{t(label)}</span>
      <span className="flex-1 text-muted-foreground">{value}</span>
      {/* Every button of the list: same width, in one column. */}
      <div className="w-52 *:w-full">{children}</div>
    </li>
  )
}

/** Login and security, of somebody else. Part C turns on the ones disabled. */
function Security({
  p,
  actions,
  reload,
}: {
  p: PersonPageData
  actions: PersonActions
  reload: () => void
}) {
  const [email, setEmail] = useState(false)
  const [pin, setPin] = useState<string>()
  const [error, setError] = useState<TextKey>()
  const admin = p.can.access
  const newPin = async () => {
    setError(undefined)
    const { data, error } = await supabase.rpc("new_pin", { p_member: p.id })
    if (error) return setError(refusal(error.message))
    setPin(String(data))
  }
  return (
    <>
      {error && <FieldError>{t(error)}</FieldError>}
      <ul className="divide-y">
        <Row label="person.field.email" value={p.fields?.email}>
          {p.can.email && (
            <Button variant="outline" onClick={() => setEmail(true)}>
              {t("security.changeEmail")}
            </Button>
          )}
        </Row>
        {p.status !== "active" && p.status !== "deactivated" && (
          <Row
            label="security.invitation"
            value={
              p.invite
                ? `${t("status.invited")} · ${t("invite.expiresOn", { date: shortDate(p.invite.expires) })}`
                : t("status.notInvited")
            }
          >
            {p.can.invite && (
              <Button variant="outline" onClick={() => actions.invite([p])}>
                {t(p.invite ? "security.resend" : "invite.sendOne")}
              </Button>
            )}
          </Row>
        )}
        {admin && !p.only_pin && (
          <Row label="security.password">
            <Button variant="outline" disabled>
              {t("security.forcePassword")}
            </Button>
          </Row>
        )}
        {admin && (
          <Row label="security.pin">
            <Button variant="outline" disabled={!p.can.pin} onClick={newPin}>
              {t("security.newPin")}
            </Button>
          </Row>
        )}
        {admin && (
          <Row label="security.devices">
            <Button variant="outline" disabled>
              {t("security.signOutAll")}
            </Button>
          </Row>
        )}
        {p.can.deactivate && (
          <Row label="security.account">
            <Button variant="outline" disabled>
              {t("person.deactivate")}
            </Button>
          </Row>
        )}
      </ul>
      {email && (
        <EmailDialog
          p={p}
          onClose={() => setEmail(false)}
          onDone={() => {
            setEmail(false)
            reload()
          }}
        />
      )}
      {pin && (
        <Dialog open onOpenChange={() => setPin(undefined)}>
          <DialogContent aria-describedby={undefined}>
            <DialogHeader>
              <DialogTitle>{t("security.pinOf", { name: p.name })}</DialogTitle>
            </DialogHeader>
            <p className="text-2xl font-medium tracking-widest tabular-nums">
              {pin}
            </p>
            <p>{t("invite.pinOnce")}</p>
          </DialogContent>
        </Dialog>
      )}
    </>
  )
}

function EmailDialog({
  p,
  onClose,
  onDone,
}: {
  p: PersonPageData
  onClose: () => void
  onDone: () => void
}) {
  const [value, setValue] = useState(p.fields?.email ?? "")
  const { send, busy, dialog } = useAccessChange(onDone, "save_people")
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent aria-describedby={undefined}>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            void send({ changes: [{ member: p.id, fields: { email: value } }] })
          }}
        >
          <DialogHeader>
            <DialogTitle>{t("security.changeEmail")}</DialogTitle>
          </DialogHeader>
          <Field>
            <FieldLabel htmlFor="new-email">
              {t("person.field.email")}
            </FieldLabel>
            <Input
              id="new-email"
              type="email"
              maxLength={200}
              autoFocus
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
          </Field>
          {dialog}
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

/** On one's own page: only the password and the PIN. */
function Own({ p }: { p: PersonPageData }) {
  const [open, setOpen] = useState<"password" | "pin">()
  const [done, setDone] = useState<"password" | "pin">()
  const close = (what?: "password" | "pin") => {
    setOpen(undefined)
    setDone(what)
  }
  return (
    <>
      <ul className="divide-y">
        {!p.by_pin && (
          <Row
            label="security.password"
            value={done === "password" ? t("common.saved") : undefined}
          >
            <Button variant="outline" onClick={() => setOpen("password")}>
              {t("security.changePassword")}
            </Button>
          </Row>
        )}
        {p.has_pin && (
          <Row
            label="security.pin"
            value={done === "pin" ? t("common.saved") : undefined}
          >
            <Button variant="outline" onClick={() => setOpen("pin")}>
              {t("security.changePin")}
            </Button>
          </Row>
        )}
      </ul>
      <Dialog open={!!open} onOpenChange={(o) => !o && close()}>
        <DialogContent aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>
              {t(
                open === "pin"
                  ? "security.changePin"
                  : "security.changePassword"
              )}
            </DialogTitle>
          </DialogHeader>
          {open === "password" && (
            <PasswordForm onSaved={() => close("password")} />
          )}
          {open === "pin" && <PinForm onSaved={() => close("pin")} />}
        </DialogContent>
      </Dialog>
    </>
  )
}

function PinForm({ onSaved }: { onSaved: () => void }) {
  const access = useAccess()
  const [first, setFirst] = useState("")
  const [second, setSecond] = useState("")
  const [error, setError] = useState<TextKey>()
  const submit = async (e: React.SubmitEvent) => {
    e.preventDefault()
    if (!/^\d{6}$/.test(first)) return setError("pin.invalid")
    if (first !== second) return setError("pin.different")
    const { error } = await supabase.rpc("set_my_pin", {
      p_company: access.company_id,
      p_pin: first,
    })
    if (error) return setError(refusal(error.message))
    onSaved()
  }
  const box = (
    id: string,
    label: TextKey,
    v: string,
    set: (v: string) => void
  ) => (
    <Field>
      <FieldLabel htmlFor={id}>{t(label)}</FieldLabel>
      <Input
        id={id}
        type="password"
        inputMode="numeric"
        autoComplete="off"
        maxLength={6}
        value={v}
        onChange={(e) => set(e.target.value.replace(/\D/g, ""))}
      />
    </Field>
  )
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      {box("pin-new", "pin.new", first, setFirst)}
      {box("pin-repeat", "pin.repeat", second, setSecond)}
      {error && <FieldError>{t(error)}</FieldError>}
      <Button type="submit">{t("common.save")}</Button>
    </form>
  )
}
