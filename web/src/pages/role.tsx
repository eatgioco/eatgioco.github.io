import { Plus } from "lucide-react"
import { useState } from "react"
import { Link, Navigate, useSearchParams } from "react-router"

import { useAccess } from "@/app/access"
import { useAccessChange } from "@/areas/organization/access-change"
import { PageHeader } from "@/components/page-header"
import { FilterButton } from "@/components/filter-button"
import { Search } from "@/components/search"
import { MoveDialog } from "@/areas/organization/move-dialog"
import { PermissionList } from "@/areas/organization/permission-list"
import { PersonStatus } from "@/areas/organization/person-status"
import { List } from "@/components/list"
import { LoadFailed, Loading } from "@/components/status"
import { ActionsButton } from "@/components/actions-button"
import { Button } from "@/components/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/window"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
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
} from "@/components/table"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/page-tabs"
import routes from "@/config/routes.json"
import { t, type TextKey } from "@/i18n"
import { normalize } from "@/lib/text"
import {
  ADMINISTRATOR,
  choicesIn,
  onlyOn,
  sameGrants,
  setGrant,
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
        <div className="flex flex-col gap-4" key={role.id}>
          <PageHeader
            section={{ label: t("org.title"), to: "/" + routes.roles }}
            jump={{
              items: data.roles,
              to: (id) => `/${routes.role}?id=${id}`,
            }}
            title={role.name}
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
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t("people.employee")}</TableHead>
          <TableHead>{t("people.access")}</TableHead>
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
              <PersonStatus status={m.status} />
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
      // an administrator signs in with a password: active and not only by PIN
      (role.key !== ADMINISTRATOR || (m.status === "active" && !m.only_pin))
  )
  return (
    <>
      {others.length > 0 && (
        <div className="flex flex-wrap justify-end gap-2">
          <Button onClick={() => setAdding(true)}>
            <Plus />
            {t("role.add")}
          </Button>
        </div>
      )}
      <People
        people={data.members.filter(
          (m) => m.role_id === role.id && !m.external
        )}
        empty="people.empty"
        menu={(m) =>
          m.is_me ? null : (
            <DropdownMenu>
              <ActionsButton label={`${t("people.actions")}: ${m.name}`} />
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={() => setMoving(m)}>
                  {t("people.changeRole")}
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
          heading="people.changeRole"
          roles={data.roles.filter(
            (r) =>
              r.id !== role.id &&
              (r.key !== ADMINISTRATOR ||
                (moving.status === "active" && !moving.only_pin))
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
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("role.add")}</DialogTitle>
        </DialogHeader>
        <div className="flex flex-wrap gap-2">
          <Search
            value={search}
            onChange={setSearch}
            label={t("people.search")}
          />
          <FilterButton count={from === "any" ? 0 : 1}>
            <Field>
              <FieldLabel htmlFor="filter-role">{t("person.role")}</FieldLabel>
              <Select value={from} onValueChange={setFrom}>
                <SelectTrigger id="filter-role">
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
            </Field>
          </FilterButton>
        </div>
        {shown.length > 0 && (
          <Check
            id="all"
            label={t("role.selectAll")}
            on={all}
            set={(on) => setChosen(on ? [...rest, ...ids] : rest)}
          />
        )}
        <List>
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
        </List>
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
          {t(busy ? "common.saving" : "common.save")}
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
        <List>
          {options.map((o) => (
            <li key={o.id} className="py-3">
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
        </List>
      )}
      {missing && <FieldError>{t("visibility.choose")}</FieldError>}
      {dialog}
      {!fixed && (
        <Button className="self-start" disabled={busy || !dirty} onClick={save}>
          {t(busy ? "common.saving" : "common.save")}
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
