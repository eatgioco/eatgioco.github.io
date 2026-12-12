import { EllipsisVertical, Plus } from "lucide-react"
import { useState } from "react"
import { Link, Navigate, useSearchParams } from "react-router"

import { useAccess } from "@/app/access"
import { useAccessChange } from "@/components/access-change"
import { PageHeader } from "@/components/page-header"
import { MoveDialog } from "@/components/move-dialog"
import { PermissionList } from "@/components/permission-list"
import { PersonStatus } from "@/components/person-status"
import { RoleMenu } from "@/components/role-menu"
import { LoadFailed, Loading } from "@/components/status"
import { Button } from "@/components/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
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
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/page-tabs"
import routes from "@/config/routes.json"
import { t, type TextKey } from "@/i18n"
import { normalize } from "@/lib/contacts"
import {
  ADMINISTRATOR,
  choicesIn,
  onlyOn,
  sameGrants,
  setGrant,
  statusOf,
  useOverview,
  VISIBILITIES,
  type Grants,
  type Member,
  type Overview,
  type Role,
  type Value,
  type Visibility,
} from "@/lib/permissions"

const TABS = ["employees", "permissions", "visibility", "external"] as const
const TAB_NAME: Record<(typeof TABS)[number], TextKey> = {
  employees: "role.employees",
  permissions: "roles.permissions",
  visibility: "visibility.title",
  external: "role.external",
}
type Props = { role: Role; data: Overview; reload: () => void }

/** One role: /role?id=…&tab=… */
export function RolePage() {
  const [params, setParams] = useSearchParams()
  const { data, failed, reload } = useOverview(useAccess().company_id)
  const id = params.get("id")
  const role = data?.roles.find((r) => r.id === id)
  if (data && !role) return <Navigate to={"/" + routes.roles} replace />
  const tab = TABS.find((x) => x === params.get("tab")) ?? "employees"
  return (
    <>
      {failed && <LoadFailed retry={reload} />}
      {!data && !failed && <Loading />}
      {data && role && (
        <div className="flex max-w-3xl flex-col gap-4" key={role.id}>
          <PageHeader
            path={[
              { label: t("org.title"), to: "/" + routes.people },
              { label: t("roles.title"), to: "/" + routes.roles },
            ]}
            title={role.name}
            actions={<RoleMenu role={role} onChanged={reload} />}
          />
          <Tabs
            value={tab}
            onValueChange={(v) =>
              setParams({ id: role.id, tab: v }, { replace: true })
            }
          >
            <TabsList>
              {TABS.map((x) => (
                <TabsTrigger key={x} value={x}>
                  {t(TAB_NAME[x])}
                </TabsTrigger>
              ))}
            </TabsList>
            {/* All stay drawn: changing tab loses nothing not yet saved. */}
            <Panel name="employees" tab={tab}>
              <Employees {...{ role, data, reload }} />
            </Panel>
            <Panel name="permissions" tab={tab}>
              <Permissions
                key={JSON.stringify([role.grants, role.visibility])}
                {...{ role, data, reload }}
              />
            </Panel>
            <Panel name="visibility" tab={tab}>
              <VisibilityTab
                key={JSON.stringify([role.visibility, role.seen])}
                {...{ role, data, reload }}
              />
            </Panel>
            <Panel name="external" tab={tab}>
              <People
                people={data.members.filter(
                  (m) => m.role_id === role.id && m.external
                )}
                empty="role.noExternal"
              />
            </Panel>
          </Tabs>
        </div>
      )}
    </>
  )
}

const Panel = ({
  name,
  tab,
  children,
}: {
  name: string
  tab: string
  children: React.ReactNode
}) => (
  <TabsContent
    value={name}
    forceMount
    hidden={name !== tab}
    className="flex flex-col gap-4 pt-2"
  >
    {children}
  </TabsContent>
)

