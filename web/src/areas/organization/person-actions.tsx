import { useState } from "react"

import { useAccessChange } from "@/areas/organization/access-change"
import { InviteLinks, type Invite } from "@/areas/organization/invite-link"
import { MoveDialog } from "@/areas/organization/move-dialog"
import { ActionsButton } from "@/components/actions-button"
import { Button } from "@/components/button"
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
import {
  ADMINISTRATOR,
  refusal,
  type Member,
  type Overview,
} from "@/lib/permissions"
import { supabase } from "@/lib/supabase"

type Open = { what: "role" | "store"; members: Member[] }

/** What can be done to one person or to several, and the windows it opens. */
export function usePersonActions(
  data: Overview | undefined,
  reload: () => void
) {
  const [open, setOpen] = useState<Open>()
  const [invites, setInvites] = useState<Invite[]>([])
  const [error, setError] = useState<{ why: TextKey; who: string[] }>()
  const close = () => setOpen(undefined)
  const done = () => {
    close()
    reload()
  }

  const invite = async (members: { id: string; name: string }[]) => {
    setError(undefined)
    const made: Invite[] = []
    const failed: { why: TextKey; who: string[] } = {
      why: "error.save",
      who: [],
    }
    for (const m of members) {
      const { data, error } = await supabase.rpc("invite_person", {
        p_member: m.id,
      })
      if (!error) made.push(data as Invite)
      else {
        failed.why = refusal(error.message)
        failed.who.push(m.name)
      }
    }
    if (failed.who.length) setError(failed)
    setInvites(made)
    reload()
  }
  // The invitation links show even when the list did not load.
  const windows = (
    <>
      {error && (
        <FieldError>
          {t(error.why)}{" "}
          {t("invite.notSentTo", { names: error.who.join(", ") })}
        </FieldError>
      )}
      {data && open?.what === "role" && (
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
      {data && open?.what === "store" && (
        <StoreDialog
          members={open.members}
          stores={data.stores}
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
    windows,
  }
}
export type PersonActions = ReturnType<typeof usePersonActions>

/** The ⋯ of a person: only what can be done. Nobody changes their own access. */
export function PersonMenu({
  member: m,
  data,
  actions,
}: {
  member: Member
  data: Overview
  actions: PersonActions
}) {
  const access = data.can_edit && !m.is_me
  const send = m.can_invite && m.status !== "invited"
  if (!send && !access) return null
  return (
    <DropdownMenu>
      <ActionsButton label={`${t("people.actions")}: ${m.name}`} />
      <DropdownMenuContent align="end" className="w-auto">
        {/* Resending lives only in Login and security. */}
        {send && (
          <DropdownMenuItem onSelect={() => void actions.invite([m])}>
            {t("invite.sendOne")}
          </DropdownMenuItem>
        )}
        {access && (
          <DropdownMenuItem onSelect={() => actions.changeRole([m])}>
            {t("people.changeRole")}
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
      <DialogContent>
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
