import { MoreHorizontal, Plus } from "lucide-react"
import { useCallback, useState } from "react"

import { useAccess } from "@/app/access"
import { LoadFailed, Loading } from "@/components/status"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { locale, t, type TextKey } from "@/i18n"
import { normalize } from "@/lib/contacts"
import { callWorker, supabase } from "@/lib/supabase"
import { useLoad } from "@/lib/use-load"

type Account = {
  person_id: string | null
  member_id: string | null
  name: string
  job_title: string | null
  is_admin: boolean | null
  role_name: string | null
  by_email: boolean
  email: string | null
  active: boolean | null
  is_me: boolean
  has_pin: boolean
  last_sign_in_at: string | null
}
const STATUSES = ["active", "inactive", "none"] as const
const statusOf = (a: Account): (typeof STATUSES)[number] =>
  !a.member_id ? "none" : a.active ? "active" : "inactive"

const when = (iso: string) =>
  new Intl.DateTimeFormat(locale(), {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(iso))

// What the database answers when it refuses.
const REFUSALS: Record<string, TextKey> = {
  forbidden: "error.forbidden",
  name_taken: "accounts.nameTaken",
  invalid_name: "accounts.nameInvalid",
  person_left: "accounts.personLeft",
}
const refusal = (message: string): TextKey => REFUSALS[message] ?? "error.save"

type Opened =
  | { what: "create"; account?: Account }
  | { what: "pin" | "deactivate"; account: Account }

export function AccountsPage() {
  const company = useAccess().company_id
  const load = useCallback(async () => {
    const { data, error } = await supabase.rpc("admin_accounts", {
      p_company: company,
    })
    if (error) throw error
    return data as Account[]
  }, [company])
  const { data, failed, reload } = useLoad(load)
  const [search, setSearch] = useState("")
  const [filter, setFilter] = useState("all")
  const [opened, setOpened] = useState<Opened>()
  const [message, setMessage] = useState<{ text: string; error?: boolean }>()

  const finish = (text: string) => {
    setOpened(undefined)
    setMessage({ text })
    reload()
  }
  const activate = async (a: Account) => {
    const { error } = await supabase.rpc("set_account_active", {
      p_member: a.member_id,
      p_active: true,
    })
    if (error) setMessage({ text: t(refusal(error.message)), error: true })
    else finish(t("accounts.activated", { name: a.name }))
  }

  const wanted = normalize(search)
  const rows = data?.filter(
    (a) =>
      (filter === "all" || statusOf(a) === filter) &&
      normalize([a.name, a.job_title, a.email].join(" ")).includes(wanted)
  )
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-lg font-medium">{t("accounts.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("accounts.hint")}</p>
        </div>
        <Button onClick={() => setOpened({ what: "create" })}>
          <Plus />
          {t("accounts.new")}
        </Button>
      </div>
      {message && (
        <Alert variant={message.error ? "destructive" : "default"}>
          <AlertDescription>{message.text}</AlertDescription>
        </Alert>
      )}
      {failed && <LoadFailed retry={reload} />}
      {!data && !failed && <Loading />}
      {rows && (
        <>
          <div className="flex flex-wrap gap-2">
            <Input
              type="search"
              className="max-w-sm"
              placeholder={t("accounts.search")}
              aria-label={t("accounts.search")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <Select value={filter} onValueChange={setFilter}>
              <SelectTrigger aria-label={t("accounts.filter")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(["all", ...STATUSES] as const).map((s) => (
                  <SelectItem key={s} value={s}>
                    {t(
                      s === "all"
                        ? "accounts.filter.all"
                        : `accounts.status.${s}`
                    )}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("accounts.name")}</TableHead>
                  <TableHead>{t("accounts.job")}</TableHead>
                  <TableHead>{t("accounts.role")}</TableHead>
                  <TableHead>{t("accounts.signIn")}</TableHead>
                  <TableHead>{t("accounts.lastSignIn")}</TableHead>
                  <TableHead>{t("accounts.status")}</TableHead>
                  <TableHead>
                    <span className="sr-only">{t("accounts.actions")}</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7}>{t("accounts.empty")}</TableCell>
                  </TableRow>
                )}
                {rows.map((a) => (
                  <AccountRow
                    key={a.person_id ?? a.member_id}
                    account={a}
                    open={setOpened}
                    activate={activate}
                  />
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}
      <Dialog open={!!opened} onOpenChange={(o) => !o && setOpened(undefined)}>
        {opened?.what === "create" && (
          <CreateDialog account={opened.account} onDone={finish} />
        )}
        {opened?.what === "pin" && (
          <PinDialog account={opened.account} onDone={finish} />
        )}
        {opened?.what === "deactivate" && (
          <DeactivateDialog
            account={opened.account}
            onDone={finish}
            onCancel={() => setOpened(undefined)}
          />
        )}
      </Dialog>
    </>
  )
}

function AccountRow({
  account: a,
  open,
  activate,
}: {
  account: Account
  open: (o: Opened) => void
  activate: (a: Account) => void
}) {
  const status = statusOf(a)
  const nothing = t("accounts.nothing")
  return (
    <TableRow>
      <TableCell className="font-medium">
        {a.name}{" "}
        {a.is_me && <Badge variant="outline">{t("accounts.you")}</Badge>}
      </TableCell>
      <TableCell>{a.job_title || nothing}</TableCell>
      <TableCell>
        {a.is_admin ? t("role.admin") : (a.role_name ?? nothing)}
      </TableCell>
      <TableCell>
        {a.member_id
          ? [
              a.by_email && (a.email ?? t("signIn.tabEmail")),
              (a.has_pin || !a.by_email) &&
                t(a.has_pin ? "accounts.pin" : "accounts.noPin"),
            ]
              .filter(Boolean)
              .join(" · ")
          : nothing}
      </TableCell>
      <TableCell>
        {a.last_sign_in_at
          ? when(a.last_sign_in_at)
          : a.member_id
            ? t("accounts.never")
            : nothing}
      </TableCell>
      <TableCell>
        <Badge
          variant={
            status === "active"
              ? "default"
              : status === "inactive"
                ? "secondary"
                : "outline"
          }
        >
          {t(`accounts.status.${status}`)}
        </Badge>
      </TableCell>
      <TableCell className="text-right">
        {status === "none" ? (
          <Button
            variant="outline"
            size="sm"
            onClick={() => open({ what: "create", account: a })}
          >
            {t("accounts.create")}
          </Button>
        ) : (
          !a.is_me && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t("accounts.actionsFor", { name: a.name })}
                >
                  <MoreHorizontal />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {a.person_id && status === "active" && (
                  <DropdownMenuItem
                    onSelect={() => open({ what: "pin", account: a })}
                  >
                    {t("pin.new")}
                  </DropdownMenuItem>
                )}
                {status === "active" ? (
                  <DropdownMenuItem
                    onSelect={() => open({ what: "deactivate", account: a })}
                  >
                    {t("accounts.deactivate")}
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem onSelect={() => activate(a)}>
                    {t("accounts.activate")}
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )
        )}
      </TableCell>
    </TableRow>
  )
}

/** What is wrong with a PIN, if anything. */
function pinProblem(first: string, second: string): TextKey | undefined {
  if (!/^\d{6}$/.test(first) || /^(.)\1{5}$/.test(first) || first === "123456")
    return "pin.invalid"
  return first === second ? undefined : "pin.different"
}

function PinFields(p: {
  first: string
  second: string
  setFirst: (v: string) => void
  setSecond: (v: string) => void
}) {
  const input = (
    id: string,
    label: TextKey,
    value: string,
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
        required
        value={value}
        onChange={(e) => set(e.target.value.replace(/\D/g, ""))}
      />
    </Field>
  )
  return (
    <>
      {input("pin1", "pin.label", p.first, p.setFirst)}
      {input("pin2", "pin.repeat", p.second, p.setSecond)}
    </>
  )
}

function PinDialog({
  account,
  onDone,
}: {
  account: Account
  onDone: (text: string) => void
}) {
  const [first, setFirst] = useState("")
  const [second, setSecond] = useState("")
  const [error, setError] = useState<TextKey>()
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.SubmitEvent) => {
    e.preventDefault()
    const problem = pinProblem(first, second)
    setError(problem)
    if (problem) return
    setBusy(true)
    const { error } = await supabase.rpc("set_store_pin", {
      p_person: account.person_id,
      p_pin: first,
    })
    setBusy(false)
    if (error) setError(refusal(error.message))
    else onDone(t("accounts.pinSaved", { name: account.name }))
  }
  return (
    <DialogContent aria-describedby={undefined}>
      <form onSubmit={submit} className="contents">
        <DialogHeader>
          <DialogTitle>{t("pin.for", { name: account.name })}</DialogTitle>
        </DialogHeader>
        <FieldGroup>
          <PinFields {...{ first, second, setFirst, setSecond }} />
          {error && <FieldError>{t(error)}</FieldError>}
        </FieldGroup>
        <DialogFooter>
          <Button type="submit" disabled={busy}>
            {t(busy ? "common.saving" : "common.save")}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  )
}

function DeactivateDialog({
  account,
  onDone,
  onCancel,
}: {
  account: Account
  onDone: (text: string) => void
  onCancel: () => void
}) {
  const [error, setError] = useState<TextKey>()
  const [busy, setBusy] = useState(false)
  const confirm = async () => {
    setBusy(true)
    const { error } = await supabase.rpc("set_account_active", {
      p_member: account.member_id,
      p_active: false,
    })
    setBusy(false)
    if (error) setError(refusal(error.message))
    else onDone(t("accounts.deactivated", { name: account.name }))
  }
  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>
          {t("accounts.deactivateTitle", { name: account.name })}
        </DialogTitle>
        <DialogDescription>{t("accounts.deactivateHint")}</DialogDescription>
      </DialogHeader>
      {error && <FieldError>{t(error)}</FieldError>}
      <DialogFooter>
        <Button variant="outline" onClick={onCancel}>
          {t("common.cancel")}
        </Button>
        <Button variant="destructive" disabled={busy} onClick={confirm}>
          {t("accounts.deactivate")}
        </Button>
      </DialogFooter>
    </DialogContent>
  )
}

/** Staff with a PIN, or a manager invited by email. With an account: someone already in the team. */
function CreateDialog({
  account,
  onDone,
}: {
  account?: Account
  onDone: (text: string) => void
}) {
  const company = useAccess().company_id
  const [kind, setKind] = useState("pin")
  const [name, setName] = useState(account?.name ?? "")
  const [job, setJob] = useState("")
  const [email, setEmail] = useState("")
  const [first, setFirst] = useState("")
  const [second, setSecond] = useState("")
  const [error, setError] = useState<TextKey>()
  const [busy, setBusy] = useState(false)

  const createStaff = async () => {
    const { error } = await supabase.rpc("create_staff_account", {
      p_company: company,
      p_person: account?.person_id ?? null,
      p_name: name.trim(),
      p_job: job.trim(),
      p_pin: first,
    })
    if (error) setError(refusal(error.message))
    else onDone(t("accounts.created", { name: name.trim() }))
  }
  const inviteManager = async () => {
    const { data } = await supabase.auth.getSession()
    const r = await callWorker(
      "/invite",
      {
        company_id: company,
        person_id: account?.person_id ?? undefined,
        name: name.trim(),
        email: email.trim(),
      },
      data.session?.access_token
    )
    if (!r.ok)
      setError(
        r.error === "email_limit"
          ? "invite.limit"
          : r.error === "forbidden"
            ? "error.forbidden"
            : "invite.failed"
      )
    else
      onDone(
        t(r.data.existing ? "invite.existing" : "invite.done", {
          name: name.trim(),
        })
      )
  }
  const submit = async (e: React.SubmitEvent) => {
    e.preventDefault()
    const problem = !name.trim()
      ? "accounts.nameInvalid"
      : kind === "pin"
        ? pinProblem(first, second)
        : undefined
    setError(problem)
    if (problem) return
    setBusy(true)
    await (kind === "pin" ? createStaff() : inviteManager())
    setBusy(false)
  }
  const text = (
    id: string,
    label: TextKey,
    value: string,
    set: (v: string) => void,
    rest: React.ComponentProps<"input"> = {}
  ) => (
    <Field>
      <FieldLabel htmlFor={id}>{t(label)}</FieldLabel>
      <Input
        id={id}
        maxLength={80}
        autoComplete="off"
        value={value}
        onChange={(e) => set(e.target.value)}
        {...rest}
      />
    </Field>
  )
  const nameField = !account && text("name", "accounts.name", name, setName)
  return (
    <DialogContent aria-describedby={undefined}>
      <form onSubmit={submit} className="contents">
        <DialogHeader>
          <DialogTitle>
            {account
              ? t("accounts.createFor", { name: account.name })
              : t("accounts.new")}
          </DialogTitle>
        </DialogHeader>
        <Tabs
          value={kind}
          onValueChange={(k) => (setKind(k), setError(undefined))}
        >
          <TabsList>
            <TabsTrigger value="pin">{t("accounts.withPin")}</TabsTrigger>
            <TabsTrigger value="email">{t("accounts.withEmail")}</TabsTrigger>
          </TabsList>
          <TabsContent value="pin">
            <FieldGroup>
              {nameField}
              {!account && text("job", "accounts.job", job, setJob)}
              <PinFields {...{ first, second, setFirst, setSecond }} />
            </FieldGroup>
          </TabsContent>
          <TabsContent value="email">
            <FieldGroup>
              {nameField}
              {text("email", "signIn.email", email, setEmail, {
                type: "email",
                required: true,
                maxLength: 200,
              })}
              <p className="text-sm text-muted-foreground">
                {t("invite.hint")}
              </p>
            </FieldGroup>
          </TabsContent>
        </Tabs>
        {error && <FieldError>{t(error)}</FieldError>}
        <DialogFooter>
          <Button type="submit" disabled={busy}>
            {t(
              busy
                ? "common.saving"
                : kind === "pin"
                  ? "accounts.create"
                  : "invite.send"
            )}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  )
}
