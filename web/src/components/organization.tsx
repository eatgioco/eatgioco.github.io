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
      <h1 className="text-2xl font-semibold">{t("org.title")}</h1>
      <Tabs value={tab}>
        <TabsList variant="line" className="w-full justify-start border-b">
          <TabsTrigger value="people" className="flex-none" asChild>
            <Link to={"/" + routes.people}>{t("people.title")}</Link>
          </TabsTrigger>
          {access.is_admin && (
            <TabsTrigger value="roles" className="flex-none" asChild>
              <Link to={"/" + routes.roles}>{t("roles.title")}</Link>
            </TabsTrigger>
          )}
        </TabsList>
      </Tabs>
    </>
  )
}
