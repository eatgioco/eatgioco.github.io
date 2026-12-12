import { Link } from "react-router"

import { useAccess } from "@/app/access"
import { PageHeader } from "@/components/page-header"
import { Tabs, TabsList, TabsTrigger } from "@/components/page-tabs"
import routes from "@/config/routes.json"
import { t } from "@/i18n"

/** The header of People and Roles. */
export function Organization({ tab }: { tab: "people" | "roles" }) {
  const access = useAccess()
  return (
    <>
      <PageHeader title={t("org.title")} />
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
