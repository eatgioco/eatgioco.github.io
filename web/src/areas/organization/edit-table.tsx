import {
  contractOptions,
  keepContractTypes,
  type ContractType,
} from "@/lib/contracts"
import { ArrowDownUp } from "lucide-react"
import { useCallback, useState } from "react"

import { useAccess } from "@/app/access"
import { useAccessChange } from "@/areas/organization/access-change"
import { FieldInput, type Named } from "@/components/field-input"
import { LoadFailed, Loading } from "@/components/status"
import { Button } from "@/components/button"
import { ColumnsMenu } from "@/components/columns-menu"
import { useConfirm } from "@/components/confirm"
import { FilterButton } from "@/components/filter-button"
import { PageHeader } from "@/components/page-header"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/table"
import routes from "@/config/routes.json"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Field, FieldLabel } from "@/components/ui/field"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { t, type TextKey } from "@/i18n"
import { normalize } from "@/lib/text"
import {
  ADMINISTRATOR,
  type CustomField,
  type Overview,
} from "@/lib/permissions"
import {
  ALL_STORES,
  canChange,
  customFields,
  fieldName,
  fieldsOf,
  FIELDS,
  numberText,
  shown,
  storeIds,
  toSave,
  valueOf,
  type Group,
  type Person,
  type PersonField,
} from "@/lib/person"
import { supabase } from "@/lib/supabase"
import { useLoad } from "@/lib/use-load"

const GROUPS: { id: Group; name: TextKey }[] = [
  { id: "general", name: "bulk.general" },
  { id: "hr", name: "add.hr" },
  { id: "agreement", name: "add.agreement" },
  { id: "custom", name: "fields.title" },
]
const EMPLOYEE = "name"

