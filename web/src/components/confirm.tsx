// Every confirmation is a window of the OS, never the browser's (CLAUDE.md).
import { useState } from "react"

import { Button } from "@/components/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/window"
import { t } from "@/i18n"

export function useConfirm() {
  const [asked, setAsked] = useState<{ text: string; yes: () => void }>()
  const ask = (text: string, yes: () => void) => setAsked({ text, yes })
  const window = asked && (
    <Dialog open onOpenChange={(o) => !o && setAsked(undefined)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{asked.text}</DialogTitle>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => setAsked(undefined)}>
            {t("common.cancel")}
          </Button>
          <Button
            onClick={() => {
              setAsked(undefined)
              asked.yes()
            }}
          >
            {t("common.confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
  return { ask, window }
}