function People({
  people,
  empty,
  menu,
}: {
  people: Member[]
  empty: TextKey
  menu?: (m: Member) => React.ReactNode
}) {
  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t("people.name")}</TableHead>
            <TableHead>{t("people.status")}</TableHead>
            {menu && <TableHead />}
          </TableRow>
        </TableHeader>
        <TableBody>
          {people.map((m) => (
            <TableRow key={m.id}>
              <TableCell className="font-medium">
                <Link to={`/${routes.person}?id=${m.id}`}>{m.name}</Link>
              </TableCell>
              <TableCell>
                <PersonStatus status={statusOf(m)} />
              </TableCell>
              {menu && <TableCell className="text-right">{menu(m)}</TableCell>}
            </TableRow>
          ))}
          {people.length === 0 && (
            <TableRow>
              <TableCell colSpan={menu ? 3 : 2}>{t(empty)}</TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  )
}

// -------------------------------------------------------------- Employees
function Employees({ role, data, reload }: Props) {
  const [adding, setAdding] = useState(false)
  const [moving, setMoving] = useState<Member>()
  const done = () => {
    setAdding(false)
    setMoving(undefined)
    reload()
  }
  // Whoever cannot be in this role (or is me) is not offered.
  const others = data.members.filter(
    (m) =>
      m.role_id !== role.id &&
      !m.external &&
      !m.is_me &&
      (role.key !== ADMINISTRATOR || !m.only_pin)
  )
  return (
    <>
      {others.length > 0 && (
        <Button className="self-end" onClick={() => setAdding(true)}>
          <Plus />
          {t("role.add")}
        </Button>
      )}
      <People
        people={data.members.filter(
          (m) => m.role_id === role.id && !m.external
        )}
        empty="people.empty"
        menu={(m) =>
          m.is_me ? null : (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`${t("people.actions")}: ${m.name}`}
                >
                  <EllipsisVertical />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={() => setMoving(m)}>
                  {t("role.move")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )
        }
      />
      {adding && (
        <AddDialog
          role={role}
          roles={data.roles}
          people={others}
          onClose={() => setAdding(false)}
          onDone={done}
        />
      )}
      {moving && (
        <MoveDialog
          members={[moving]}
          heading="role.move"
          roles={data.roles.filter(
            (r) =>
              r.id !== role.id && (r.key !== ADMINISTRATOR || !moving.only_pin)
          )}
          onClose={() => setMoving(undefined)}
          onDone={done}
        />
      )}
    </>
  )
}

