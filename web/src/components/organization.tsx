import { Link } from "react-router"

import { useAccess } from "@/app/access"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import routes from "@/config/routes.json"
import { t } from "@/i18n"

/** The header of People and Roles. */
export function Organization({ tab }: { tab: "people" | "roles" }) {
  const access = useAccess()
  return (
    <>
      <h1 className="text-lg font-medium">{t("org.title")}</h1>
      <Tabs value={tab}>
        <TabsList>
          <TabsTrigger value="people" asChild>
            <Link to={"/" + routes.people}>{t("people.title")}</Link>
          </TabsTrigger>
          {access.is_admin && (
            <TabsTrigger value="roles" asChild>
              <Link to={"/" + routes.roles}>{t("roles.title")}</Link>
            </TabsTrigger>
          )}
        </TabsList>
      </Tabs>
    </>
  )
}
