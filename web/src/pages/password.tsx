import { useState } from "react"
import { Link, useNavigate } from "react-router"

import { useAccessState } from "@/app/access"
import { Loading } from "@/components/status"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import routes from "@/config/routes.json"
import { t, type TextKey } from "@/i18n"
import { supabase } from "@/lib/supabase"

const MIN = 10

/**
 * Where the invitation and "forgot password" emails land. Two kinds of link work:
 *   · the Supabase default, which arrives already signed in (code in the #);
 *   · ?token_hash=…&type=invite|recovery, spent only when the person presses the button —
 *     mail scanners that open links by themselves do not burn it.
 */
export function PasswordPage() {
  const { status } = useAccessState()
  const [link] = useState(() => new URLSearchParams(location.search))
  const [failed, setFailed] = useState(false)
  const token = link.get("token_hash")
  const type = link.get("type") === "invite" ? "invite" : "recovery"

  let body
  if (token && !failed && status === "signedOut") {
    const confirm = async () => {
      const { error } = await supabase.auth.verifyOtp({
        token_hash: token,
        type,
      })
      if (error) setFailed(true)
    }
    body = <Button onClick={confirm}>{t("password.confirm")}</Button>
  } else if (status === "signedOut") {
    body = (
      <div className="flex flex-col items-start gap-4">
        <p>{t("password.invalid")}</p>
        <Button asChild>
          <Link to={"/" + routes.signIn}>{t("password.backToSignIn")}</Link>
        </Button>
      </div>
    )
  } else if (status === "loading") body = <Loading />
  else body = <PasswordForm />

  return (
    <main className="mx-auto flex max-w-sm flex-col gap-4 p-4">
      <Card>
        <CardHeader>
          <CardTitle>
            <h1>{t("password.title")}</h1>
          </CardTitle>
        </CardHeader>
        <CardContent>{body}</CardContent>
      </Card>
    </main>
  )
}

/** before: what has to work first (an error code when it did not). */
export function PasswordForm({
  before,
  onSaved,
}: {
  before?: () => Promise<TextKey | undefined>
  onSaved?: () => void
}) {
  const navigate = useNavigate()
  const [first, setFirst] = useState("")
  const [second, setSecond] = useState("")
  const [error, setError] = useState<TextKey>()
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.SubmitEvent) => {
    e.preventDefault()
    if (first.length < MIN) return setError("password.tooShort")
    if (first !== second) return setError("password.different")
    setBusy(true)
    setError(undefined)
    const refused = await before?.()
    if (refused) {
      setBusy(false)
      return setError(refused)
    }
    const { error } = await supabase.auth.updateUser({ password: first })
    setBusy(false)
    if (!error) return onSaved ? onSaved() : navigate("/", { replace: true })
    setError(
      error.code === "weak_password"
        ? "password.weak"
        : error.code === "same_password"
          ? "password.same"
          : "error.save"
    )
  }

  return (
    <form onSubmit={submit}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="new">{t("password.new")}</FieldLabel>
          <Input
            id="new"
            type="password"
            autoComplete="new-password"
            required
            value={first}
            onChange={(e) => setFirst(e.target.value)}
          />
          <FieldDescription>
            {t("password.hint", { min: MIN })}
          </FieldDescription>
        </Field>
        <Field>
          <FieldLabel htmlFor="repeat">{t("password.repeat")}</FieldLabel>
          <Input
            id="repeat"
            type="password"
            autoComplete="new-password"
            required
            value={second}
            onChange={(e) => setSecond(e.target.value)}
          />
        </Field>
        {error && <FieldError>{t(error, { min: MIN })}</FieldError>}
        <Button type="submit" disabled={busy}>
          {t(busy ? "common.saving" : "password.submit")}
        </Button>
      </FieldGroup>
    </form>
  )
}
