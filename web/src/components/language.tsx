import { useState } from "react"

import { useAccess, useAccessState } from "@/app/access"
import {
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { LANGUAGES, pickLanguage, t, useLanguage } from "@/i18n"
import { supabase } from "@/lib/supabase"

/** On the sign-in page. */
export function LanguageSelect() {
  return (
    <Select value={useLanguage()} onValueChange={pickLanguage}>
      <SelectTrigger aria-label={t("language.label")}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {LANGUAGES.map((l) => (
          <SelectItem key={l.code} value={l.code}>
            {l.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

const COMPANY = "company"

/** In the menu of the signed-in person; the company's one only for who can change its settings. */
export function LanguageMenu() {
  const access = useAccess()
  const { retry } = useAccessState()
  const [failed, setFailed] = useState(false)

  const chooseMine = async (code: string) => {
    const { error } = await supabase.rpc("set_my_language", {
      p_company: access.company_id,
      p_language: code === COMPANY ? null : code,
    })
    setFailed(!!error)
    if (!error) retry()
  }
  const chooseCompany = async (code: string) => {
    const { data, error } = await supabase
      .from("companies")
      .update({ language: code })
      .eq("id", access.company_id)
      .select("id")
    const refused = !!error || !data?.length
    setFailed(refused)
    if (!refused) retry()
  }
  const languages = LANGUAGES.map((l) => (
    <DropdownMenuRadioItem key={l.code} value={l.code}>
      {l.name}
    </DropdownMenuRadioItem>
  ))
  return (
    <>
      {failed && <p role="alert">{t("error.save")}</p>}
      <DropdownMenuSub>
        <DropdownMenuSubTrigger>{t("language.mine")}</DropdownMenuSubTrigger>
        <DropdownMenuSubContent>
          <DropdownMenuRadioGroup
            value={access.language ?? COMPANY}
            onValueChange={chooseMine}
          >
            <DropdownMenuRadioItem value={COMPANY}>
              {t("language.default")}
            </DropdownMenuRadioItem>
            {languages}
          </DropdownMenuRadioGroup>
        </DropdownMenuSubContent>
      </DropdownMenuSub>
      {access.areas.settings === "write" && (
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            {t("language.company")}
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuRadioGroup
              value={access.company_language}
              onValueChange={chooseCompany}
            >
              {languages}
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
      )}
      <DropdownMenuSeparator />
    </>
  )
}
