import { useState } from "react"

import { useMaybeAccess } from "@/app/access"
import { ContractDialog } from "@/areas/organization/contract-dialog"
import { StoresInput } from "@/areas/organization/stores-input"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { t } from "@/i18n"
import { contractOptions } from "@/lib/contracts"
import { numberText, type PersonField } from "@/lib/person"

export type Named = { id: string; name: string }

const ADD = "__add_contract_type"

/** The control of one field of a person. The value is always a text. */
export function FieldInput({
  field: f,
  id,
  label,
  value,
  onChange,
  roles = [],
  stores = [],
  flat,
  autoFocus,
}: {
  field: PersonField
  id?: string
  /** Without a visible label. */
  label?: string
  value: string
  onChange: (v: string) => void
  roles?: Named[]
  stores?: Named[]
  /** Inside a table. */
  flat?: boolean
  autoFocus?: boolean
}) {
  const access = useMaybeAccess()
  const [adding, setAdding] = useState(false)
  if (f.kind === "stores")
    return (
      <StoresInput
        id={id}
        label={label}
        value={value}
        onChange={onChange}
        stores={stores}
        flat={flat}
      />
    )
  const options: Named[] | undefined =
    f.kind === "role"
      ? roles
      : f.kind === "contract"
        ? contractOptions()
        : f.custom?.type === "choice"
          ? f.custom.options.map((o) => ({ id: o, name: o }))
          : undefined
  const bare = flat ? "w-full rounded-none border-0 shadow-none" : undefined
  // Only who can add a contract type sees the option.
  const canAdd = f.kind === "contract" && !!access?.is_admin
  if (options)
    return (
      <>
        <Select
          value={value}
          onValueChange={(v) => (v === ADD ? setAdding(true) : onChange(v))}
        >
          <SelectTrigger id={id} aria-label={label} className={bare}>
            <SelectValue placeholder={flat ? undefined : t("person.choose")} />
          </SelectTrigger>
          <SelectContent>
            {options.map((o) => (
              <SelectItem key={o.id} value={o.id}>
                {o.name}
              </SelectItem>
            ))}
            {canAdd && (
              <>
                <SelectSeparator />
                <SelectItem value={ADD}>{t("contracts.addOption")}</SelectItem>
              </>
            )}
          </SelectContent>
        </Select>
        {adding && (
          <ContractDialog
            onClose={() => setAdding(false)}
            onSaved={(id) => {
              setAdding(false)
              onChange(id)
            }}
          />
        )}
      </>
    )
  if (f.custom?.type === "long_text" && !flat)
    return (
      <Textarea
        id={id}
        aria-label={label}
        maxLength={4000}
        autoFocus={autoFocus}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    )
  const number =
    f.kind === "money" || f.kind === "hours" || f.custom?.type === "number"
  return (
    <Input
      id={id}
      aria-label={label}
      className={bare}
      type={
        f.kind === "date" || f.custom?.type === "date"
          ? "date"
          : f.kind === "email" || f.kind === "tel"
            ? f.kind
            : "text"
      }
      inputMode={number ? "decimal" : undefined}
      autoComplete="off"
      autoFocus={autoFocus}
      maxLength={f.kind === "tel" ? 25 : 200}
      placeholder={f.placeholder && !flat ? t(f.placeholder) : undefined}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onBlur={() => number && onChange(numberText(value))}
    />
  )
}
