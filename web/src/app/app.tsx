import { BrowserRouter, Navigate, Route, Routes } from "react-router"

import { AccessProvider } from "@/app/access"
import { AdminOnly, SignedIn } from "@/app/layout"
import { BASE_PATH } from "@/config/app"
import routes from "@/config/routes.json"
import { t } from "@/i18n"
import { isConfigured } from "@/lib/supabase"
import { AccountsPage } from "@/pages/accounts"
import { ContactsPage } from "@/pages/contacts"
import { PasswordPage } from "@/pages/password"
import { SignInPage } from "@/pages/sign-in"

// Cloudflare serves one file per address: a new page also goes in config/routes.json,
// which scripts/monta-site.sh reads.
export function App() {
  if (!isConfigured) return <p className="p-4">{t("error.setup")}</p>
  return (
    <AccessProvider>
      <BrowserRouter basename={BASE_PATH}>
        <Routes>
          <Route path={routes.signIn} element={<SignInPage />} />
          <Route path={routes.password} element={<PasswordPage />} />
          <Route element={<SignedIn />}>
            <Route path={routes.contacts} element={<ContactsPage />} />
            <Route element={<AdminOnly />}>
              <Route path={routes.accounts} element={<AccountsPage />} />
              <Route
                path={routes.access}
                element={<Navigate to={"/" + routes.accounts} replace />}
              />
            </Route>
            <Route
              path="*"
              element={<Navigate to={"/" + routes.contacts} replace />}
            />
          </Route>
        </Routes>
      </BrowserRouter>
    </AccessProvider>
  )
}
