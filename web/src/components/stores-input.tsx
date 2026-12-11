import { ChevronDown } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldLabel } from "@/components/ui/field"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { t } from "@/i18n"
import { ALL_STORES, storeIds } from "@/lib/person"

/** Choosing stores, shown as tags. value: "all", or the ids with commas. */
export function StoresInput({
  id,
  label,
  value,
  onChange,
  stores,
  all = true,
  flat,
}: {
  id?: string
  label?: string
  value: string
  onChange: (v: string) => void
  stores: { id: string; name: string }[]
  /** Can "All stores" be given? */
  all?: boolean
  flat?: boolean
}) {
  const ids = storeIds(value)
  const names =
    value === ALL_STORES
      ? [t("person.allStores")]
      : stores.filter((s) => ids.includes(s.id)).map((s) => s.name)
  const option = (key: string, name: string, on: boolean, next: string) => (
    <Field orientation="horizontal" key={key}>
      <Checkbox
        id={`${id}-${key}`}
        checked={on}
        onCheckedChange={() => onChange(next)}
      />
      <FieldLabel htmlFor={`${id}-${key}`}>{name}</FieldLabel>
    </Field>
  )
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant={flat ? "ghost" : "outline"}
          aria-label={label && `${label}: ${names.join(", ")}`}
          className="h-auto min-h-8 w-full justify-between font-normal whitespace-normal"
        >
          <span className="flex flex-wrap gap-1">
            {names.map((n) => (
              <Badge key={n} variant="secondary">
                {n}
              </Badge>
            ))}
            {names.length === 0 && (
              <span className="text-muted-foreground">
                {t("person.choose")}
              </span>
            )}
          </span>
          <ChevronDown className="text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="flex flex-col gap-3">
        {(all || value === ALL_STORES) &&
          option(
            "all",
            t("person.allStores"),
            value === ALL_STORES,
            value === ALL_STORES ? "" : ALL_STORES
          )}
        {value !== ALL_STORES &&
          stores.map((s) =>
            option(
              s.id,
              s.name,
              ids.includes(s.id),
              (ids.includes(s.id)
                ? ids.filter((x) => x !== s.id)
                : [...ids, s.id]
              ).join(",")
            )
          )}
      </PopoverContent>
    </Popover>
  )
}
