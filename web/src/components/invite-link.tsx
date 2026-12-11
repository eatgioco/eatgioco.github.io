import { useState } from "react"

import { useAccess } from "@/app/access"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { BASE_PATH } from "@/config/app"
import routes from "@/config/routes.json"
import { t } from "@/i18n"
import { whatsappHref } from "@/lib/contacts"

export type Invite = {
  token: string
  name: string
  phone: string | null
}

/** The links of the invitations. They are only seen now: later, others are made. */
export function InviteLinks({
  invites,
  onClose,
}: {
  invites: Invite[]
  onClose: () => void
}) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        aria-describedby={undefined}
        className="max-h-[85svh] overflow-y-auto"
      >
        <DialogHeader>
          <DialogTitle>
            {invites.length === 1
              ? t("invite.for", { name: invites[0].name })
              : t("bulk.invitations")}
          </DialogTitle>
        </DialogHeader>
        {invites.map((i, n) => (
          <InviteLink
            key={i.token}
            invite={i}
            id={"invite-link" + (n || "")}
            label={invites.length === 1 ? t("invite.link") : i.name}
          />
        ))}
      </DialogContent>
    </Dialog>
  )
}

function InviteLink({
  invite,
  id,
  label,
}: {
  invite: Invite
  id: string
  label: string
}) {
  const access = useAccess()
  const [copied, setCopied] = useState(false)
  // After the #, so that the code never reaches any server's records.
  const link = `${location.origin}${BASE_PATH}/${routes.invite}#${invite.token}`
  const chat = invite.phone && whatsappHref(invite.phone)
  const message = t("invite.message", {
    name: invite.name.split(" ")[0],
    company: access.company_name,
    link,
  })
  return (
    <>
      <Field>
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        <Input
          id={id}
          readOnly
          value={link}
          onFocus={(e) => e.target.select()}
        />
      </Field>
      <div className="flex flex-wrap justify-end gap-2">
        <Button
          variant="outline"
          onClick={() =>
            navigator.clipboard
              .writeText(link)
              .then(() => setCopied(true))
              .catch(() => document.getElementById(id)?.focus())
          }
        >
          {t(copied ? "invite.copied" : "invite.copy")}
        </Button>
        {chat && (
          <Button asChild>
            <a
              href={`${chat}?text=${encodeURIComponent(message)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              {t("invite.whatsapp")}
            </a>
          </Button>
        )}
      </div>
    </>
  )
}