function AddDialog({
  role,
  roles,
  people,
  onClose,
  onDone,
}: {
  role: Role
  roles: Role[]
  people: Member[]
  onClose: () => void
  onDone: () => void
}) {
  const [search, setSearch] = useState("")
  const [from, setFrom] = useState("any")
  const [chosen, setChosen] = useState<string[]>([])
  const { send, busy, dialog } = useAccessChange(onDone)
  const shown = people.filter(
    (m) =>
      normalize(m.name).includes(normalize(search)) &&
      (from === "any" || m.role_id === from)
  )
  const ids = shown.map((m) => m.id)
  const all = ids.length > 0 && ids.every((i) => chosen.includes(i))
  const rest = chosen.filter((i) => !ids.includes(i))
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        aria-describedby={undefined}
        className="max-h-[85svh] overflow-y-auto"
      >
        <DialogHeader>
          <DialogTitle>{t("role.add")}</DialogTitle>
        </DialogHeader>
        <div className="flex flex-wrap gap-2">
          <Input
            type="search"
            className="w-full sm:flex-1"
            aria-label={t("people.search")}
            placeholder={t("people.search")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Select value={from} onValueChange={setFrom}>
            <SelectTrigger aria-label={t("person.role")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="any">{t("people.anyRole")}</SelectItem>
              {roles
                .filter((r) => r.id !== role.id)
                .map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.name}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
        </div>
        {shown.length > 0 && (
          <Check
            id="all"
            label={t("role.selectAll")}
            on={all}
            set={(on) => setChosen(on ? [...rest, ...ids] : rest)}
          />
        )}
        <ul className="flex flex-col divide-y rounded-md border">
          {shown.map((m) => (
            <li key={m.id} className="flex items-center gap-2 p-3">
              <Check
                id={"add-" + m.id}
                label={m.name}
                on={chosen.includes(m.id)}
                set={(on) =>
                  setChosen(
                    on ? [...chosen, m.id] : chosen.filter((i) => i !== m.id)
                  )
                }
              />
              <span className="text-sm text-muted-foreground">
                {roles.find((r) => r.id === m.role_id)?.name}
              </span>
            </li>
          ))}
          {shown.length === 0 && <li className="p-3">{t("people.empty")}</li>}
        </ul>
        {dialog}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button
            disabled={busy || chosen.length === 0}
            onClick={() =>
              send({ type: "move", role: role.id, members: chosen })
            }
          >
            {t("role.addChosen", { n: chosen.length })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ------------------------------------------------------------ Permissions
function Permissions({ role, data, reload }: Props) {
  const saved = role.grants ?? {}
  const fixed = role.key === ADMINISTRATOR
  const [grants, setGrants] = useState<Grants>(saved)
  const { send, busy, dialog } = useAccessChange(reload)
  const change = (key: string, v: Value) =>
    setGrants(setGrant(grants, data.catalog, key, v))
  return (
    <>
      <PermissionList
        catalog={data.catalog}
        role={role}
        grants={grants}
        choices={(p) => (p.admin_only && !fixed ? [] : choicesIn(p, role))}
        change={change}
        fixed={fixed}
      />
      {dialog}
      {!fixed && (
        <Button
          className="self-start"
          disabled={busy || sameGrants(grants, saved)}
          onClick={() =>
            send({
              type: "permissions",
              role: role.id,
              grants: onlyOn(grants),
            })
          }
        >
          {t(busy ? "common.saving" : "roles.save")}
        </Button>
      )}
    </>
  )
}

// ------------------------------------------------------------- Visibility
function VisibilityTab({ role, data, reload }: Props) {
  const fixed = role.key === ADMINISTRATOR
  const was = role.visibility ?? "self"
  const [visibility, setVisibility] = useState<Visibility>(was)
  const [seen, setSeen] = useState<string[]>(role.seen ?? [])
  const [missing, setMissing] = useState(false)
  const { send, busy, dialog } = useAccessChange(reload)
  const options =
    visibility === "roles"
      ? data.roles
      : visibility === "manual"
        ? data.members
        : []
  const chosen = options.map((o) => o.id).filter((i) => seen.includes(i))
  const dirty =
    visibility !== was ||
    (options.length > 0 &&
      (chosen.length !== (role.seen ?? []).length ||
        chosen.some((i) => !role.seen?.includes(i))))
  const save = () => {
    if (options.length > 0 && chosen.length === 0) return setMissing(true)
    void send({
      type: "visibility",
      role: role.id,
      visibility,
      seen: chosen,
    })
  }
  return (
    <>
      <RadioGroup
        aria-label={t("visibility.title")}
        value={visibility}
        disabled={fixed}
        onValueChange={(v) => {
          setVisibility(v as Visibility)
          setMissing(false)
        }}
      >
        {VISIBILITIES.map((v) => (
          <label key={v} className="flex items-center gap-2">
            <RadioGroupItem value={v} />
            {t(`visibility.${v}`)}
          </label>
        ))}
      </RadioGroup>
      {options.length > 0 && (
        <ul className="flex flex-col gap-3 rounded-md border p-3">
          {options.map((o) => (
            <li key={o.id}>
              <Check
                id={"see-" + o.id}
                label={o.name}
                on={chosen.includes(o.id)}
                set={(on) => {
                  setMissing(false)
                  setSeen(on ? [...seen, o.id] : seen.filter((i) => i !== o.id))
                }}
              />
            </li>
          ))}
        </ul>
      )}
      {missing && <FieldError>{t("visibility.choose")}</FieldError>}
      {dialog}
      {!fixed && (
        <Button className="self-start" disabled={busy || !dirty} onClick={save}>
          {t(busy ? "common.saving" : "roles.save")}
        </Button>
      )}
    </>
  )
}

const Check = ({
  id,
  label,
  on,
  set,
}: {
  id: string
  label: string
  on: boolean
  set: (on: boolean) => void
}) => (
  <Field orientation="horizontal">
    <Checkbox id={id} checked={on} onCheckedChange={(v) => set(v === true)} />
    <FieldLabel htmlFor={id}>{label}</FieldLabel>
  </Field>
)
