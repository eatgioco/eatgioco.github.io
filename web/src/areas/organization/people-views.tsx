import { ChevronsUpDown } from "lucide-react"
import { useState } from "react"

import { useAccess } from "@/app/access"
import { Button } from "@/components/button"
import { useConfirm } from "@/components/confirm"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/window"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { t, type TextKey } from "@/i18n"
import { refusal, type Overview } from "@/lib/permissions"
import { supabase } from "@/lib/supabase"

/** The saved views of the list. The administrator sets the one everyone starts with. */
export function PeopleViews({
  data,
  current,
  config,
  onPick,
  onChanged,
}: {
  data: Overview
  /** "" is the base view. */
  current: string
  config: object
  onPick: (id: string) => void
  onChanged: () => void
}) {
  const access = useAccess()
  const [naming, setNaming] = useState(false)
  const [name, setName] = useState("")
  const [error, setError] = useState<TextKey>()
  const [busy, setBusy] = useState(false)
  const view = data.views.find((v) => v.id === current)
  const standing = data.views.find((v) => v.is_default)?.id ?? ""

  const confirm = useConfirm()
  const run = async (
    call: PromiseLike<{ error: { message: string } | null }>
  ) => {
    setError(undefined)
    const { error } = await call
    if (error) setError(refusal(error.message))
    else onChanged()
  }
  const save = async (e: React.SubmitEvent) => {
    e.preventDefault()
    if (!name.trim()) return setError("views.needsName")
    setBusy(true)
    const { data: id, error } = await supabase.rpc("save_people_view", {
      p_company: access.company_id,
      p_name: name.trim(),
      p_config: config,
    })
    setBusy(false)
    if (error) return setError(refusal(error.message))
    setNaming(false)
    onChanged()
    onPick(id)
  }
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" aria-label={t("views.label")}>
            {view?.name ?? t("views.all")}
            <ChevronsUpDown />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-auto">
          <DropdownMenuRadioGroup value={current} onValueChange={onPick}>
            {[{ id: "", name: t("views.all") }, ...data.views].map((v) => (
              <DropdownMenuRadioItem key={v.id} value={v.id}>
                {v.name}
                {v.id === standing && (
                  <span className="text-muted-foreground">
                    {t("views.default")}
                  </span>
                )}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onSelect={() => {
              setName("")
              setError(undefined)
              setNaming(true)
            }}
          >
            {t("views.save")}
          </DropdownMenuItem>
          {data.can_edit && current !== standing && (
            <DropdownMenuItem
              onSelect={() =>
                run(
                  supabase.rpc("set_default_people_view", {
                    p_company: access.company_id,
                    p_view: current || null,
                  })
                )
              }
            >
              {t("views.setDefault")}
            </DropdownMenuItem>
          )}
          {view?.mine && (!view.is_default || data.can_edit) && (
            <DropdownMenuItem
              onSelect={() =>
                confirm.ask(
                  t("views.deleteConfirm", { name: view.name }),
                  async () => {
                    const { error } = await supabase.rpc(
                      "archive_people_view",
                      { p_view: view.id }
                    )
                    if (error) return refusal(error.message)
                    onPick("")
                    onChanged()
                  },
                  "views.delete"
                )
              }
            >
              {t("views.delete")}
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      {confirm.dialog}
      {error && !naming && <FieldError>{t(error)}</FieldError>}
      <Dialog open={naming} onOpenChange={setNaming}>
        <DialogContent>
          <form onSubmit={save} className="flex flex-col gap-4">
            <DialogHeader>
              <DialogTitle>{t("views.save")}</DialogTitle>
            </DialogHeader>
            <Field>
              <FieldLabel htmlFor="view-name">{t("views.name")}</FieldLabel>
              <Input
                id="view-name"
                maxLength={60}
                autoComplete="off"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </Field>
            {error && <FieldError>{t(error)}</FieldError>}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setNaming(false)}
              >
                {t("common.cancel")}
              </Button>
              <Button type="submit" disabled={busy}>
                {t(busy ? "common.saving" : "common.save")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
