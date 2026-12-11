import {
  Ban,
  ChevronDown,
  Columns3,
  Download,
  ListFilter,
  Mail,
  Plus,
  RotateCw,
  Search,
  Store,
  TableProperties,
  UserCog,
  type LucideIcon,
} from "lucide-react"
import { useState } from "react"
import { Link, useNavigate } from "react-router"

import { useAccess } from "@/app/access"
import { AddPerson } from "@/components/add-person"
import { EditTable } from "@/components/edit-table"
import { Organization } from "@/components/organization"
import { PeopleViews } from "@/components/people-views"
import {
  PersonMenu,
  usePersonActions,
  type PersonActions,
} from "@/components/person-actions"
import { PersonStatus } from "@/components/person-status"
import { LoadFailed, Loading } from "@/components/status"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import routes from "@/config/routes.json"
import { locale, t, type TextKey } from "@/i18n"
import { normalize } from "@/lib/contacts"
import { downloadCsv } from "@/lib/csv"
import {
  INACTIVE,
  statusOf,
  useOverview,
  type Member,
  type Overview,
} from "@/lib/permissions"
import { initials } from "@/lib/person"

const COLUMNS = ["role", "stores", "hired", "status"] as const
type Column = (typeof COLUMNS)[number]
const COLUMN_NAME: Record<Column, TextKey> = {
  role: "person.role",
  stores: "person.stores",
  hired: "people.hired",
  status: "people.access",
}
type Config = { columns: Column[]; role: string; store: string; status: string }
const BASE: Config = {
  columns: [...COLUMNS],
  role: "any",
  store: "any",
  status: "any",
}

const roleOf = (m: Member, data: Overview) =>
  data.roles.find((r) => r.id === m.role_id)?.name ?? t("common.nothing")

const everyStore = (m: Member) => m.is_admin || m.all_stores
const storesOf = (m: Member, data: Overview) =>
  everyStore(m)
    ? t("person.allStores")
    : data.stores
        .filter((s) => m.stores.includes(s.id))
        .map((s) => s.name)
        .join(", ") || t("common.nothing")

const statusName = (m: Member) => t(`status.${statusOf(m)}`)

const DAY = 86400000
/** "3 months ago" */
function sinceText(iso: string) {
  const [y, m, d] = iso.split("-").map(Number)
  const now = new Date()
  const days = Math.round(
    (Date.UTC(y, m - 1, d) -
      Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) /
      DAY
  )
  const text = new Intl.RelativeTimeFormat(locale(), { numeric: "auto" })
  const n = Math.abs(days)
  if (n < 31) return text.format(days, "day")
  if (n < 365) return text.format(Math.trunc(days / 30.44) || 1, "month")
  return text.format(Math.trunc(days / 365.25) || Math.sign(days), "year")
}
const dayText = (iso: string) =>
  new Date(iso).toLocaleDateString(locale(), { day: "numeric", month: "short" })

