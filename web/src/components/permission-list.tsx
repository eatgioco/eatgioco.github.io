import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { t } from "@/i18n"
import {
  permissionName,
  themeName,
  valueName,
  type Grants,
  type Permission,
  type Role,
  type Value,
} from "@/lib/permissions"

/** The one list of permissions: of a role, and of one person (as in Toast and 7shifts). */
export function PermissionList({
  catalog,
  role,
  grants,
  choices,
  change,
  fixed,
  differs,
}: {
  catalog: Permission[]
  role?: Role
  grants: Grants
  /** What can be given; an empty list hides the permission. */
  choices: (p: Permission) => Value[]
  change: (key: string, v: Value) => void
  fixed?: boolean
  /** Marks what is different from the role. */
  differs?: (key: string) => boolean
}) {
  const row = (p: Permission) => {
    const options = choices(p)
    if (options.length === 0) return null
    const value = grants[p.key] ?? ""
    const name = t(permissionName(p.key))
    return (
      <li key={p.key} className="flex flex-wrap items-center gap-3 p-3">
        <label htmlFor={p.key} className="min-w-48 flex-1">
          {name}{" "}
          {p.admin_only && (
            <Badge variant="secondary">{t("roles.sensitive")}</Badge>
          )}{" "}
          {differs?.(p.key) && (
            <Badge variant="outline">{t("person.differs")}</Badge>
          )}
        </label>
        {value &&
          value !== "on" &&
          (fixed || options.length === 1 ? (
            <span className="text-sm text-muted-foreground">
              {t(valueName(value, role))}
            </span>
          ) : (
            <Select
              value={value}
              onValueChange={(v) => change(p.key, v as Value)}
            >
              <SelectTrigger aria-label={`${name}: ${t("roles.forWhom")}`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {options.map((v) => (
                  <SelectItem key={v} value={v}>
                    {t(valueName(v, role))}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ))}
        <Switch
          id={p.key}
          checked={!!value}
          disabled={fixed}
          onCheckedChange={(on) => change(p.key, on ? options[0] : "")}
        />
      </li>
    )
  }
  const themes = [...new Set(catalog.map((p) => p.theme))]
  return themes.map((theme) => (
    <section key={theme} className="flex flex-col gap-2">
      <h2 className="text-sm font-medium">{t(themeName(theme))}</h2>
      <ul className="flex flex-col divide-y rounded-md border">
        {catalog.filter((p) => p.theme === theme).map(row)}
      </ul>
    </section>
  ))
}
