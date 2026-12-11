import { BrowserRouter, Navigate, Route, Routes } from "react-router"

import { AccessProvider } from "@/app/access"
import { Only, SignedIn } from "@/app/layout"
import { BASE_PATH } from "@/config/app"
import oldRoutes from "@/config/old-routes.json"
import routes from "@/config/routes.json"
import { t, useLanguage } from "@/i18n"
import { isConfigured } from "@/lib/supabase"
import { AccessHistoryPage } from "@/pages/access-history"
import { ContactsPage } from "@/pages/contacts"
import { ContractTypesPage } from "@/pages/contract-types"
import { CustomFieldsPage } from "@/pages/custom-fields"
import { InvitePage } from "@/pages/invite"
import { PasswordPage } from "@/pages/password"
import { PeoplePage } from "@/pages/people"
import { PersonPage } from "@/pages/person"
import { RolePage } from "@/pages/role"
import { RolesPage } from "@/pages/roles"
import { SignInPage } from "@/pages/sign-in"

export function App() {
  if (!isConfigured) return <p className="p-4">{t("error.setup")}</p>
  return (
    <AccessProvider>
      <Pages />
    </AccessProvider>
  )
}

// Cloudflare serves one file per address: a new page also goes in config/routes.json,
// which scripts/monta-site.sh reads. Another language draws every page again (the key).
function Pages() {
  return (
    <BrowserRouter basename={BASE_PATH} key={useLanguage()}>
      <Routes>
        <Route path={routes.signIn} element={<SignInPage />} />
        <Route path={routes.password} element={<PasswordPage />} />
        <Route path={routes.invite} element={<InvitePage />} />
        {Object.entries(oldRoutes).map(([from, to]) => (
          <Route
            key={from}
            path={from}
            element={<Navigate to={"/" + to} replace />}
          />
        ))}
        <Route element={<SignedIn />}>
          <Route path={routes.contacts} element={<ContactsPage />} />
          <Route path={routes.myPage} element={<PersonPage mine />} />
          <Route element={<Only to={(a) => a.is_admin} />}>
            <Route path={routes.roles} element={<RolesPage />} />
            <Route path={routes.customFields} element={<CustomFieldsPage />} />
            <Route
              path={routes.contractTypes}
              element={<ContractTypesPage />}
            />
            <Route path={routes.role} element={<RolePage />} />
            <Route
              path={routes.accessHistory}
              element={<AccessHistoryPage />}
            />
          </Route>
          <Route element={<Only to={(a) => a.sees_people} />}>
            <Route path={routes.people} element={<PeoplePage />} />
            <Route path={routes.person} element={<PersonPage />} />
          </Route>
          <Route
            path="*"
            element={<Navigate to={"/" + routes.contacts} replace />}
          />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
