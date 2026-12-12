// The one window of the OS, in two fixed sizes (CLAUDE.md):
// "small" for simple windows, "large" for forms with steps (Add person).
// Screens import windows from here, never from components/ui (pieces.test.ts).
import type { ComponentProps } from "react"

import {
  Dialog,
  DialogContent as BaseContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

export { Dialog, DialogFooter, DialogHeader, DialogTitle }

const SIZE = {
  small: "h-[min(32rem,calc(100svh-2rem))] content-start overflow-y-auto",
  large:
    "flex h-[min(46rem,calc(100svh-2rem))] flex-col gap-0 overflow-hidden p-0 sm:max-w-[min(72rem,calc(100%-2rem))] sm:flex-row",
}

export function DialogContent({
  size = "small",
  ...props
}: Omit<ComponentProps<typeof BaseContent>, "className"> & {
  size?: keyof typeof SIZE
}) {
  return (
    <BaseContent
      aria-describedby={undefined}
      className={SIZE[size]}
      {...props}
    />
  )
}
