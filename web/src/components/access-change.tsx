import { useState } from "react"

import { useAccess } from "@/app/access"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { FieldError } from "@/components/ui/field"
import { t, type TextKey } from "@/i18n"
import {
  permissionName,
  refusal,
  valueName,
  type Value,
} from "@/lib/permissions"
import { supabase } from "@/lib/supabase"

type Item = {
  kind: "admin" | "permission" | "person" | "store"
  key: string
  label: string
  from: Value
  to: Value
}
type PersonChange = { id: string; name: string; gains: Item[]; loses: Item[] }
type Answer =
  { saved: true } | { saved: false; changes: PersonChange[]; confirm: string }

/** A change of access (or, with save_people, of people). When it alters what someone can do, it first shows what
 *  each person gains and loses, and is only saved once confirmed. */
export function useAccessChange(
  onSaved: () => void,
  how: "change_access" | "save_people" = "change_access"
) {
  const access = useAccess()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const [asking, setAsking] = useState<{
    change: object
    changes: PersonChange[]
    confirm: string
  }>()

  const send = async (change: object, confirm: string | null = null) => {
    setBusy(true)
    setError(undefined)
    const { data, error } = await supabase.rpc(how, {
      p_company: access.company_id,
      p_change: change,
      p_confirm: confirm,
    })
    setBusy(false)
    if (error) {
      setAsking(undefined)
      // Editing several people, whose it was comes along.
      const whose = how === "save_people" && "bulk" in change && error.details
      const why = t(refusal(error.message))
      return setError(whose ? `${whose}: ${why}` : why)
    }
    const answer = data as Answer
    if (!answer.saved) return setAsking({ change, ...answer })
    setAsking(undefined)
    onSaved()
  }
  const dialog = (
    <>
      {error && <FieldError>{error}</FieldError>}
      <Dialog
        open={!!asking}
        onOpenChange={(open) => !open && setAsking(undefined)}
      >
        {asking && (
          <DialogContent
            aria-describedby={undefined}
            className="max-h-[85svh] overflow-y-auto"
          >
            <DialogHeader>
              <DialogTitle>{t("change.title")}</DialogTitle>
            </DialogHeader>
            <ul className="flex flex-col divide-y rounded-md border">
              {asking.changes.map((p) => (
                <li key={p.id} className="flex flex-col gap-2 p-3">
                  <span className="font-medium">{p.name}</span>
                  <Items heading="change.gains" items={p.gains} />
                  <Items heading="change.loses" items={p.loses} />
                </li>
              ))}
            </ul>
            <DialogFooter>
              <Button variant="outline" onClick={() => setAsking(undefined)}>
                {t("common.cancel")}
              </Button>
              <Button
                disabled={busy}
                onClick={() => send(asking.change, asking.confirm)}
              >
                {t(busy ? "common.saving" : "common.confirm")}
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </>
  )
  return { send, busy, dialog }
}

function Items({ heading, items }: { heading: TextKey; items: Item[] }) {
  if (items.length === 0) return null
  const people = items.filter((i) => i.kind === "person").map((i) => i.label)
  return (
    <div>
      <p className="text-sm text-muted-foreground">{t(heading)}</p>
      <ul className="list-disc pl-5">
        {items
          .filter((i) => i.kind !== "person")
          .map((i) => (
            <li key={i.kind + i.key}>{describe(i)}</li>
          ))}
        {people.length > 0 && (
          <li>{t("change.people", { names: people.join(", ") })}</li>
        )}
      </ul>
    </div>
  )
}

function describe(i: Item) {
  if (i.kind === "admin") return t("person.fullAccess")
  if (i.kind === "store")
    return i.key === "all"
      ? t("person.allStores")
      : t("change.store", { name: i.label })
  const name = t(permissionName(i.key))
  if (i.from === "on" || i.to === "on") return name
  return i.from && i.to
    ? `${name}: ${t(valueName(i.from))} → ${t(valueName(i.to))}`
    : `${name}: ${t(valueName(i.from || i.to))}`
}
