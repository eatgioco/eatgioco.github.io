import { Link, Navigate, Outlet } from "react-router"

import { useAccess, useAccessState } from "@/app/access"
import { Button } from "@/components/ui/button"
import { LoadFailed, Loading } from "@/components/status"
import routes from "@/config/routes.json"
import { t } from "@/i18n"
import { signOut } from "@/lib/supabase"

/** Everything behind the sign-in. */
export function SignedIn() {
  const state = useAccessState()
  if (state.status === "loading") return <Loading />
  if (state.status === "signedOut")
    return <Navigate to={"/" + routes.signIn} replace />
  if (state.status === "failed") return <LoadFailed retry={state.retry} />
  if (state.status === "noAccess")
    return (
      <div className="flex flex-col items-start gap-4 p-4">
        <p>{t("signIn.noAccess")}</p>
        <Button onClick={signOut}>{t("common.signOut")}</Button>
      </div>
    )
  return <Shell />
}

function Shell() {
  const access = useAccess()
  return (
    <>
      <header className="flex flex-wrap items-center gap-4 border-b p-4">
        {access.branding.logo_url ? (
          <img
            src={access.branding.logo_url}
            alt={access.company_name}
            className="h-8"
          />
        ) : (
          <span className="font-medium">{access.company_name}</span>
        )}
        <nav className="flex flex-1 gap-2">
          <Button variant="ghost" asChild>
            <Link to={"/" + routes.contacts}>{t("nav.contacts")}</Link>
          </Button>
          {access.areas.team_sensitive === "write" && (
            <Button variant="ghost" asChild>
              <Link to={"/" + routes.access}>{t("nav.access")}</Link>
            </Button>
          )}
        </nav>
        <span className="text-sm text-muted-foreground">
          {access.name} · {t(`role.${access.role}`)}
        </span>
        <Button variant="outline" onClick={signOut}>
          {t("common.signOut")}
        </Button>
      </header>
      <main className="flex flex-col gap-4 p-4">
        <Outlet />
      </main>
    </>
  )
}
