import {
  Clock,
  Mail,
  MessageCircle,
  Plus,
  X,
  type LucideIcon,
} from "lucide-react"
import { useState } from "react"

import { useAccess } from "@/app/access"
import { CustomInput } from "@/components/custom-input"
import { FieldInput } from "@/components/field-input"
import type { Invite } from "@/components/invite-link"
import { StoresInput } from "@/components/stores-input"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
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
  refusal,
  setGrant,
  valueName,
  type Grants,
  type Overview,
  type Value,
} from "@/lib/permissions"
import {
  ALL_STORES,
  fieldName,
  fieldsOf,
  storeIds,
  type PersonField,
} from "@/lib/person"
import { supabase } from "@/lib/supabase"

const SECTIONS = [
  "general",
  "hr",
  "agreement",
  "items",
  "custom",
  "access",
] as const
type Section = (typeof SECTIONS)[number]
const NAME: Record<Section, TextKey> = {
  general: "add.general",
  hr: "add.hr",
  agreement: "add.agreement",
  items: "add.items",
  custom: "fields.title",
  access: "add.access",
}
const isHr = (key: string) => fieldsOf("hr").some((f) => f.key === key)
const isAgreement = (key: string) =>
  fieldsOf("agreement").some((f) => f.key === key)
const SUBTITLE: Record<Section, TextKey> = {
  general: "add.general.hint",
  hr: "add.optional",
  agreement: "add.optional",
  items: "add.optional",
  custom: "add.optional",
  access: "add.access.hint",
}
/** Two columns. */
const TWO = "grid gap-x-6 gap-y-5 sm:grid-cols-2"
const WHO_FILLS = ["person", "me", "later"] as const
const WAYS = ["email", "whatsapp", "none"] as const
type Way = (typeof WAYS)[number]

const ICON = { email: Mail, whatsapp: MessageCircle, none: Clock }

