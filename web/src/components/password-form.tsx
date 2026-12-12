import { useState, type ReactNode } from "react"
import { useNavigate } from "react-router"

import { Button } from "@/components/button"
import { DialogFooter } from "@/components/window"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { t, type TextKey } from "@/i18n"
import { supabase } from "@/lib/supabase"

const MIN = 10

/** before: what has to work first (an error code when it did not).
 * onCancel: inside a window, with the footer of every window (Cancel + Save).
 * back: one step of several; Back on the left, the final button alone on the right. */
export function PasswordForm({
  before,
  onSaved,
  onCancel,
  back,
}: {
  before?: () => Promise<TextKey | undefined>
  onSaved?: () => void
  onCancel?: () => void
  back?: ReactNode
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
        {onCancel ? (
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onCancel}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" disabled={busy}>
              {t(busy ? "common.saving" : "common.save")}
            </Button>
          </DialogFooter>
        ) : back !== undefined ? (
          <div className="flex items-center justify-between gap-2">
            {back ?? <span />}
            <Button type="submit" disabled={busy}>
              {t(busy ? "common.saving" : "common.save")}
            </Button>
          </div>
        ) : (
          <Button type="submit" disabled={busy}>
            {t(busy ? "common.saving" : "common.save")}
          </Button>
        )}
      </FieldGroup>
    </form>
  )
}
