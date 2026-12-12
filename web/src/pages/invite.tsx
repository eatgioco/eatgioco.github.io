import { useEffect, useState } from "react"
import { useNavigate } from "react-router"

import { useAccessState } from "@/app/access"
import { FieldInput } from "@/components/field-input"
import { LoadFailed, Loading } from "@/components/status"
import { Button } from "@/components/button"
import { EntryCard } from "@/components/entry-card"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import routes from "@/config/routes.json"
import { setLanguage, t, type TextKey } from "@/i18n"
import { refusal } from "@/lib/permissions"
import { fieldName, fieldsOf } from "@/lib/person"
import {
  callWorker,
  signInWithPassword,
  startSession,
  supabase,
} from "@/lib/supabase"
import { PasswordForm } from "@/components/password-form"

type Invitation = {
  name: string
  email: string | null
  company: string
  language: string
  /** The person fills in their HR details here. */
  hr: boolean
  has_account: boolean
}
type Step = "hr" | "accept" | "pin"

// Outside the page: signing in may draw every page again, and the PIN is seen only once.
type Accepted = {
  token: string
  pin: string
  session: boolean
  invitation: Invitation
  /** Nothing left to fill in. */
  done: boolean
}
let accepted: Accepted | undefined
let accepting: Promise<unknown> | undefined

/** Where the link of an invitation lands: /invite#code */
export function InvitePage() {
  const go = useNavigate()
  const { retry } = useAccessState()
  const [token] = useState(() => location.hash.slice(1))
  const start = accepted?.token === token ? accepted : undefined
  const [invitation, setInvitation] = useState<
    Invitation | "invalid" | undefined
  >(start?.invitation)
  const [failed, setFailed] = useState(false)
  const [step, setStep] = useState<Step>(start?.done ? "pin" : "hr")
  const [details, setDetails] = useState<Record<string, string>>({})
  const [wrong, setWrong] = useState<TextKey>()
  const [turn, setTurn] = useState(0)

  useEffect(() => {
    if (accepted?.token === token) return
    let alive = true
    void (async () => {
      await accepting
      if (!alive) return
      if (accepted?.token === token) {
        setInvitation(accepted.invitation)
        if (accepted.done) setStep("pin")
        return
      }
      const r = await callWorker("/invite/open", { token })
      if (!alive) return
      if (!r.ok && r.error !== "invalid") return setFailed(true)
      setFailed(false)
      if (!r.ok) return setInvitation("invalid")
      const i = r.data as Invitation
      setLanguage(i.language)
      setInvitation(i)
    })()
    return () => {
      alive = false
    }
  }, [token, turn])

  /** Spends the invitation. Once spent, it is not asked again. */
  const accept = (i: Invitation, bearer?: string) => {
    const run = async (): Promise<TextKey | undefined> => {
      if (accepted?.token === token) return
      const r = await callWorker(
        "/invite/accept",
        { token, details: i.hr ? details : null },
        bearer
      )
      // Something they wrote: back to the form, the invitation is still there.
      if (r.error?.startsWith("invalid_")) {
        setWrong(refusal(r.error))
        setStep("hr")
        return refusal(r.error)
      }
      if (!r.ok) return r.error === "invalid" ? "invite.invalid" : "error.save"
      const a: Accepted = {
        token,
        pin: String(r.data.pin),
        session: !!bearer,
        invitation: i,
        done: !i.email || i.has_account,
      }
      accepted = a
      if (r.data.access_token) a.session = await startSession(r.data)
      // Accepted but not signed in: the password is chosen at the entrance.
      if (!a.session) a.done = true
    }
    const going = run()
    accepting = going
    return going
  }
  const after = () => {
    if (accepted) accepted.done = true
    setStep("pin")
  }
  const finish = (signedIn: boolean) => {
    accepted = undefined
    history.replaceState(null, "", location.pathname)
    retry()
    go(signedIn ? "/" : "/" + routes.signIn, { replace: true })
  }

  const mine = accepted?.token === token ? accepted : undefined
  if (step === "pin" && mine)
    return (
      <Page heading={t("invite.yourPin")}>
        <div className="flex flex-col items-start gap-4">
          <p className="text-2xl font-medium tracking-widest tabular-nums">
            {mine.pin}
          </p>
          <p>{t("invite.pinOnce")}</p>
          <Button onClick={() => finish(mine.session)}>
            {t("invite.continue")}
          </Button>
        </div>
      </Page>
    )
  if (failed)
    return (
      <Page>
        <LoadFailed retry={() => setTurn(turn + 1)} />
      </Page>
    )
  if (!invitation)
    return (
      <Page>
        <Loading />
      </Page>
    )
  if (invitation === "invalid")
    return (
      <Page>
        <p>{t("invite.invalid")}</p>
      </Page>
    )
  const i = invitation
  // Back on the left, the final button alone on the right.
  const back = i.hr ? (
    <Button type="button" variant="outline" onClick={() => setStep("hr")}>
      {t("add.back")}
    </Button>
  ) : null
  if (i.hr && step === "hr")
    return (
      <Page heading={t("invite.title", { company: i.company })}>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            setWrong(undefined)
            setStep("accept")
          }}
        >
          <h2 className="font-medium">{t("add.hr")}</h2>
          {fieldsOf("hr").map((f) => (
            <Field key={f.key}>
              <FieldLabel htmlFor={"hr-" + f.key}>{fieldName(f)}</FieldLabel>
              <FieldInput
                field={f}
                id={"hr-" + f.key}
                value={details[f.key] ?? ""}
                onChange={(v) => setDetails((d) => ({ ...d, [f.key]: v }))}
              />
            </Field>
          ))}
          {wrong && <FieldError>{t(wrong)}</FieldError>}
          <Button type="submit" className="self-start">
            {t("add.next")}
          </Button>
        </form>
      </Page>
    )
  return (
    <Page heading={t("invite.title", { company: i.company })}>
      <div className="flex flex-col gap-4">
        <p>{i.name}</p>
        {i.email && <p className="text-muted-foreground">{i.email}</p>}
        {i.email && i.has_account ? (
          <AccountForm
            back={back}
            email={i.email}
            accept={async () => {
              const { data } = await supabase.auth.getSession()
              return accept(i, data.session?.access_token)
            }}
            onDone={after}
          />
        ) : i.email ? (
          <PasswordForm
            before={async () => {
              const refused = await accept(i)
              if (refused) return refused
              if (!accepted?.session) return "signIn.unavailable"
            }}
            onSaved={after}
            back={back}
          />
        ) : (
          <JustAccept back={back} accept={() => accept(i)} onDone={after} />
        )}
      </div>
    </Page>
  )
}

