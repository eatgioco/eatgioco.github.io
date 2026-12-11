import { Badge } from "@/components/ui/badge"
import { t } from "@/i18n"
import type { Status } from "@/lib/permissions"

export function PersonStatus({ status }: { status: Status }) {
  return <Badge variant="outline">{t(`status.${status}`)}</Badge>
}
