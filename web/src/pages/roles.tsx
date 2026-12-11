import { History, Plus } from "lucide-react"
import { useState } from "react"
import { Link, useNavigate } from "react-router"

import { useAccess } from "@/app/access"
import { RoleMenu, RoleNameDialog } from "@/components/role-menu"
import { LoadFailed, Loading } from "@/components/status"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import routes from "@/config/routes.json"
import { t } from "@/i18n"
import { useOverview } from "@/lib/permissions"

export function RolesPage() {
  const go = useNavigate()
  const { data, failed, reload } = useOverview(useAccess().company_id)
  const [creating, setCreating] = useState(false)
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-lg font-medium">{t("roles.title")}</h1>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link to={"/" + routes.accessHistory}>
              <History />
              {t("history.title")}
            </Link>
          </Button>
          <Button onClick={() => setCreating(true)}>
            <Plus />
            {t("roles.new")}
          </Button>
        </div>
      </div>
      {failed && <LoadFailed retry={reload} />}
      {!data && !failed && <Loading />}
      {data && (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("roles.name")}</TableHead>
                <TableHead>{t("roles.people")}</TableHead>
                <TableHead>{t("roles.permissions")}</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.roles.map((r) => {
                const to = `/${routes.role}?id=${r.id}`
                return (
                  <TableRow
                    key={r.id}
                    className="cursor-pointer"
                    onClick={() => go(to)}
                  >
                    <TableCell className="font-medium">
                      <Link to={to} onClick={(e) => e.stopPropagation()}>
                        {r.name}
                      </Link>
                    </TableCell>
                    <TableCell>{r.people}</TableCell>
                    <TableCell>{Object.keys(r.grants ?? {}).length}</TableCell>
                    <TableCell
                      className="text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <RoleMenu role={r} onChanged={reload} />
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}
      {creating && (
        <RoleNameDialog
          heading="roles.new"
          onClose={() => setCreating(false)}
        />
      )}
    </>
  )
}
