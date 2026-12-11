import { Plus } from "lucide-react"
import { useState } from "react"

import { useAccess } from "@/app/access"
import { LoadFailed, Loading } from "@/components/status"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { t, type TextKey } from "@/i18n"
import { contractOptions } from "@/lib/contracts"
import { refusal, useOverview } from "@/lib/permissions"
import { supabase } from "@/lib/supabase"

// As in Factorial: the list of contract types, and a button to add one.
export function ContractTypesPage() {
  const { data, failed, reload } = useOverview(useAccess().company_id)
  const [open, setOpen] = useState(false)
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">{t("contracts.title")}</h1>
        <Button onClick={() => setOpen(true)}>
          <Plus />
          {t("contracts.add")}
        </Button>
      </div>
      {failed && <LoadFailed retry={reload} />}
      {!data && !failed && <Loading />}
      {data && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("contracts.name")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {contractOptions().map((c) => (
              <TableRow key={c.id}>
                <TableCell className="font-medium">{c.name}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {open && (
        <ContractDialog
          onClose={() => setOpen(false)}
          onSaved={() => {
            setOpen(false)
            reload()
          }}
        />
      )}
    </>
  )
}

function ContractDialog({
  onClose,
  onSaved,
}: {
  onClose: () => void
  onSaved: () => void
}) {
  const access = useAccess()
  const [name, setName] = useState("")
  const [error, setError] = useState<TextKey>()
  const [busy, setBusy] = useState(false)
  const submit = async (e: React.SubmitEvent) => {
    e.preventDefault()
    if (!name.trim()) return setError("contracts.needsName")
    setBusy(true)
    const { error } = await supabase.rpc("save_contract_type", {
      p_company: access.company_id,
      p_type: null,
      p_name: name,
    })
    setBusy(false)
    if (error) return setError(refusal(error.message))
    onSaved()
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
