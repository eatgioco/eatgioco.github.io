import { Badge } from "@/components/ui/badge"
import { t } from "@/i18n"
import type { Status } from "@/lib/permissions"

export function PersonStatus({ status }: { status: Status }) {
  if (status === "active") return <Badge>{t("status.active")}</Badge>
  return (
    <Badge variant="secondary">
      {t("status.inactive")} · {t(`status.${status}`)}
    </Badge>
  )
}
