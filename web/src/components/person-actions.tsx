import { MoreHorizontal } from "lucide-react"
import { useState } from "react"

import { useAccessChange } from "@/components/access-change"
import { ExceptionsDialog } from "@/components/exceptions-dialog"
import { InviteLinks, type Invite } from "@/components/invite-link"
import { MoveDialog } from "@/components/move-dialog"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { FieldError } from "@/components/ui/field"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { t, type TextKey } from "@/i18n"
import { ADMINISTRATOR, type Member, type Overview } from "@/lib/permissions"
import { supabase } from "@/lib/supabase"

type Open = { what: "role" | "store" | "exceptions"; members: Member[] }

/** What can be done to one person or to several, and the windows it opens. */
export function usePersonActions(
  data: Overview | undefined,
  reload: () => void
) {
  const [open, setOpen] = useState<Open>()
  const [invites, setInvites] = useState<Invite[]>([])
  const [error, setError] = useState<TextKey>()
  const close = () => setOpen(undefined)
  const done = () => {
    close()
    reload()
  }

  const invite = async (members: { id: string }[]) => {
    setError(undefined)
    const made: Invite[] = []
    for (const m of members) {
      const { data, error } = await supabase.rpc("invite_person", {
        p_member: m.id,
      })
      if (error) setError("error.save")
      else made.push(data as Invite)
    }
    setInvites(made)
    reload()
  }
  const windows = data && (
    <>
      {error && <FieldError>{t(error)}</FieldError>}
      {open?.what === "role" && (
        <MoveDialog
          members={open.members}
          heading="people.changeRole"
          roles={data.roles.filter(
            (r) =>
              open.members.some((m) => m.role_id !== r.id) &&
              (r.key !== ADMINISTRATOR ||
                open.members.every((m) => m.status === "active" && !m.only_pin))
          )}
          onClose={close}
          onDone={done}
        />
      )}
      {open?.what === "store" && (
        <StoreDialog
          members={open.members}
          stores={data.stores}
          onClose={close}
          onDone={done}
        />
      )}
      {open?.what === "exceptions" && (
        <ExceptionsDialog
          member={open.members[0]}
          data={data}
          onClose={close}
          onDone={done}
        />
      )}
      {invites.length > 0 && (
        <InviteLinks invites={invites} onClose={() => setInvites([])} />
      )}
    </>
  )
  return {
    invite,
    showInvites: setInvites,
    changeRole: (members: Member[]) => setOpen({ what: "role", members }),
    addToStore: (members: Member[]) => setOpen({ what: "store", members }),
    exceptions: (m: Member) => setOpen({ what: "exceptions", members: [m] }),
    windows,
  }
}
export type PersonActions = ReturnType<typeof usePersonActions>

/** The ⋯ of a person: only what can be done. Nobody changes their own access. */
export function PersonMenu({
  member: m,
  data,
  actions,
  outlined,
}: {
  member: Member
  data: Overview
  actions: PersonActions
  outlined?: boolean
}) {
  const access = data.can_edit && !m.is_me
  if (!m.can_invite && !access) return null
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant={outlined ? "outline" : "ghost"}
          size={outlined ? "icon" : "icon-sm"}
          aria-label={`${t("people.actions")}: ${m.name}`}
        >
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto">
        {m.can_invite && (
          <DropdownMenuItem onSelect={() => void actions.invite([m])}>
            {t(m.status === "invited" ? "invite.resend" : "invite.sendOne")}
          </DropdownMenuItem>
        )}
        {access && (
          <DropdownMenuItem onSelect={() => actions.changeRole([m])}>
            {t("people.changeRole")}
          </DropdownMenuItem>
        )}
        {access && !m.is_admin && (
          <DropdownMenuItem onSelect={() => actions.exceptions(m)}>
            {t("person.exceptions")}
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function StoreDialog({
  members,
  stores,
  onClose,
  onDone,
}: {
  members: Member[]
  stores: Overview["stores"]
  onClose: () => void
  onDone: () => void
}) {
  const [to, setTo] = useState("")
  const { send, busy, dialog } = useAccessChange(onDone)
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>{t("bulk.addToStore")}</DialogTitle>
        </DialogHeader>
        <Select value={to} onValueChange={setTo}>
          <SelectTrigger aria-label={t("person.stores")}>
            <SelectValue placeholder={t("person.choose")} />
          </SelectTrigger>
          <SelectContent>
            {stores.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                {s.name}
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
                type: "add_store",
                store: to,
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
