import { useCallback, useState } from "react"

import { useAccess } from "@/app/access"
import { LoadFailed, Loading } from "@/components/status"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { t, type TextKey } from "@/i18n"
import { callWorker, supabase } from "@/lib/supabase"
import { useLoad } from "@/lib/use-load"

type Person = {
  person_id: string
  name: string
  job_title: string | null
  has_pin: boolean
  role: "admin" | "owner" | "manager" | "staff" | null
  email: string | null
}

export function AccessPage() {
  const access = useAccess()
  const company = access.company_id
  const load = useCallback(async () => {
    const { data, error } = await supabase.rpc("access_list", {
      p_company: company,
    })
    if (error) throw error
    return data as Person[]
  }, [company])
  const { data, failed, reload } = useLoad(load)
  const [pinFor, setPinFor] = useState<Person>()
  const [inviting, setInviting] = useState<Person>()
  const [done, setDone] = useState<string>()

  return (
    <>
      <h1 className="text-lg font-medium">{t("access.title")}</h1>
      {failed && <LoadFailed retry={reload} />}
      {done && (
        <Alert>
          <AlertDescription>{done}</AlertDescription>
        </Alert>
      )}
      {!data && !failed && <Loading />}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data?.map((p) => {
          const usesEmail = p.role !== null && p.role !== "staff"
          return (
            <Card key={p.person_id}>
              <CardHeader>
                <CardTitle>{p.name}</CardTitle>
                <CardDescription>{p.email ?? p.job_title}</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap items-center gap-2">
                {p.role && <Badge>{t(`role.${p.role}`)}</Badge>}
                {!usesEmail && (
                  <>
                    <Badge variant="outline">
                      {t(p.has_pin ? "access.hasPin" : "access.noPin")}
                    </Badge>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPinFor(p)}
                    >
                      {t(p.has_pin ? "access.newPin" : "access.setPin")}
                    </Button>
                  </>
                )}
                {access.role === "admin" && !p.role && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setInviting(p)}
                  >
                    {t("access.invite")}
                  </Button>
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>
      <Dialog open={!!pinFor} onOpenChange={(o) => !o && setPinFor(undefined)}>
        {pinFor && (
          <PinDialog
            person={pinFor}
            onDone={() => (setPinFor(undefined), reload())}
          />
        )}
      </Dialog>
      <Dialog
        open={!!inviting}
        onOpenChange={(o) => !o && setInviting(undefined)}
      >
        {inviting && (
          <InviteDialog
            person={inviting}
            company={company}
            onDone={(text) => (setInviting(undefined), setDone(text), reload())}
          />
        )}
      </Dialog>
    </>
  )
}

function PinDialog({ person, onDone }: { person: Person; onDone: () => void }) {
  const [first, setFirst] = useState("")
  const [second, setSecond] = useState("")
  const [error, setError] = useState<TextKey>()
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.SubmitEvent) => {
    e.preventDefault()
    if (
      !/^\d{6}$/.test(first) ||
      /^(.)\1{5}$/.test(first) ||
      first === "123456"
    )
      return setError("access.pinInvalid")
    if (first !== second) return setError("access.pinDifferent")
    setBusy(true)
    const { error } = await supabase.rpc("set_store_pin", {
      p_person: person.person_id,
      p_pin: first,
    })
    setBusy(false)
    if (error) setError("error.save")
    else onDone()
  }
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
    <DialogContent aria-describedby={undefined}>
      <form onSubmit={submit} className="contents">
        <DialogHeader>
          <DialogTitle>{t("access.pinFor", { name: person.name })}</DialogTitle>
        </DialogHeader>
        <FieldGroup>
          {input("pin1", "access.pin", first, setFirst)}
          {input("pin2", "access.pinRepeat", second, setSecond)}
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

function InviteDialog({
  person,
  company,
  onDone,
}: {
  person: Person
  company: string
  onDone: (text: string) => void
}) {
  const [email, setEmail] = useState("")
  const [error, setError] = useState<TextKey>()
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.SubmitEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(undefined)
    const { data } = await supabase.auth.getSession()
    const r = await callWorker(
      "/invite",
      {
        company_id: company,
        person_id: person.person_id,
        name: person.name,
        email: email.trim(),
      },
      data.session?.access_token
    )
    setBusy(false)
    if (!r.ok)
      return setError(
        r.error === "email_limit"
          ? "access.inviteLimit"
          : r.error === "forbidden"
            ? "error.forbidden"
            : "access.inviteFailed"
      )
    onDone(
      t(r.data.existing ? "access.inviteExisting" : "access.inviteDone", {
        name: person.name,
      })
    )
  }
  return (
    <DialogContent>
      <form onSubmit={submit} className="contents">
        <DialogHeader>
          <DialogTitle>
            {t("access.inviteFor", { name: person.name })}
          </DialogTitle>
          <DialogDescription>{t("access.inviteHint")}</DialogDescription>
        </DialogHeader>
        <Field>
          <FieldLabel htmlFor="invite">{t("signIn.email")}</FieldLabel>
          <Input
            id="invite"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          {error && <FieldError>{t(error)}</FieldError>}
        </Field>
        <DialogFooter>
          <Button type="submit" disabled={busy}>
            {t("access.inviteSend")}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  )
}
