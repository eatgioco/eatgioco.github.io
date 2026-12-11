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

/** The link of an invitation. It is only seen now: later, another one is made. */
export function InviteLink({
  invite,
  onClose,
}: {
  invite: Invite
  onClose: () => void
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
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>{t("invite.for", { name: invite.name })}</DialogTitle>
        </DialogHeader>
        <Field>
          <FieldLabel htmlFor="invite-link">{t("invite.link")}</FieldLabel>
          <Input
            id="invite-link"
            readOnly
            value={link}
            onFocus={(e) => e.target.select()}
          />
        </Field>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() =>
              navigator.clipboard
                .writeText(link)
                .then(() => setCopied(true))
                .catch(() => document.getElementById("invite-link")?.focus())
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
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
