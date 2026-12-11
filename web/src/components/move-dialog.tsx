import { useState } from "react"

import { useAccessChange } from "@/components/access-change"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { t, type TextKey } from "@/i18n"
import type { Member, Role } from "@/lib/permissions"

/** Giving another role, to one person or to several. */
export function MoveDialog({
  members,
  roles,
  heading,
  onClose,
  onDone,
}: {
  members: Member[]
  roles: Role[]
  heading: TextKey
  onClose: () => void
  onDone: () => void
}) {
  const [to, setTo] = useState("")
  const { send, busy, dialog } = useAccessChange(onDone)
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>
            {members.length === 1
              ? members[0].name
              : t("bulk.selected", { n: members.length })}
            : {t(heading)}
          </DialogTitle>
        </DialogHeader>
        <Select value={to} onValueChange={setTo}>
          <SelectTrigger aria-label={t("person.role")}>
            <SelectValue placeholder={t("person.chooseRole")} />
          </SelectTrigger>
          <SelectContent>
            {roles.map((r) => (
              <SelectItem key={r.id} value={r.id}>
                {r.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {dialog}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button
            disabled={busy || !to}
            onClick={() =>
              send({
                type: "move",
                role: to,
                members: members.map((m) => m.id),
              })
            }
          >
            {t("common.save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
