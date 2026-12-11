import {
  ChevronsUpDown,
  CircleUser,
  ContactRound,
  LogOut,
  Users,
  type LucideIcon,
} from "lucide-react"
import { Link, Navigate, Outlet, useLocation } from "react-router"

import { useAccess, useAccessState } from "@/app/access"
import { LanguageMenu } from "@/components/language"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar"
import { TooltipProvider } from "@/components/ui/tooltip"
import { LoadFailed, Loading } from "@/components/status"
import routes from "@/config/routes.json"
import { t, type TextKey } from "@/i18n"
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

/** Pages of the administrator. The database refuses everyone else anyway. */
export function AdminOnly() {
  return useAccess().role === "admin" ? (
    <Outlet />
  ) : (
    <Navigate to={"/" + routes.contacts} replace />
  )
}

type Entry = { to: string; label: TextKey; icon: LucideIcon }
type Group = { label: TextKey; adminOnly?: boolean; entries: Entry[] }

// The side menu. A page joins it when it is ready.
const MENU: Group[] = [
  {
    label: "nav.general",
    entries: [
      { to: "/" + routes.contacts, label: "nav.contacts", icon: ContactRound },
    ],
  },
  {
    label: "nav.admin",
    adminOnly: true,
    entries: [
      { to: "/" + routes.accounts, label: "nav.accounts", icon: Users },
    ],
  },
]

// Structure of Shadcn Admin (MIT): side menu, header with the menu button, page.
function Shell() {
  return (
    <TooltipProvider>
      <SidebarProvider>
        <SideMenu />
        <SidebarInset className="min-w-0">
          <header className="flex items-center gap-2 border-b p-4">
            <SidebarTrigger />
          </header>
          <div className="flex flex-col gap-4 p-4">
            <Outlet />
          </div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  )
}

function SideMenu() {
  const access = useAccess()
  const { pathname } = useLocation()
  const { setOpenMobile } = useSidebar()
  return (
    <Sidebar>
      <SidebarHeader>
        {access.branding.logo_url ? (
          <img
            src={access.branding.logo_url}
            alt={access.company_name}
            className="h-8 object-contain"
          />
        ) : (
          <span className="p-2 font-medium">{access.company_name}</span>
        )}
      </SidebarHeader>
      <SidebarContent>
        {MENU.filter((g) => !g.adminOnly || access.role === "admin").map(
          (g) => (
            <SidebarGroup key={g.label}>
              <SidebarGroupLabel>{t(g.label)}</SidebarGroupLabel>
              <SidebarMenu>
                {g.entries.map((e) => (
                  <SidebarMenuItem key={e.to}>
                    <SidebarMenuButton asChild isActive={pathname === e.to}>
                      <Link to={e.to} onClick={() => setOpenMobile(false)}>
                        <e.icon />
                        <span>{t(e.label)}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroup>
          )
        )}
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton size="lg">
                  <CircleUser />
                  <span className="flex flex-1 flex-col">
                    <span>{access.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {t(`role.${access.role}`)}
                    </span>
                  </span>
                  <ChevronsUpDown />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent side="top" align="start">
                <LanguageMenu />
                <DropdownMenuItem onSelect={() => void signOut()}>
                  <LogOut />
                  {t("common.signOut")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}
