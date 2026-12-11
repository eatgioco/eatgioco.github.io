import { ArrowLeft } from "lucide-react"
import { Link } from "react-router"

import { Button } from "@/components/ui/button"

export function BackLink({ to, label }: { to: string; label: string }) {
  return (
    <Button variant="ghost" size="sm" className="self-start" asChild>
      <Link to={to}>
        <ArrowLeft />
        {label}
      </Link>
    </Button>
  )
}
