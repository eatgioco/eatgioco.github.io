import { Plus } from "lucide-react"
import { Link, useNavigate } from "react-router"

import { useAccess } from "@/app/access"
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
import { useOverview } from "@/lib/levels"

export function RolesPage() {
  const access = useAccess()
  const go = useNavigate()
  const { data, failed, reload } = useOverview(access.company_id)
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-lg font-medium">{t("roles.title")}</h1>
        {access.areas.people === "write" && (
          <Button asChild>
            <Link to={"/" + routes.role}>
              <Plus />
              {t("roles.new")}
            </Link>
          </Button>
        )}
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
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  )
}
