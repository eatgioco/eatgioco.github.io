import { useState } from "react"
import { Link, Navigate } from "react-router"

import { useAccessState } from "@/app/access"
import { Loading } from "@/components/status"
import { Button } from "@/components/button"
import { PasswordForm } from "@/areas/organization/password-form"
import { EntryCard } from "@/components/entry-card"
import routes from "@/config/routes.json"
import { t } from "@/i18n"
import { signedInByPin, supabase } from "@/lib/supabase"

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

  // A PIN session has no password (the database ignores one set on it too).
  if (status === "ready" && signedInByPin()) return <Navigate to="/" replace />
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

  return <EntryCard title={t("password.title")}>{body}</EntryCard>
}
