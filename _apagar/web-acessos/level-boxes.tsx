import type { Level } from "@/app/access"
import { Checkbox } from "@/components/ui/checkbox"
import { t } from "@/i18n"
import { areaName, tick, within } from "@/lib/levels"

/** The "view" and "edit" boxes of one area. `most` is the highest level that may be ticked. */
export function LevelBoxes({
  area,
  who,
  level,
  most,
  disabled,
  onChange,
}: {
  area: string
  who?: string
  level: Level
  most: Level | undefined
  disabled?: boolean
  onChange: (level: Level) => void
}) {
  const box = (kind: "read" | "write") => {
    const word = t(kind === "read" ? "level.view" : "level.edit")
    const label = [who, t(areaName(area)), word].filter(Boolean).join(" · ")
    return (
      <label className="flex items-center gap-2">
        <Checkbox
          aria-label={label}
          checked={within(kind, level)}
          disabled={disabled || !within(kind, most) || !within(level, most)}
          onCheckedChange={(on) => onChange(tick(kind, on === true))}
        />
        {word}
      </label>
    )
  }
  return (
    <div className="flex gap-6">
      {box("read")}
      {box("write")}
    </div>
  )
}
