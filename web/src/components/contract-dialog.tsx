import { useState } from "react"

import { useAccess } from "@/app/access"
import { Button } from "@/components/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { t, type TextKey } from "@/i18n"
import { addContractType } from "@/lib/contracts"
import { refusal } from "@/lib/permissions"
import { supabase } from "@/lib/supabase"

/** "+ Add contract type" at the end of the list (as in Factorial). */
export function ContractDialog({
  onClose,
  onSaved,
}: {
  onClose: () => void
  onSaved: (id: string) => void
}) {
  const access = useAccess()
  const [name, setName] = useState("")
  const [error, setError] = useState<TextKey>()
  const [busy, setBusy] = useState(false)
  const submit = async (e: React.SubmitEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (!name.trim()) return setError("contracts.needsName")
    setBusy(true)
    const { data, error } = await supabase.rpc("save_contract_type", {
      p_company: access.company_id,
      p_type: null,
      p_name: name,
    })
    setBusy(false)
    if (error) return setError(refusal(error.message))
    addContractType({ id: data as string, name: name.trim() })
    onSaved(data as string)
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent aria-describedby={undefined}>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>{t("contracts.add")}</DialogTitle>
          </DialogHeader>
          <Field>
            <FieldLabel htmlFor="contract-name">
              {t("contracts.name")}
            </FieldLabel>
            <Input
              id="contract-name"
              maxLength={60}
              autoComplete="off"
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
          {error && <FieldError>{t(error)}</FieldError>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" disabled={busy}>
              {t(busy ? "common.saving" : "contracts.create")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