export function PeoplePage() {
  const go = useNavigate()
  const access = useAccess()
  const { data, failed, reload } = useOverview(access.company_id)
  const [search, setSearch] = useState("")
  const [viewId, setViewId] = useState<string>()
  const [changed, setChanged] = useState<Config>()
  const [chosen, setChosen] = useState<string[]>([])
  const [adding, setAdding] = useState(false)
  const [searching, setSearching] = useState(false)
  const [editing, setEditing] = useState<string[]>()
  const actions = usePersonActions(data, reload)

  // It opens in the default view, until another one is picked.
  const current = viewId ?? data?.views.find((v) => v.is_default)?.id ?? ""
  const saved = data?.views.find((v) => v.id === current)?.config
  const config: Config = changed ?? { ...BASE, ...saved }
  const change = (c: Partial<Config>) => setChanged({ ...config, ...c })

  const rows =
    data?.members.filter((m) => {
      const is = statusOf(m)
      return (
        !m.external &&
        normalize(m.name).includes(normalize(search.trim())) &&
        (config.role === "any" || config.role === m.role_id) &&
        (config.store === "any" ||
          everyStore(m) ||
          m.stores.includes(config.store)) &&
        // Whoever left only shows when asked for.
        (config.status === "any"
          ? is !== "deactivated"
          : config.status === is ||
            (config.status === "inactive" && is !== "active"))
      )
    }) ?? []
  const picked = rows.filter((m) => chosen.includes(m.id))
  const columns = COLUMNS.filter((c) => config.columns.includes(c))
  const filters = [config.role, config.store, config.status].filter(
    (v) => v !== "any"
  ).length

  const exportRows = (list: Member[]) => {
    if (!data) return
    downloadCsv("people.csv", [
      [t("people.employee"), ...columns.map((c) => t(COLUMN_NAME[c]))],
      ...list.map((m) => [
        m.name,
        ...columns.map(
          (c) =>
            ({
              role: roleOf(m, data),
              stores: storesOf(m, data),
              hired: m.hired ?? "",
              status: statusName(m),
            })[c]
        ),
      ]),
    ])
  }

  const filter = (
    label: TextKey,
    key: "role" | "store" | "status",
    options: { id: string; name: string }[]
  ) => (
    <Field>
      <FieldLabel htmlFor={"filter-" + key}>{t(label)}</FieldLabel>
      <Select value={config[key]} onValueChange={(v) => change({ [key]: v })}>
        <SelectTrigger id={"filter-" + key}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.id} value={o.id}>
              {o.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )

  const cell = (c: Column, m: Member, data: Overview) => {
    if (c === "role") return roleOf(m, data)
    if (c === "stores") return storesOf(m, data)
    if (c === "hired") return m.hired ? sinceText(m.hired) : t("common.nothing")
    return (
      <div className="flex flex-col items-start gap-1">
        <PersonStatus status={statusOf(m)} />
        {m.status === "invited" && m.invite && <InviteDates {...m.invite} />}
      </div>
    )
  }

  if (data && editing)
    return (
      <EditTable
        ids={editing}
        data={data}
        onCancel={() => setEditing(undefined)}
        onSaved={() => {
          setEditing(undefined)
          setChosen([])
          reload()
        }}
      />
    )
  return (
    <>
      <Organization tab="people" />
      {failed && <LoadFailed retry={reload} />}
      {!data && !failed && <Loading />}
      {data && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  size={filters > 0 ? "default" : "icon"}
                  aria-label={t("people.filter")}
                >
                  <ListFilter />
                  {filters > 0 && filters}
                </Button>
              </PopoverTrigger>
              <PopoverContent align="start" className="flex flex-col gap-4">
                {filter("person.role", "role", [
                  { id: "any", name: t("people.anyRole") },
                  ...data.roles,
                ])}
                {filter("person.stores", "store", [
                  { id: "any", name: t("people.anyStore") },
                  ...data.stores,
                ])}
                {filter("people.access", "status", [
                  { id: "any", name: t("people.anyStatus") },
                  { id: "active", name: t("status.active") },
                  { id: "inactive", name: t("status.inactive") },
                  ...INACTIVE.map((s) => ({
                    id: s,
                    name: t(`status.${s}`),
                  })),
                ])}
                {filters > 0 && (
                  <Button
                    variant="outline"
                    onClick={() =>
                      change({ role: "any", store: "any", status: "any" })
                    }
                  >
                    {t("people.clear")}
                  </Button>
                )}
              </PopoverContent>
            </Popover>
            <PeopleViews
              data={data}
              current={current}
              config={config}
              onPick={(id) => {
                setViewId(id)
                setChanged(undefined)
              }}
              onChanged={reload}
            />
            <div className="flex flex-1 flex-wrap items-center justify-end gap-2">
              {searching || search ? (
                <Input
                  type="search"
                  className="w-full sm:w-64"
                  aria-label={t("people.search")}
                  placeholder={t("people.search")}
                  autoFocus
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onBlur={() => setSearching(false)}
                />
              ) : (
                <Button
                  variant="outline"
                  size="icon"
                  aria-label={t("people.searchOpen")}
                  onClick={() => setSearching(true)}
                >
                  <Search />
                </Button>
              )}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label={t("people.columns")}
                  >
                    <Columns3 />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-auto">
                  {COLUMNS.map((c) => (
                    <DropdownMenuCheckboxItem
                      key={c}
                      checked={columns.includes(c)}
                      onSelect={(e) => e.preventDefault()}
                      onCheckedChange={(on) =>
                        change({
                          columns: COLUMNS.filter((x) =>
                            x === c ? on : columns.includes(x)
                          ),
                        })
                      }
                    >
                      {t(COLUMN_NAME[c])}
                    </DropdownMenuCheckboxItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              {data.can_export && (
                <Button variant="outline" onClick={() => exportRows(rows)}>
                  <Download />
                  {t("people.export")}
                </Button>
              )}
              {data.can_add && (
                <Button onClick={() => setAdding(true)}>
                  <Plus />
                  {t("people.add")}
                </Button>
              )}
            </div>
          </div>
          {picked.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-muted p-2">
              <span className="px-2 font-medium">
                {t("bulk.selected", { n: picked.length })}
              </span>
              {data.can_bulk && (
                <Button
                  variant="outline"
                  disabled={!picked.some((m) => m.can_bulk)}
                  onClick={() =>
                    setEditing(
                      picked.filter((m) => m.can_bulk).map((m) => m.id)
                    )
                  }
                >
                  <TableProperties />
                  {t("bulk.edit")}
                </Button>
              )}
              <BulkMenu
                picked={picked}
                data={data}
                actions={actions}
                onExport={() => exportRows(picked)}
              />
              <Button
                variant="ghost"
                className="ml-auto"
                onClick={() => setChosen([])}
              >
                {t("people.clear")}
              </Button>
            </div>
          )}
          {actions.windows}
          <div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>
                    <Checkbox
                      aria-label={t("people.selectAll")}
                      checked={
                        picked.length === 0
                          ? false
                          : picked.length === rows.length || "indeterminate"
                      }
                      onCheckedChange={(on) =>
                        setChosen(on === true ? rows.map((m) => m.id) : [])
                      }
                    />
                  </TableHead>
                  <TableHead>{t("people.employee")}</TableHead>
                  {columns.map((c) => (
                    <TableHead key={c}>{t(COLUMN_NAME[c])}</TableHead>
                  ))}
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((m) => {
                  const to = `/${routes.person}?id=${m.id}`
                  return (
                    <TableRow
                      key={m.id}
                      className="cursor-pointer"
                      data-state={
                        chosen.includes(m.id) ? "selected" : undefined
                      }
                      onClick={() => go(to)}
                    >
                      <TableCell onClick={(e) => e.stopPropagation()}>
                        <Checkbox
                          aria-label={t("people.select", { name: m.name })}
                          checked={chosen.includes(m.id)}
                          onCheckedChange={(on) =>
                            setChosen(
                              on === true
                                ? [...chosen, m.id]
                                : chosen.filter((x) => x !== m.id)
                            )
                          }
                        />
                      </TableCell>
                      <TableCell className="font-medium">
                        <Link
                          to={to}
                          className="flex items-center gap-2"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Avatar aria-hidden>
                            <AvatarFallback>{initials(m.name)}</AvatarFallback>
                          </Avatar>
                          {m.name}
                        </Link>
                      </TableCell>
                      {columns.map((c) => (
                        <TableCell key={c} className="whitespace-normal">
                          {cell(c, m, data)}
                        </TableCell>
                      ))}
                      <TableCell
                        className="text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <PersonMenu member={m} data={data} actions={actions} />
                      </TableCell>
                    </TableRow>
                  )
                })}
                {rows.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={columns.length + 3}>
                      {t("people.empty")}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          {adding && (
            <AddPerson
              data={data}
              onClose={() => setAdding(false)}
              onAdded={(i) => {
                setAdding(false)
                actions.showInvites(i ? [i] : [])
                reload()
              }}
            />
          )}
        </>
      )}
    </>
  )
}

function InviteDates({ sent, expires, failed }: NonNullable<Member["invite"]>) {
  const late = new Date(expires) < new Date()
  return (
    <span className="text-xs text-muted-foreground">
      {t("invite.sentOn", { date: dayText(sent) })} ·{" "}
      {failed
        ? t("invite.failedOn", { date: dayText(failed) })
        : t(late ? "invite.expiredOn" : "invite.expiresOn", {
            date: dayText(expires),
          })}
    </span>
  )
}

/** What can be done to everyone selected. Each action goes to the ones it applies to. */
function BulkMenu({
  picked,
  data,
  actions,
  onExport,
}: {
  picked: Member[]
  data: Overview
  actions: PersonActions
  onExport: () => void
}) {
  const invitable = (s: Member["status"]) =>
    picked.filter((m) => m.can_invite && m.status === s)
  // Nobody changes their own access.
  const others = picked.filter((m) => !m.is_me)
  const item = (
    Icon: LucideIcon,
    label: TextKey,
    members: Member[],
    run: (members: Member[]) => void
  ) => (
    <DropdownMenuItem
      disabled={members.length === 0}
      onSelect={() => run(members)}
    >
      <Icon />
      {t(label)}
    </DropdownMenuItem>
  )
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline">
          {t("people.actions")}
          <ChevronDown />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-auto">
        {data.can_add &&
          item(Mail, "invite.sendOne", invitable("notInvited"), actions.invite)}
        {data.can_add &&
          item(RotateCw, "invite.resend", invitable("invited"), actions.invite)}
        {data.can_edit &&
          item(UserCog, "people.changeRole", others, actions.changeRole)}
        {data.can_edit &&
          item(Store, "bulk.addToStore", others, actions.addToStore)}
        {data.can_export && item(Download, "bulk.export", picked, onExport)}
        {picked.some((m) => m.can_deactivate) && (
          <>
            <DropdownMenuSeparator />
            {/* Works with part C. */}
            <DropdownMenuItem variant="destructive" disabled>
              <Ban />
              {t("person.deactivate")}
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
