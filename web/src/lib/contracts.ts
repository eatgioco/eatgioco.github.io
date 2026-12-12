import { t, type TextKey } from "@/i18n"

export type ContractType = { id: string; name: string }

/** The three that come with the OS; the administrator adds others. */
export const CONTRACTS = ["permanent", "fixed_term", "uncertain_term"] as const

let ofCompany: ContractType[] = []

/** The company's own types arrive with the data of each page. */
export function keepContractTypes(list?: ContractType[]) {
  if (list) ofCompany = list
}

/** One just added, before the page reloads. */
export function addContractType(c: ContractType) {
  ofCompany = [...ofCompany, c]
}

export function contractOptions(): ContractType[] {
  return [
    ...CONTRACTS.map((c) => ({ id: c, name: t(`contract.${c}` as TextKey) })),
    ...ofCompany,
  ]
}
