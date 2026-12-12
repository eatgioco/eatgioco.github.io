// The one search of the OS (CLAUDE.md): a magnifier that opens the field.
// It stays open while there is something written.
import { Search as SearchIcon } from "lucide-react"
import { useState } from "react"

import { Button } from "@/components/button"
import { Input } from "@/components/ui/input"
import { t } from "@/i18n"

export function Search({
  value,
  onChange,
  label,
}: {
  value: string
  onChange: (v: string) => void
  /** What is searched, as placeholder and name of the field. */
  label: string
}) {
  const [open, setOpen] = useState(false)
  return open || value ? (
    <Input
      type="search"
      className="w-full sm:w-64"
      aria-label={label}
      placeholder={label}
      maxLength={100}
      autoFocus
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onBlur={() => setOpen(false)}
    />
  ) : (
    <Button
      variant="outline"
      size="icon"
      aria-label={t("people.searchOpen")}
      onClick={() => setOpen(true)}
    >
      <SearchIcon />
    </Button>
  )
}
