// The one filter button of the OS: an icon, with how many filters are on.
import { ListFilter } from "lucide-react"
import type { ReactNode } from "react"

import { Button } from "@/components/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { t } from "@/i18n"

export function FilterButton({
  count,
  children,
}: {
  count: number
  children: ReactNode
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size={count > 0 ? "default" : "icon"}
          aria-label={t("people.filter")}
        >
          <ListFilter />
          {count > 0 && count}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="flex flex-col gap-4">
        {children}
      </PopoverContent>
    </Popover>
  )
}