/** Several people in one table, as in a spreadsheet. Nothing is saved until "Save changes". */
export function EditTable({
  ids,
  data,
  onCancel,
  onSaved,
}: {
  ids: string[]
  data: Overview
  onCancel: () => void
  onSaved: () => void
}) {
  const access = useAccess()
  const company = access.company_id
  const list = ids.join(",")
  const {
    data: table,
    failed,
    reload,
  } = useLoad(
    useCallback(async () => {
      const { data, error } = await supabase.rpc("people_table", {
        p_company: company,
        p_members: list.split(","),
      })
      if (error) throw error
      const d = data as {
        custom_fields: CustomField[]
        contract_types: ContractType[]
        people: Person[]
      }
      keepContractTypes(d.contract_types)
      return d
    }, [company, list])
  )
  const [edits, setEdits] = useState<Record<string, Record<string, string>>>({})
  const [on, setOn] = useState(fieldsOf("general").map((f) => f.key))
  const [filter, setFilter] = useState({ role: "any", store: "any" })
  const [sort, setSort] = useState({ by: EMPLOYEE, way: "asc" })
  const [active, setActive] = useState<{ row: number; key: string }>()
  const [fillTo, setFillTo] = useState<number>()
  const { send, busy, dialog } = useAccessChange(onSaved, "save_people")

  const all = [...FIELDS, ...customFields(table?.custom_fields ?? [])]
  const columns = all.filter((f) => on.includes(f.key))
  const names = { roles: data.roles, stores: data.stores }
  const roles: Named[] = data.roles.filter((r) => r.key !== ADMINISTRATOR)
  const editable = (p: Person, f: PersonField) =>
    canChange(p, f) && !(f.kind === "role" && p.is_admin)
  const now = (p: Person, f: PersonField) =>
    edits[p.id]?.[f.key] ?? valueOf(p, f)

  const sortField = all.find((f) => f.key === sort.by)
  const sortValue = (p: Person) =>
    !sortField
      ? normalize(p.name)
      : sortField.kind === "date"
        ? valueOf(p, sortField)
        : normalize(shown(sortField, valueOf(p, sortField), names))
  const rows = (table?.people ?? [])
    .filter(
      (p) =>
        (filter.role === "any" || p.role_id === filter.role) &&
        (filter.store === "any" ||
          p.all_stores ||
          p.stores.some((s) => s.id === filter.store))
    )
    .sort(
      (a, b) =>
        sortValue(a).localeCompare(sortValue(b), undefined, { numeric: true }) *
        (sort.way === "asc" ? 1 : -1)
    )

  // Only what is different from what was there.
  const changed = (table?.people ?? []).flatMap((p) =>
    all
      .filter(
        (f) =>
          f.key in (edits[p.id] ?? {}) && edits[p.id][f.key] !== valueOf(p, f)
      )
      .map((f) => ({ p, f }))
  )
  const isChanged = (p: Person, f: PersonField) =>
    changed.some((c) => c.p.id === p.id && c.f.key === f.key)
  const set = (cells: { p: Person; f: PersonField; v: string }[]) =>
    setEdits((old) => {
      const next = { ...old }
      for (const { p, f, v } of cells)
        if (editable(p, f)) next[p.id] = { ...next[p.id], [f.key]: v }
      return next
    })

  /** Text copied from another spreadsheet, from this cell to the right and down. */
  const paste = (e: React.ClipboardEvent, row: number, col: number) => {
    const lines = e.clipboardData
      .getData("text/plain")
      .replace(/\r/g, "")
      .replace(/\n$/, "")
      .split("\n")
      .map((l) => l.split("\t"))
    const f = columns[col]
    // A single value in a text cell: the browser pastes it where the cursor is.
    if (
      lines.length === 1 &&
      lines[0].length === 1 &&
      e.target instanceof HTMLInputElement &&
      e.target.type !== "date"
    )
      return
    if (!f) return
    e.preventDefault()
    set(
      lines.flatMap((cells, y) =>
        cells.flatMap((text, x) => {
          const p = rows[row + y]
          const g = columns[col + x]
          const v = p && g && read(g, text, roles, data.stores)
          return v === undefined ? [] : [{ p, f: g, v }]
        })
      )
    )
  }
  const rowAt = (e: React.PointerEvent) =>
    Number(
      document
        .elementFromPoint(e.clientX, e.clientY)
        ?.closest<HTMLElement>("[data-row]")?.dataset.row ?? NaN
    )

  const confirm = useConfirm()
  // Leaving with changes not saved asks first.
  const leave = () =>
    changed.length === 0
      ? onCancel()
      : confirm.ask(t("bulk.leaveUnsaved"), onCancel, "bulk.discard")

  const save = () =>
    void send({
      bulk: true,
      changes: [...new Set(changed.map((c) => c.p.id))].map((id) => ({
        member: id,
        fields: toSave(
          changed
            .filter((c) => c.p.id === id)
            .map(({ p, f }) => [f, edits[p.id][f.key]])
        ),
      })),
    })

  const pickFilter = (
    key: "role" | "store",
    label: TextKey,
    any: TextKey,
    options: Named[]
  ) => (
    <Field>
      <FieldLabel htmlFor={"table-" + key}>{t(label)}</FieldLabel>
      <Select
        value={filter[key]}
        onValueChange={(v) => setFilter({ ...filter, [key]: v })}
      >
        <SelectTrigger id={"table-" + key}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {[{ id: "any", name: t(any) }, ...options].map((o) => (
            <SelectItem key={o.id} value={o.id}>
              {o.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )

  return (
    <>
      <PageHeader
        section={{
          label: t("org.title"),
          to: "/" + routes.people,
          onClick: (e) => {
            e.preventDefault()
            leave()
          },
        }}
        title={t("bulk.edit")}
        sub={
          t(ids.length === 1 ? "bulk.person" : "bulk.people", {
            n: ids.length,
          }) +
          " · " +
          t(changed.length === 1 ? "bulk.change" : "bulk.changes", {
            n: changed.length,
          })
        }
        actions={
          <div className="flex gap-2">
            <Button variant="outline" onClick={leave}>
              {t("common.cancel")}
            </Button>
            <Button disabled={busy || changed.length === 0} onClick={save}>
              {t(busy ? "common.saving" : "common.save")}
            </Button>
          </div>
        }
      />
      {dialog}
      {confirm.dialog}
      {failed && <LoadFailed retry={reload} />}
      {!table && !failed && <Loading />}
      {table && (
        <>
          <div className="flex flex-wrap gap-2">
            <FilterButton
              count={Object.values(filter).filter((v) => v !== "any").length}
            >
              {pickFilter("role", "person.role", "people.anyRole", data.roles)}
              {pickFilter(
                "store",
                "person.stores",
                "people.anyStore",
                data.stores
              )}
            </FilterButton>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline">
                  <ArrowDownUp />
                  {t("bulk.sort")}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-auto">
                <DropdownMenuRadioGroup
                  value={sort.by}
                  onValueChange={(by) => setSort({ ...sort, by })}
                >
                  <DropdownMenuRadioItem value={EMPLOYEE}>
                    {t("people.employee")}
                  </DropdownMenuRadioItem>
                  {columns.map((f) => (
                    <DropdownMenuRadioItem key={f.key} value={f.key}>
                      {fieldName(f)}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
                <DropdownMenuSeparator />
                <DropdownMenuRadioGroup
                  value={sort.way}
                  onValueChange={(way) => setSort({ ...sort, way })}
                >
                  <DropdownMenuRadioItem value="asc">
                    {t("bulk.ascending")}
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="desc">
                    {t("bulk.descending")}
                  </DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
            <ColumnsMenu
              groups={GROUPS.map((g) => ({
                name: t(g.name),
                columns: all
                  .filter((f) => f.group === g.id)
                  .map((f) => ({ key: f.key, name: fieldName(f) })),
              })).filter((g) => g.columns.length > 0)}
              on={on}
              onChange={setOn}
            />
          </div>
          <Table>
            <TableHeader>
              <TableRow className="bg-muted">
                <TableHead className="border">{t("people.employee")}</TableHead>
                {columns.map((f) => (
                  <TableHead key={f.key} className="border">
                    {fieldName(f)}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((p, row) => (
                <TableRow key={p.id} data-row={row}>
                  <TableHead scope="row" className="border bg-muted">
                    {p.name}
                  </TableHead>
                  {columns.map((f, col) => {
                    const can = editable(p, f)
                    const value = now(p, f)
                    const here =
                      active?.key === f.key && active.row === row && can
                    const filling =
                      active?.key === f.key &&
                      fillTo !== undefined &&
                      row > active.row &&
                      row <= fillTo
                    return (
                      <TableCell
                        key={f.key}
                        data-changed={isChanged(p, f) || undefined}
                        data-readonly={!can || undefined}
                        data-filling={filling || undefined}
                        className="relative min-w-40 border p-0 data-changed:bg-ring/30 data-filling:bg-accent data-readonly:bg-muted"
                        onFocusCapture={() => setActive({ row, key: f.key })}
                        onPaste={(e) => paste(e, row, col)}
                        onCopy={(e) => {
                          if (e.target instanceof HTMLInputElement) return
                          e.preventDefault()
                          e.clipboardData.setData(
                            "text/plain",
                            shown(f, value, names)
                          )
                        }}
                      >
                        {can ? (
                          <FieldInput
                            field={f}
                            flat
                            id={`cell-${p.id}-${f.key}`}
                            label={`${fieldName(f)}: ${p.name}`}
                            value={value}
                            onChange={(v) => set([{ p, f, v }])}
                            roles={roles}
                            stores={data.stores}
                          />
                        ) : (
                          <span className="p-2 text-muted-foreground">
                            {shown(f, value, names)}
                          </span>
                        )}
                        {here && (
                          <span
                            aria-hidden
                            data-slot="fill"
                            className="absolute -right-1 -bottom-1 z-10 size-2.5 cursor-crosshair touch-none border bg-primary"
                            onPointerDown={(e) => {
                              e.preventDefault()
                              e.currentTarget.setPointerCapture(e.pointerId)
                              setFillTo(row)
                            }}
                            onPointerMove={(e) => {
                              if (fillTo === undefined) return
                              const to = rowAt(e)
                              if (to >= row) setFillTo(to)
                            }}
                            onPointerUp={() => {
                              if (fillTo !== undefined)
                                set(
                                  rows
                                    .slice(row + 1, fillTo + 1)
                                    .map((x) => ({ p: x, f, v: value }))
                                )
                              setFillTo(undefined)
                            }}
                            onPointerCancel={() => setFillTo(undefined)}
                          />
                        )}
                      </TableCell>
                    )
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {rows.length === 0 && <p>{t("people.empty")}</p>}
        </>
      )}
    </>
  )
}

/** A pasted text as a value of the field; undefined when it is not one. */
function read(
  f: PersonField,
  text: string,
  roles: Named[],
  stores: Named[]
): string | undefined {
  const v = text.trim()
  const find = (list: Named[], name: string) =>
    list.find((x) => normalize(x.name) === normalize(name.trim()))?.id
  if (f.kind === "role") return find(roles, v)
  if (f.kind === "stores") {
    if (normalize(v) === normalize(t("person.allStores"))) return ALL_STORES
    const ids = v.split(/[,;]/).map((s) => find(stores, s))
    return ids.every((id) => id) ? storeIds(ids.join(",")).join(",") : undefined
  }
  if (!v) return ""
  if (f.kind === "contract") return find(contractOptions(), v)
  if (f.custom?.type === "choice")
    return f.custom.options.find((o) => normalize(o) === normalize(v))
  if (f.kind === "date" || f.custom?.type === "date") {
    if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v
    const d = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(v)
    return d
      ? `${d[3]}-${d[2].padStart(2, "0")}-${d[1].padStart(2, "0")}`
      : undefined
  }
  if (f.kind === "money" || f.kind === "hours" || f.custom?.type === "number")
    return numberText(v)
  return v
}