function Page({
  heading,
  children,
}: {
  heading?: string
  children: React.ReactNode
}) {
  return <EntryCard title={heading}>{children}</EntryCard>
}

/** No email: there is nothing to choose, only the PIN to receive. */
function Footer({
  back,
  children,
}: {
  back: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      {back ?? <span />}
      {children}
    </div>
  )
}

function JustAccept({
  back,
  accept,
  onDone,
}: {
  back: React.ReactNode
  accept: () => Promise<TextKey | undefined>
  onDone: () => void
}) {
  const [error, setError] = useState<TextKey>()
  const [busy, setBusy] = useState(false)
  return (
    <>
      {error && <FieldError>{t(error)}</FieldError>}
      <Footer back={back}>
        <Button
          disabled={busy}
          onClick={async () => {
            setBusy(true)
            const refused = await accept()
            setBusy(false)
            if (refused) setError(refused)
            else onDone()
          }}
        >
          {t("invite.accept")}
        </Button>
      </Footer>
    </>
  )
}

/** An email that already has an account: its own password. */
function AccountForm({
  back,
  email,
  accept,
  onDone,
}: {
  back: React.ReactNode
  email: string
  accept: () => Promise<TextKey | undefined>
  onDone: () => void
}) {
  const [password, setPassword] = useState("")
  const [error, setError] = useState<TextKey>()
  const [busy, setBusy] = useState(false)
  const submit = async (e: React.SubmitEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(undefined)
    const code = await signInWithPassword(email, password)
    const refused =
      code === "wrongPassword"
        ? "signIn.wrongPassword"
        : code === "tooMany"
          ? "signIn.tooMany"
          : code
            ? "signIn.unavailable"
            : await accept()
    setBusy(false)
    if (refused) setError(refused)
    else onDone()
  }
  return (
    <form onSubmit={submit}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="password">{t("signIn.password")}</FieldLabel>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        {error && <FieldError>{t(error)}</FieldError>}
        <Footer back={back}>
          <Button type="submit" disabled={busy}>
            {t("invite.accept")}
          </Button>
        </Footer>
      </FieldGroup>
    </form>
  )
}
