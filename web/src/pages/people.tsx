import { useState } from "react"
import { Link, useNavigate } from "react-router"

import { useAccess } from "@/app/access"
import { PersonStatus } from "@/components/person-status"
import { LoadFailed, Loading } from "@/components/status"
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
import { t, type TextKey } from "@/i18n"
import { normalize } from "@/lib/contacts"
import {
  INACTIVE,
  statusOf,
  useOverview,
  type Member,
  type Overview,
} from "@/lib/levels"

const roleOf = (m: Member, data: Overview) =>
  m.is_admin
    ? t("role.admin")
    : (data.roles.find((r) => r.id === m.role_id)?.name ?? t("common.nothing"))

const everyStore = (m: Member) => m.is_admin || m.all_stores
const storesOf = (m: Member, data: Overview) =>
  everyStore(m)
    ? t("person.allStores")
    : data.stores
        .filter((s) => m.stores.includes(s.id))
        .map((s) => s.name)
        .join(", ") || t("common.nothing")

export function PeoplePage() {
  const go = useNavigate()
  const { data, failed, reload } = useOverview(useAccess().company_id)
  const [search, setSearch] = useState("")
  const [role, setRole] = useState("any")
  const [store, setStore] = useState("any")
  const [status, setStatus] = useState("any")

  const rows = data?.members.filter((m) => {
    const is = statusOf(m)
    return (
      normalize(m.name).includes(normalize(search)) &&
      (role === "any" || role === (m.is_admin ? "admin" : m.role_id)) &&
      (store === "any" || everyStore(m) || m.stores.includes(store)) &&
      (status === "any" ||
        status === is ||
        (status === "inactive" && is !== "active"))
    )
  })
  const filter = (
    label: TextKey,
    value: string,
    set: (v: string) => void,
    options: { id: string; name: string }[]
  ) => (
    <Select value={value} onValueChange={set}>
      <SelectTrigger aria-label={t(label)}>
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
  )
  return (
    <>
      <h1 className="text-lg font-medium">{t("people.title")}</h1>
      {failed && <LoadFailed retry={reload} />}
      {!data && !failed && <Loading />}
      {data && rows && (
        <>
          <div className="flex flex-wrap gap-2">
            <Input
              type="search"
              className="w-full sm:w-64"
              aria-label={t("people.search")}
              placeholder={t("people.search")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {filter("person.role", role, setRole, [
              { id: "any", name: t("people.anyRole") },
              { id: "admin", name: t("role.admin") },
              ...data.roles,
            ])}
            {filter("person.stores", store, setStore, [
              { id: "any", name: t("people.anyStore") },
              ...data.stores,
            ])}
            {filter("people.status", status, setStatus, [
              { id: "any", name: t("people.anyStatus") },
              { id: "active", name: t("status.active") },
              { id: "inactive", name: t("status.inactive") },
              ...INACTIVE.map((s) => ({
                id: s,
                name: `${t("status.inactive")} · ${t(`status.${s}`)}`,
              })),
            ])}
          </div>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("people.name")}</TableHead>
                  <TableHead>{t("person.role")}</TableHead>
                  <TableHead>{t("person.stores")}</TableHead>
                  <TableHead>{t("people.status")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((m) => {
                  const to = `/${routes.person}?id=${m.id}`
                  return (
                    <TableRow
                      key={m.id}
                      className="cursor-pointer"
                      onClick={() => go(to)}
                    >
                      <TableCell className="font-medium">
                        <Link to={to} onClick={(e) => e.stopPropagation()}>
                          {m.name}
                        </Link>
                      </TableCell>
                      <TableCell>{roleOf(m, data)}</TableCell>
                      <TableCell className="whitespace-normal">
                        {storesOf(m, data)}
                      </TableCell>
                      <TableCell>
                        <PersonStatus status={statusOf(m)} />
                      </TableCell>
                    </TableRow>
                  )
                })}
                {rows.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4}>{t("people.empty")}</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </>
  )
}
