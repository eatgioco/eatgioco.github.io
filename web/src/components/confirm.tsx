// Every confirmation is a window of the OS, never the browser's (CLAUDE.md).
// ask(question, yes, word): "yes" may return a refusal, shown in the window.
import { useState } from "react"

import { Button } from "@/components/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/window"
import { FieldError } from "@/components/ui/field"
import { t, type TextKey } from "@/i18n"

type Yes = () => void | TextKey | Promise<void | TextKey | undefined>

export function useConfirm() {
  const [asked, setAsked] = useState<{
    text: string
    yes: Yes
    word: TextKey
  }>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<TextKey>()
  const close = () => (setAsked(undefined), setError(undefined))
  const ask = (text: string, yes: Yes, word: TextKey = "common.confirm") =>
    setAsked({ text, yes, word })
  const dialog = asked && (
    <Dialog open onOpenChange={(o) => !o && close()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{asked.text}</DialogTitle>
        </DialogHeader>
        {error && <FieldError>{t(error)}</FieldError>}
        <DialogFooter>
          <Button variant="outline" onClick={close}>
            {t("common.cancel")}
          </Button>
          <Button
            disabled={busy}
            onClick={async () => {
              setBusy(true)
              let refused: void | TextKey | undefined
              try {
                refused = await asked.yes()
              } catch {
                refused = "error.save"
              } finally {
                // whatever happens, the button never stays stuck
                setBusy(false)
              }
              if (refused) setError(refused)
              else close()
            }}
          >
            {t(asked.word)}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
  return { ask, dialog }
}
