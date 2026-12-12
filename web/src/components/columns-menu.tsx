// The one way of choosing the columns of a list.
import { Columns3 } from "lucide-react"
import { Fragment } from "react"

import { Button } from "@/components/button"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { t } from "@/i18n"

type Column = { key: string; name: string }

export function ColumnsMenu({
  groups,
  on,
  onChange,
}: {
  /** The columns, in groups; a group without a name has no heading. */
  groups: { name?: string; columns: Column[] }[]
  on: string[]
  onChange: (on: string[]) => void
}) {
  const all = groups.flatMap((g) => g.columns.map((c) => c.key))
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="icon" aria-label={t("people.columns")}>
          <Columns3 />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="max-h-[70svh] w-auto overflow-y-auto"
      >
        {groups.map((g, n) => (
          <Fragment key={g.name ?? n}>
            {g.name && <DropdownMenuLabel>{g.name}</DropdownMenuLabel>}
            {g.columns.map((c) => (
              <DropdownMenuCheckboxItem
                key={c.key}
                checked={on.includes(c.key)}
                onSelect={(e) => e.preventDefault()}
                onCheckedChange={(v) =>
                  onChange(
                    all.filter((k) => (k === c.key ? v : on.includes(k)))
                  )
                }
              >
                {c.name}
              </DropdownMenuCheckboxItem>
            ))}
          </Fragment>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
