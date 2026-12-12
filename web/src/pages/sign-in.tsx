import { useState } from "react"
import { Navigate } from "react-router"

import { useAccessState } from "@/app/access"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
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
import { BASE_PATH } from "@/config/app"
import routes from "@/config/routes.json"
import { LanguageSelect } from "@/components/language"
import { t, type TextKey } from "@/i18n"
import { signInWithPassword, signInWithPin, supabase } from "@/lib/supabase"

const ERRORS: Record<string, TextKey> = {
  wrongPassword: "signIn.wrongPassword",
  tooMany: "signIn.tooMany",
  wrong: "signIn.wrongPin",
  locked: "signIn.locked",
  email_required: "signIn.emailRequired",
  no_access: "signIn.noAccess",
}

export function SignInPage() {
  const { status } = useAccessState()
  if (status !== "signedOut" && status !== "loading")
    return <Navigate to="/" replace />
  return (
    <main className="mx-auto flex max-w-sm flex-col gap-4 p-4">
      <Card>
        <CardHeader>
          <CardTitle>
            <h1>{t("signIn.title")}</h1>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="email" className="gap-4">
            <TabsList>
              <TabsTrigger value="email">{t("signIn.tabEmail")}</TabsTrigger>
              <TabsTrigger value="pin">{t("signIn.tabPin")}</TabsTrigger>
            </TabsList>
            <TabsContent value="email">
              <EmailForm />
            </TabsContent>
            <TabsContent value="pin">
              <PinForm />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
      <LanguageSelect />
    </main>
  )
}

function useSubmit(send: () => Promise<string | undefined>) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<TextKey>()
  const submit = async (e: React.SubmitEvent) => {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setError(undefined)
    const code = await send()
    setBusy(false)
    if (code) setError(ERRORS[code] ?? "signIn.unavailable")
  }
  return { busy, error, setError, submit }
}

function EmailForm() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [sent, setSent] = useState(false)
  const form = useSubmit(() => signInWithPassword(email.trim(), password))

  const forgot = async () => {
    if (!email.trim()) return form.setError("signIn.forgotNeedsEmail")
    form.setError(undefined)
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: location.origin + BASE_PATH + "/" + routes.password,
    })
    if (error)
      form.setError(
        error.status === 429 ? "signIn.tooMany" : "signIn.unavailable"
      )
    else setSent(true)
  }

  return (
    <form onSubmit={form.submit}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="email">{t("signIn.email")}</FieldLabel>
          <Input
            id="email"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>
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
        {form.error && <FieldError>{t(form.error)}</FieldError>}
        {sent && (
          <Alert>
            <AlertDescription>{t("signIn.forgotSent")}</AlertDescription>
          </Alert>
        )}
        <Button type="submit" disabled={form.busy}>
          {t(form.busy ? "signIn.submitting" : "signIn.submit")}
        </Button>
        <Button type="button" variant="link" onClick={forgot}>
          {t("signIn.forgot")}
        </Button>
      </FieldGroup>
    </form>
  )
}

function PinForm() {
  const [name, setName] = useState("")
  const [pin, setPin] = useState("")
  const form = useSubmit(async () => {
    const code = await signInWithPin(name, pin)
    if (code) setPin("")
    return code
  })
  return (
    <form onSubmit={form.submit}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="name">{t("signIn.name")}</FieldLabel>
          <Input
            id="name"
            autoComplete="off"
            required
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="pin">{t("signIn.pin")}</FieldLabel>
          <Input
            id="pin"
            type="password"
            inputMode="numeric"
            autoComplete="off"
            pattern="[0-9]{6}"
            maxLength={6}
            required
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
          />
        </Field>
        {form.error && <FieldError>{t(form.error)}</FieldError>}
        <Button type="submit" disabled={form.busy}>
          {t(form.busy ? "signIn.submitting" : "signIn.submit")}
        </Button>
      </FieldGroup>
    </form>
  )
}
