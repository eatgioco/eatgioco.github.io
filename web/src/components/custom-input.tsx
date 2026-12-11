import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { t } from "@/i18n"
import type { CustomField } from "@/lib/permissions"

/** One custom field, to fill in. */
export function CustomInput({
  field: f,
  value,
  onChange,
}: {
  field: CustomField
  value: string
  onChange: (v: string) => void
}) {
  const id = "custom-" + f.id
  return (
    <Field>
      <FieldLabel htmlFor={id}>
        {f.title}
        {f.required && " *"}
      </FieldLabel>
      {f.type === "choice" ? (
        <Select value={value} onValueChange={onChange}>
          <SelectTrigger id={id}>
            <SelectValue placeholder={t("person.choose")} />
          </SelectTrigger>
          <SelectContent>
            {f.options.map((o) => (
              <SelectItem key={o} value={o}>
                {o}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : f.type === "long_text" ? (
        <Textarea
          id={id}
          maxLength={4000}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <Input
          id={id}
          type={f.type === "date" ? "date" : "text"}
          inputMode={f.type === "number" ? "decimal" : undefined}
          maxLength={200}
          value={value}
          onChange={(e) =>
            onChange(
              f.type === "number"
                ? e.target.value.replace(",", ".").replace(/[^\d.-]/g, "")
                : e.target.value
            )
          }
        />
      )}
    </Field>
  )
}
