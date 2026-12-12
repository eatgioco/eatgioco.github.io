// The one page header of the OS (CLAUDE.md).
// A detail page: "[section] › [name ⌄]". The section goes back to the list;
// the name opens the list to jump to another item of it. No levels in between.
// No screen writes its own <h1> (pieces.test.ts).
import { ChevronDown, ChevronRight } from "lucide-react"
import type { MouseEvent, ReactNode } from "react"
import { Link, useNavigate } from "react-router"

import { Button } from "@/components/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { t } from "@/i18n"

type Item = { id: string; name: string }

export function PageHeader({
  section,
  jump,
  lead,
  title,
  sub,
  actions,
}: {
  /** The list this page belongs to. onClick may stop the way back (unsaved changes). */
  section?: { label: string; to: string; onClick?: (e: MouseEvent) => void }
  /** The other items of that list, and where each one opens. */
  jump?: { items: Item[]; to: (id: string) => string }
  /** Before the title (a picture). */
  lead?: ReactNode
  title: string
  /** Under the title. */
  sub?: ReactNode
  /** At the end of the title line. */
  actions?: ReactNode
}) {
  const go = useNavigate()
  return (
    <>
      {section && (
        <nav
          aria-label={t("person.where")}
          className="flex flex-wrap items-center gap-2"
        >
          <Link
            to={section.to}
            onClick={section.onClick}
            className="text-muted-foreground"
          >
            {section.label}
          </Link>
          <ChevronRight className="size-4 text-muted-foreground" />
          {jump ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm">
                  {title}
                  <ChevronDown />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="start"
                className="max-h-80 w-auto overflow-y-auto"
              >
                {jump.items.map((i) => (
                  <DropdownMenuItem
                    key={i.id}
                    onSelect={() => go(jump.to(i.id))}
                  >
                    {i.name}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <span>{title}</span>
          )}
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