export function AddPerson({
  data,
  onClose,
  onAdded,
}: {
  data: Overview
  onClose: () => void
  onAdded: (invite?: Invite) => void
}) {
  const access = useAccess()
  const [section, setSection] = useState<Section>("general")
  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    start: "",
  })
  const [copied, setCopied] = useState("")
  const [roleId, setRoleId] = useState("")
  const [stores, setStores] = useState("")
  const [exceptions, setExceptions] = useState<Grants>({})
  const [hrBy, setHrBy] = useState<string>("later")
  const [details, setDetails] = useState<Record<string, string>>({})
  const [items, setItems] = useState<string[]>([])
  const [custom, setCustom] = useState<Record<string, string>>({})
  const [picked, setPicked] = useState<Way>()
  const [error, setError] = useState<TextKey>()
  const [busy, setBusy] = useState(false)

  const sections = SECTIONS.filter(
    (s) => s !== "custom" || data.custom_fields.length > 0
  )
  const at = sections.indexOf(section)
  const roles = data.roles.filter((r) => r.can_give)
  const role = roles.find((r) => r.id === roleId)
  const others = data.members.filter(
    (m) => !m.external && !m.is_admin && roles.some((r) => r.id === m.role_id)
  )

  // The invitation goes where there is a contact; with none, not yet.
  const possible = (w: Way) =>
    w === "none" || !!(w === "email" ? form.email : form.phone).trim()
  const way: Way =
    picked && possible(picked)
      ? picked
      : possible("email")
        ? "email"
        : possible("whatsapp")
          ? "whatsapp"
          : "none"

  // Only what differs from the role, and is possible in it.
  const ofRole = (key: string): Value => role?.grants?.[key] ?? ""
  const choices = (key: string): Value[] => {
    const p = data.catalog.find((x) => x.key === key)
    return !p || p.admin_only ? [] : ["", ...choicesIn(p, role)]
  }
  const real = Object.fromEntries(
    Object.entries(exceptions).filter(
      ([k, v]) => v !== ofRole(k) && choices(k).includes(v)
    )
  )
  const setException = (key: string, v: Value) => {
    const all: Grants = {}
    for (const p of data.catalog) all[p.key] = real[p.key] ?? ofRole(p.key)
    setExceptions(setGrant(all, data.catalog, key, v))
  }

  const copy = (id: string) => {
    const m = others.find((x) => x.id === id)
    if (!m) return
    setCopied(id)
    setRoleId(m.role_id ?? "")
    setStores(
      m.all_stores && data.all_stores
        ? ALL_STORES
        : m.stores
            .filter((id) => data.stores.some((s) => s.id === id))
            .join(",")
    )
    setExceptions(m.exceptions ?? {})
  }

  const stop = (where: Section, what: TextKey) => {
    setSection(where)
    setError(what)
  }
  const submit = async () => {
    if (!form.first_name.trim() || !form.last_name.trim())
      return stop("general", "add.needsName")
    if (!form.email.trim() && !form.phone.trim())
      return stop("general", "add.needsContact")
    if (!role) return stop("general", "person.chooseRole")
    if (!stores) return stop("general", "add.needsStore")
    if (data.custom_fields.some((f) => f.required && !custom[f.id]?.trim()))
      return stop("custom", "common.required")
    setError(undefined)
    setBusy(true)
    const { data: added, error } = await supabase.rpc("add_person", {
      p_company: access.company_id,
      p: {
        ...form,
        role: roleId,
        all_stores: stores === ALL_STORES,
        stores: storeIds(stores),
        exceptions: real,
        hr_by: hrBy,
        details: Object.fromEntries(
          Object.entries(details).filter(
            ([k, v]) => v.trim() && (hrBy === "me" || !isHr(k))
          )
        ),
        items: items.filter((i) => i.trim()),
        custom,
        invite: way !== "none",
      },
    })
    setBusy(false)
    if (error) {
      const why = refusal(error.message)
      const key = error.message.replace("invalid_", "")
      return stop(
        isHr(key)
          ? "hr"
          : isAgreement(key)
            ? "agreement"
            : why.startsWith("add.")
              ? "general"
              : section,
        why
      )
    }
    onAdded(added.token ? added : undefined)
  }

  const text = (
    key: keyof typeof form,
    label: TextKey,
    {
      type = "text",
      required = false,
      max = 80,
      placeholder = undefined as TextKey | undefined,
    } = {}
  ) => (
    <Field>
      <FieldLabel htmlFor={"add-" + key}>
        {t(label)}
        {required && " *"}
      </FieldLabel>
      <Input
        id={"add-" + key}
        type={type}
        autoComplete="off"
        maxLength={max}
        placeholder={placeholder && t(placeholder)}
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
      />
    </Field>
  )
  const detail = (f: PersonField) => (
    <Field key={f.key}>
      <FieldLabel htmlFor={"add-" + f.key}>{fieldName(f)}</FieldLabel>
      <FieldInput
        field={f}
        id={"add-" + f.key}
        value={details[f.key] ?? ""}
        onChange={(v) => setDetails((d) => ({ ...d, [f.key]: v }))}
      />
    </Field>
  )

  const body: Record<Section, () => React.ReactNode> = {
    general: () => (
      <FieldGroup>
        <div className={TWO}>
          {text("first_name", "add.first", { required: true })}
          {text("last_name", "add.last", { required: true })}
          {text("email", "add.email", { type: "email", max: 200 })}
          {text("phone", "add.phone", {
            type: "tel",
            max: 25,
            placeholder: "add.phonePlaceholder",
          })}
        </div>
        <Field>
          <FieldLabel htmlFor="add-copy">{t("add.copy")}</FieldLabel>
          <Select
            value={copied}
            onValueChange={copy}
            disabled={others.length === 0}
          >
            <SelectTrigger id="add-copy">
              <SelectValue placeholder={t("add.choosePerson")} />
            </SelectTrigger>
            <SelectContent>
              {others.map((m) => (
                <SelectItem key={m.id} value={m.id}>
                  {m.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <div className={TWO}>
          <Field>
            <FieldLabel htmlFor="add-role">{t("person.role")} *</FieldLabel>
            <Select value={roleId} onValueChange={setRoleId}>
              <SelectTrigger id="add-role">
                <SelectValue placeholder={t("person.chooseRole")} />
              </SelectTrigger>
              <SelectContent>
                {roles.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field>
            <FieldLabel htmlFor="add-stores">{t("person.stores")} *</FieldLabel>
            <StoresInput
              id="add-stores"
              label={t("person.stores")}
              value={stores}
              onChange={setStores}
              stores={data.stores}
              all={data.all_stores}
            />
          </Field>
        </div>
        {Object.keys(real).length > 0 && (
          <section className="flex flex-col gap-3">
            <h3 className="text-sm font-medium">{t("person.exceptions")}</h3>
            {Object.keys(real).map((key) => {
              const name = t(permissionName(key))
              return (
                <div key={key} className="flex flex-wrap items-center gap-2">
                  <span className="flex-1 text-sm">{name}</span>
                  <Select
                    value={real[key] || "off"}
                    onValueChange={(v) =>
                      setException(key, v === "off" ? "" : (v as Value))
                    }
                  >
                    <SelectTrigger aria-label={name}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {choices(key)
                        .filter((v) => v !== ofRole(key))
                        .map((v) => (
                          <SelectItem key={v} value={v || "off"}>
                            {t(valueName(v, role))}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                  <Button
                    variant="outline"
                    size="sm"
                    aria-label={`${t("person.reset")}: ${name}`}
                    onClick={() => setException(key, ofRole(key))}
                  >
                    {t("person.reset")}
                  </Button>
                </div>
              )
            })}
          </section>
        )}
        <div className={TWO}>
          {text("start", "add.start", { type: "date" })}
        </div>
      </FieldGroup>
    ),
    hr: () => (
      <FieldGroup>
        <Field>
          <FieldLabel>{t("add.whoFills")}</FieldLabel>
          <Choice
            name={t("add.whoFills")}
            value={hrBy}
            onChange={setHrBy}
            options={WHO_FILLS.map((w) => ({ id: w, name: `add.hr.${w}` }))}
          />
        </Field>
        {hrBy === "me" && (
          <div className={TWO}>{fieldsOf("hr").map(detail)}</div>
        )}
      </FieldGroup>
    ),
    agreement: () => (
      <FieldGroup>
        <div className={TWO}>{fieldsOf("agreement").map(detail)}</div>
      </FieldGroup>
    ),
    items: () => (
      <FieldGroup>
        {items.map((item, n) => (
          <div key={n} className="flex items-center gap-2">
            <Input
              aria-label={`${t("add.item")} ${n + 1}`}
              placeholder={t("add.item")}
              maxLength={120}
              autoFocus={item === ""}
              value={item}
              onChange={(e) =>
                setItems(items.map((x, i) => (i === n ? e.target.value : x)))
              }
            />
            <Button
              variant="ghost"
              size="icon"
              aria-label={`${t("add.removeItem")}: ${item || n + 1}`}
              onClick={() => setItems(items.filter((_, i) => i !== n))}
            >
              <X />
            </Button>
          </div>
        ))}
        <Button
          variant="outline"
          className="self-start"
          onClick={() => setItems([...items, ""])}
        >
          <Plus />
          {t("add.addItemHint")}
        </Button>
      </FieldGroup>
    ),
    custom: () => (
      <FieldGroup>
        {data.custom_fields.map((f) => (
          <CustomInput
            key={f.id}
            field={f}
            value={custom[f.id] ?? ""}
            onChange={(v) => setCustom({ ...custom, [f.id]: v })}
          />
        ))}
      </FieldGroup>
    ),
    access: () => (
      <Choice
        name={t("add.access")}
        stacked
        value={way}
        onChange={(w) => setPicked(w as Way)}
        options={WAYS.map((w) => ({
          id: w,
          name: `add.access.${w}`,
          icon: ICON[w],
          disabled: !possible(w),
        }))}
      />
    ),
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        aria-describedby={undefined}
        // Always the same size: a longer section scrolls inside.
        className="flex h-[min(46rem,calc(100svh-2rem))] flex-col gap-0 overflow-hidden p-0 sm:max-w-[min(72rem,calc(100%-2rem))] sm:flex-row"
        onInteractOutside={(e) => e.preventDefault()}
      >
        <div className="flex shrink-0 flex-col gap-4 p-4 sm:w-72 sm:gap-6 sm:border-r sm:p-6">
          <DialogTitle className="text-xl">{t("people.add")}</DialogTitle>
          <nav
            aria-label={t("add.sections")}
            className="flex gap-1 overflow-x-auto sm:flex-col"
          >
            {sections.map((s, n) => (
              <Button
                key={s}
                variant={s === section ? "secondary" : "ghost"}
                className="h-10 justify-start gap-3"
                aria-current={s === section ? "step" : undefined}
                aria-label={t(NAME[s])}
                onClick={() => setSection(s)}
              >
                <Badge variant={s === section ? "default" : "outline"}>
                  {n + 1}
                </Badge>
                {t(NAME[s])}
              </Button>
            ))}
          </nav>
        </div>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <div
            key={section}
            className="flex min-h-0 flex-1 flex-col gap-8 overflow-y-auto p-4 sm:p-8"
          >
            <header className="flex flex-col gap-1">
              <h2 className="text-xl font-semibold">{t(NAME[section])}</h2>
              <p className="text-muted-foreground">
                {t(
                  section === "custom" &&
                    data.custom_fields.some((f) => f.required)
                    ? "add.general.hint"
                    : SUBTITLE[section]
                )}
              </p>
            </header>
            {error && <FieldError>{t(error)}</FieldError>}
            {body[section]()}
          </div>
          <footer className="flex items-center justify-between gap-2 border-t p-4 sm:px-8">
            <div className="flex gap-2">
              <Button
                variant="outline"
                disabled={at === 0}
                onClick={() => setSection(sections[at - 1])}
              >
                {t("add.back")}
              </Button>
              <Button
                variant="outline"
                disabled={at === sections.length - 1}
                onClick={() => setSection(sections[at + 1])}
              >
                {t("add.next")}
              </Button>
            </div>
            <Button disabled={busy} onClick={submit}>
              {t(
                busy
                  ? "common.saving"
                  : way === "none"
                    ? "people.add"
                    : "add.invite"
              )}
            </Button>
          </footer>
        </div>
      </DialogContent>
    </Dialog>
  )
}

/** One of a few, as buttons. */
function Choice({
  name,
  stacked,
  value,
  onChange,
  options,
}: {
  name: string
  stacked?: boolean
  value: string
  onChange: (v: string) => void
  options: {
    id: string
    name: TextKey
    icon?: LucideIcon
    disabled?: boolean
  }[]
}) {
  return (
    <div
      role="group"
      aria-label={name}
      className={
        stacked ? "flex max-w-md flex-col gap-3" : "grid gap-3 sm:grid-cols-3"
      }
    >
      {options.map((o) => (
        <Button
          key={o.id}
          variant={o.id === value ? "secondary" : "outline"}
          aria-pressed={o.id === value}
          disabled={o.disabled}
          className={
            "h-auto min-h-10 whitespace-normal aria-pressed:ring-2 aria-pressed:ring-ring " +
            (stacked ? "justify-start" : "")
          }
          onClick={() => onChange(o.id)}
        >
          {o.icon && <o.icon />}
          {t(o.name)}
        </Button>
      ))}
    </div>
  )
}
