import { useEffect, useState } from "react"

import { useAccess } from "@/app/access"
import { PageHeader } from "@/components/page-header"
import { LoadFailed, Loading } from "@/components/status"
import { Button } from "@/components/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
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
import {
  permissionName,
  useOverview,
  valueName,
  type Grants,
  type Visibility,
} from "@/lib/permissions"
import { supabase } from "@/lib/supabase"

const KINDS = [
  "role_created",
  "role_edited",
  "role_deleted",
  "person_added",
  "person_removed",
  "exception_given",
  "exception_removed",
  "stores_changed",
  "activated",
  "deactivated",
] as const
type State = {
  name?: string
  grants?: Grants
  visibility?: Visibility
  names?: string[]
  all_stores?: boolean
}
type Row = {
  id: number
  at: string
  actor_name: string
  kind: (typeof KINDS)[number]
  role_name: string | null
  member_name: string | null
  before: State | null
  after: State | null
}
const ANY = "any"
const PAGE = 50
/** The first moment of a day of this device, some days later. */
const dayStart = (day: string, later = 0) => {
  const [y, m, d] = day.split("-").map(Number)
  return day ? new Date(y, m - 1, d + later).toISOString() : null
}

/** Every change of access: who made it, when, and what it was before and after. */
export function AccessHistoryPage() {
  const access = useAccess()
  const { data } = useOverview(access.company_id)
  const [filters, setFilters] = useState({
    from: "",
    to: "",
    role: ANY,
    member: ANY,
    kind: ANY,
  })
  const [rows, setRows] = useState<Row[]>()
  const [more, setMore] = useState(false)
  const [failed, setFailed] = useState(false)
  const [turn, setTurn] = useState(0)
  const [open, setOpen] = useState<Row>()

  const ask = async (before: number | null) => {
    const only = (v: string) => (v === ANY ? null : v)
    const { data, error } = await supabase.rpc("access_history", {
      p_company: access.company_id,
      p_from: dayStart(filters.from),
      p_to: dayStart(filters.to, 1),
      p_role: only(filters.role),
      p_member: only(filters.member),
      p_kind: only(filters.kind),
      p_before: before,
    })
    if (error) throw error
    return data as Row[]
  }
  const show = (next: Row[], old: Row[] = []) => {
    setRows([...old, ...next])
    setMore(next.length === PAGE)
    setFailed(false)
  }
  useEffect(() => {
    let alive = true
    ask(null).then(
      (r) => alive && show(r),
      () => alive && setFailed(true)
    )
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only what changes the question
  }, [filters, turn, access.company_id])

  const loadMore = () =>
    ask(rows!.at(-1)!.id).then(
      (r) => show(r, rows),
      () => setFailed(true)
    )
  const date = (key: "from" | "to", label: TextKey) => (
    <Field className="w-auto">
      <FieldLabel htmlFor={key}>{t(label)}</FieldLabel>
      <Input
        id={key}
        type="date"
        value={filters[key]}
        onChange={(e) => setFilters({ ...filters, [key]: e.target.value })}
      />
    </Field>
  )
  const list = (
    key: "role" | "member" | "kind",
    label: TextKey,
    any: TextKey,
    options: { id: string; name: string }[]
  ) => (
    <Field className="w-auto">
      <FieldLabel htmlFor={key}>{t(label)}</FieldLabel>
      <Select
        value={filters[key]}
        onValueChange={(v) => setFilters({ ...filters, [key]: v })}
      >
        <SelectTrigger id={key}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ANY}>{t(any)}</SelectItem>
          {options.map((o) => (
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
        path={[
          { label: t("org.title"), to: "/" + routes.people },
          { label: t("roles.title"), to: "/" + routes.roles },
        ]}
        title={t("history.title")}
      />
      <div className="flex flex-wrap gap-2">
        {date("from", "history.from")}
        {date("to", "history.to")}
        {list("role", "person.role", "people.anyRole", data?.roles ?? [])}
        {list(
          "member",
          "history.person",
          "history.anyPerson",
          data?.members ?? []
        )}
        {list(
          "kind",
          "history.kind",
          "history.anyKind",
          KINDS.map((k) => ({ id: k, name: t(`historyKind.${k}`) }))
        )}
      </div>
      {failed && <LoadFailed retry={() => setTurn(turn + 1)} />}
      {!rows && !failed && <Loading />}
      {rows && (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("history.when")}</TableHead>
                <TableHead>{t("history.who")}</TableHead>
                <TableHead>{t("history.what")}</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>
                    {new Date(r.at).toLocaleString(locale(), {
                      dateStyle: "short",
                      timeStyle: "short",
                    })}
                  </TableCell>
                  <TableCell>{r.actor_name || t("common.nothing")}</TableCell>
                  <TableCell className="whitespace-normal">
                    {sentence(r)}
                  </TableCell>
                  <TableCell className="text-right">
                    {(r.before || r.after) && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setOpen(r)}
                      >
                        {t("history.details")}
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
              {rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4}>{t("history.empty")}</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}
      {more && (
        <Button variant="outline" className="self-start" onClick={loadMore}>
          {t("history.more")}
        </Button>
      )}
      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(undefined)}>
        {open && (
          <DialogContent
            aria-describedby={undefined}
            className="max-h-[85svh] overflow-y-auto"
          >
            <DialogHeader>
              <DialogTitle>{sentence(open)}</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 sm:grid-cols-2">
              <Side heading="history.before" state={open.before} />
              <Side heading="history.after" state={open.after} />
            </div>
          </DialogContent>
        )}
      </Dialog>
    </>
  )
}

const sentence = (r: Row) =>
  t(`historyText.${r.kind}`, {
    role: r.role_name ?? "",
    person: r.member_name ?? "",
  })

function Side({ heading, state }: { heading: TextKey; state: State | null }) {
  const names = state?.names?.join(", ")
  const lines = state
    ? [
        state.name,
        state.visibility &&
          `${t("visibility.title")}: ${t(`visibility.${state.visibility}`)}` +
            (names ? ` (${names})` : ""),
        "all_stores" in state &&
          (state.all_stores
            ? t("person.allStores")
            : names || t("common.nothing")),
        ...Object.entries(state.grants ?? {}).map(
          ([k, v]) => `${t(permissionName(k))}: ${t(valueName(v))}`
        ),
      ].filter((x) => !!x)
    : []
  return (
    <div>
      <p className="text-sm text-muted-foreground">{t(heading)}</p>
      <ul>
        {lines.map((l) => (
          <li key={String(l)}>{l}</li>
        ))}
        {lines.length === 0 && <li>{t("common.nothing")}</li>}
      </ul>
    </div>
  )
}
