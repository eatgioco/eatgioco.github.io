// The one button of an actions menu: ⋯ at the end of the line (CLAUDE.md).
import { MoreHorizontal } from "lucide-react"

import { Button } from "@/components/button"
import { DropdownMenuTrigger } from "@/components/ui/dropdown-menu"

export function ActionsButton({ label }: { label: string }) {
  return (
    <DropdownMenuTrigger asChild>
      <Button variant="ghost" size="icon-sm" aria-label={label}>
        <MoreHorizontal />
      </Button>
    </DropdownMenuTrigger>
  )
}
