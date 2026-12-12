// The one card of the entry pages (Sign in, Password, Invitation).
import type { ReactNode } from "react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export function EntryCard({
  title,
  children,
  after,
}: {
  title?: string
  children: ReactNode
  /** Under the card (the language). */
  after?: ReactNode
}) {
  return (
    <main className="mx-auto flex max-w-sm flex-col gap-4 p-4">
      <Card>
        {title && (
          <CardHeader>
            <CardTitle>
              <h1>{title}</h1>
            </CardTitle>
          </CardHeader>
        )}
        <CardContent>{children}</CardContent>
      </Card>
      {after}
    </main>
  )
}
