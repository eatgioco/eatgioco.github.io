// The one table of the OS: in a box with an outline, the full width of the page (CLAUDE.md).
// Screens import tables from here, never from components/ui (pieces.test.ts).
import type { ComponentProps } from "react"

import { Table as Base } from "@/components/ui/table"

export {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

export function Table(props: Omit<ComponentProps<typeof Base>, "className">) {
  return (
    <div className="w-full rounded-md border">
      <Base {...props} />
    </div>
  )
}
