// The one page header of the OS: the path, then the title.
// No screen writes its own <h1> (pieces.test.ts).
import { ChevronRight } from "lucide-react"
import type { ReactNode } from "react"
import { Link } from "react-router"

import { t } from "@/i18n"

export type Crumb = { label: string; to: string }

export function PageHeader({
  path,
  here,
  aside,
  lead,
  title,
  sub,
  actions,
}: {
  /** Where this page sits; with it, the path is shown. */
  path?: Crumb[]
  /** The last step of the path; by default, the title. */
  here?: ReactNode
  /** At the end of the path line. */
  aside?: ReactNode
  /** Before the title (a picture). */
  lead?: ReactNode
  title: ReactNode
  /** Under the title. */
  sub?: ReactNode
  /** At the end of the title line. */
  actions?: ReactNode
}) {
  return (
    <>
      {path && (
        <nav
          aria-label={t("person.where")}
          className="flex flex-wrap items-center gap-2"
        >
          {path.map((c) => (
            <span key={c.to} className="flex items-center gap-2">
              <Link to={c.to} className="text-muted-foreground">
                {c.label}
              </Link>
              <ChevronRight className="size-4 text-muted-foreground" />
            </span>
          ))}
          {here ?? <span>{title}</span>}
          {aside && <div className="ml-auto">{aside}</div>}
        </nav>
      )}
      <header className="flex flex-wrap items-center gap-4">
        {lead}
        <div className="flex flex-1 flex-col gap-1">
          <h1 className="text-2xl font-semibold">{title}</h1>
          {sub && <p className="text-muted-foreground">{sub}</p>}
        </div>
        {actions}
      </header>
    </>
  )
}
