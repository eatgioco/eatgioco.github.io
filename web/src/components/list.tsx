// The one list of the OS: in a box with an outline, the full width of the page (CLAUDE.md).
import type { ReactNode } from "react"

export function List({ children }: { children: ReactNode }) {
  return (
    <ul className="flex w-full flex-col divide-y rounded-md border [&>li]:px-3">
      {children}
    </ul>
  )
}
