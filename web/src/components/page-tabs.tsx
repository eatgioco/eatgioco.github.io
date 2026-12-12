// The one set of tabs of the OS: underlined, as on the person's page.
// Screens import them from here, never from components/ui (pieces.test.ts).
import type { ComponentProps } from "react"

import {
  Tabs,
  TabsContent,
  TabsList as BaseList,
  TabsTrigger as BaseTrigger,
} from "@/components/ui/tabs"

export { Tabs, TabsContent }

export function TabsList(
  props: Omit<ComponentProps<typeof BaseList>, "variant" | "className">
) {
  return (
    <BaseList
      variant="line"
      className="w-full justify-start overflow-x-auto border-b"
      {...props}
    />
  )
}

export function TabsTrigger(
  props: Omit<ComponentProps<typeof BaseTrigger>, "className">
) {
  return <BaseTrigger className="flex-none" {...props} />
}
