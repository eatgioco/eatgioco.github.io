import { X } from "lucide-react"
import { useState } from "react"

import { useAccess } from "@/app/access"
import { CustomInput } from "@/components/custom-input"
import type { Invite } from "@/components/invite-link"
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
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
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
const WHO_FILLS = ["person", "me", "later"] as const
const WAYS = ["email", "whatsapp", "none"] as const
type Way = (typeof WAYS)[number]

// The fields of the HR details and of the agreement come with their own part.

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
  const [allStores, setAllStores] = useState(false)
  const [stores, setStores] = useState<string[]>([])
  const [exceptions, setExceptions] = useState<Grants>({})
  const [hrBy, setHrBy] = useState<string>("later")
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

  // The invitation goes where there is a contact.
  const possible = (w: Way) =>
    w === "none" || !!(w === "email" ? form.email : form.phone).trim()
  const way: Way =
    picked && possible(picked)
      ? picked
      : possible("email") || !possible("whatsapp")
        ? "email"
        : "whatsapp"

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
    setAllStores(m.all_stores && data.all_stores)
    setStores(m.stores)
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
    if (!allStores && stores.length === 0)
      return stop("general", "add.needsStore")
    if (data.custom_fields.some((f) => f.required && !custom[f.id]?.trim()))
      return stop("custom", "common.required")
    setError(undefined)
    setBusy(true)
    const { data: added, error } = await supabase.rpc("add_person", {
      p_company: access.company_id,
      p: {
        ...form,
        role: roleId,
        all_stores: allStores,
        stores: allStores ? [] : stores,
        exceptions: real,
        hr_by: hrBy,
        items: items.filter((i) => i.trim()),
        custom,
        invite: way !== "none",
      },
    })
    setBusy(false)
    if (error) {
      const why = refusal(error.message)
      return why.startsWith("add.") ? stop("general", why) : setError(why)
    }
    onAdded(added.token ? added : undefined)
  }

  const text = (
    key: keyof typeof form,
    label: TextKey,
    { type = "text", required = false, max = 80 } = {}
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
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
      />
    </Field>
  )
  const check = (
    id: string,
    label: string,
    on: boolean,
    set: (on: boolean) => void
  ) => (
    <Field orientation="horizontal" key={id}>
      <Checkbox id={id} checked={on} onCheckedChange={(v) => set(v === true)} />
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
    </Field>
  )

  const body: Record<Section, () => React.ReactNode> = {
    general: () => (
      <FieldGroup>
        <div className="grid gap-4 sm:grid-cols-2">
          {text("first_name", "add.first", { required: true })}
          {text("last_name", "add.last", { required: true })}
          {text("email", "add.email", { type: "email", max: 200 })}
          {text("phone", "add.phone", {
            type: "tel",
            required: !form.email.trim(),
            max: 25,
          })}
        </div>
        {others.length > 0 && (
          <Field>
            <FieldLabel htmlFor="add-copy">{t("add.copy")}</FieldLabel>
            <Select value={copied} onValueChange={copy}>
              <SelectTrigger id="add-copy">
                <SelectValue placeholder={t("person.choose")} />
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
        )}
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
        <section className="flex flex-col gap-3">
          <h3 className="text-sm font-medium">{t("person.stores")} *</h3>
          {data.all_stores &&
            check(
              "add-all-stores",
              t("person.allStores"),
              allStores,
              setAllStores
            )}
          {!allStores &&
            data.stores.map((s) =>
              check("add-store-" + s.id, s.name, stores.includes(s.id), (on) =>
                setStores(
                  on ? [...stores, s.id] : stores.filter((x) => x !== s.id)
                )
              )
            )}
        </section>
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
        {text("start", "add.start", { type: "date" })}
      </FieldGroup>
    ),
    hr: () => (
      <Choice
        heading="add.whoFills"
        value={hrBy}
        onChange={setHrBy}
        options={WHO_FILLS.map((w) => ({ id: w, name: `add.hr.${w}` }))}
      />
    ),
    agreement: () => null,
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
          {t("add.addItem")}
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
        heading="add.access"
        hidden
        value={way}
        onChange={(w) => setPicked(w as Way)}
        options={WAYS.map((w) => ({
          id: w,
          name: `add.access.${w}`,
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
        className="flex h-[min(44rem,calc(100svh-2rem))] flex-col sm:max-w-5xl"
        onInteractOutside={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>{t("people.add")}</DialogTitle>
        </DialogHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-4 sm:flex-row sm:gap-8">
          <nav
            aria-label={t("add.sections")}
            className="flex shrink-0 gap-1 overflow-x-auto sm:w-56 sm:flex-col"
          >
            {sections.map((s) => (
              <Button
                key={s}
                variant={s === section ? "secondary" : "ghost"}
                className="justify-start"
                aria-current={s === section ? "step" : undefined}
                onClick={() => setSection(s)}
              >
                {t(NAME[s])}
              </Button>
            ))}
          </nav>
          <div
            key={section}
            className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-1 sm:pr-4"
          >
            <h2 className="text-sm font-medium">{t(NAME[section])}</h2>
            {error && <FieldError>{t(error)}</FieldError>}
            {body[section]()}
          </div>
        </div>
        <DialogFooter className="flex-row items-center justify-between sm:justify-between">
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
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function Choice({
  heading,
  hidden,
  value,
  onChange,
  options,
}: {
  heading: TextKey
  hidden?: boolean
  value: string
  onChange: (v: string) => void
  options: { id: string; name: TextKey; disabled?: boolean }[]
}) {
  return (
    <div className="flex flex-col gap-3">
      {!hidden && <h3 className="text-sm font-medium">{t(heading)}</h3>}
      <RadioGroup
        value={value}
        onValueChange={onChange}
        aria-label={t(heading)}
      >
        {options.map((o) => (
          <Field orientation="horizontal" key={o.id}>
            <RadioGroupItem
              value={o.id}
              id={"choice-" + o.id}
              disabled={o.disabled}
            />
            <FieldLabel htmlFor={"choice-" + o.id}>{t(o.name)}</FieldLabel>
          </Field>
        ))}
      </RadioGroup>
    </div>
  )
}
