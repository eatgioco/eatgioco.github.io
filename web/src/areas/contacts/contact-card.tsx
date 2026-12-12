import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { t, type TextKey } from "@/i18n"
import { telHref, whatsappHref } from "@/lib/contacts"

// The cards of the Contacts page: content, not a list (pieces.test.ts).
export function Grid({ children }: { children: React.ReactNode[] }) {
  if (!children.length)
    return <p className="text-muted-foreground">{t("contacts.empty")}</p>
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {children}
    </div>
  )
}

export function ContactCard(props: {
  name: string
  detail?: string | null
  badge?: string
  rows: [TextKey, string | null | undefined][]
  notes?: string | null
  phone?: string | null
  email?: string | null
  whatsapp?: string | null
  onEdit?: () => void
}) {
  const whatsapp = props.whatsapp ? whatsappHref(props.whatsapp) : undefined
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {props.name}{" "}
          {props.badge && <Badge variant="outline">{props.badge}</Badge>}
        </CardTitle>
        {props.detail && <CardDescription>{props.detail}</CardDescription>}
      </CardHeader>
      <CardContent className="flex-1">
        <dl>
          {props.rows.map(
            ([label, value]) =>
              value && (
                <div key={label} className="flex gap-2">
                  <dt className="text-muted-foreground">{t(label)}</dt>
                  <dd className="min-w-0 break-words">{value}</dd>
                </div>
              )
          )}
        </dl>
        {props.notes && (
          <p className="mt-2 break-words whitespace-pre-line text-muted-foreground">
            {props.notes}
          </p>
        )}
      </CardContent>
      {(props.phone || props.email || whatsapp || props.onEdit) && (
        <CardFooter className="flex-wrap gap-2">
          {props.phone && (
            <Button variant="outline" asChild>
              <a href={telHref(props.phone)}>{t("contacts.call")}</a>
            </Button>
          )}
          {props.email && (
            <Button variant="outline" asChild>
              <a href={"mailto:" + props.email.trim()}>{t("contacts.email")}</a>
            </Button>
          )}
          {whatsapp && (
            <Button variant="outline" asChild>
              <a href={whatsapp} target="_blank" rel="noopener noreferrer">
                {t("contacts.whatsapp")}
              </a>
            </Button>
          )}
          {props.onEdit && (
            <Button variant="ghost" onClick={props.onEdit}>
              {t("common.edit")}
            </Button>
          )}
        </CardFooter>
      )}
    </Card>
  )
}
