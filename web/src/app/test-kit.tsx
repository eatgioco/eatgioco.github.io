// The pretend Supabase and the helpers shared by the tests of every area.
// Nothing here touches the network. The mocks of config/app live in test-setup.ts.
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, vi } from "vitest"

import { App } from "./app"
import { setLanguage } from "@/i18n"
import { supabase } from "@/lib/supabase"

const b64 = (o: object) =>
  btoa(JSON.stringify(o))
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
const exp = Math.floor(Date.now() / 1000) + 3600
const jwt = `${b64({ alg: "HS256" })}.${b64({ sub: "u1", exp, role: "authenticated" })}.${b64({})}`
const user = { id: "u1", aud: "authenticated", email: "a@b.pt" }
let role = "manager"
let pinAnswer: [number, object] = [
  200,
  { access_token: jwt, refresh_token: "r" },
]
let passwordOk = true
export let companyLanguage = "pt"
let myLanguage: string | null = null
export const sessions = (s: Storage) =>
  Object.keys(s).filter((k) => k.startsWith("sb-")).length
export let calls: { method: string; url: string; body: string }[] = []
const perm = (
  key: string,
  scopes: string[],
  needs: string | null = null,
  admin_only = false
) => ({ key, theme: "employees", scopes, needs, admin_only })
const ALL = ["self", "stores", "company"]
export const overview = {
  can_edit: true,
  can_add: true,
  can_add_details: true,
  can_export: true,
  all_stores: true,
  can_bulk: true,
  custom_fields: [
    {
      id: "f1",
      title: "Farda",
      type: "choice",
      options: ["S", "M"],
      required: true,
    },
  ],
  views: [] as object[],
  catalog: [
    perm("add_employees", ["on"]),
    perm("import_employees", ["on"], "add_employees"),
    perm("see_personal_info", ALL),
    perm("edit_personal_info", ALL, "see_personal_info"),
    perm("terminate", ["stores", "company"]),
    perm("manage_admins", ["on"], null, true),
  ],
  stores: [
    { id: "s1", name: "Loja Um" },
    { id: "s2", name: "Loja Dois" },
  ],
  roles: [
    {
      id: "r0",
      name: "Administrator",
      key: "administrator",
      can_give: false,
      people: 1,
      visibility: "company",
      seen: [],
      grants: { add_employees: "on", manage_admins: "on" },
    },
    {
      id: "r1",
      name: "Sala",
      key: null,
      can_give: true,
      people: 1,
      visibility: "stores",
      seen: [],
      grants: { see_personal_info: "stores", edit_personal_info: "stores" },
    },
    {
      id: "r2",
      name: "Livre",
      key: null,
      can_give: true,
      people: 0,
      visibility: "self",
      seen: [],
      grants: {},
    },
    {
      id: "r3",
      name: "Employee",
      key: "employee",
      can_give: true,
      people: 1,
      visibility: "self",
      seen: [],
      grants: { see_personal_info: "self" },
    },
  ],
  members: [
    {
      id: "m9",
      status: "active",
      hired: null,
      invite: null,
      can_invite: false,
      can_bulk: true,
      can_deactivate: false,
      name: "Ana",
      role_id: "r0",
      is_admin: true,
      active: true,
      external: false,
      is_me: true,
      only_pin: false,
      all_stores: true,
      stores: [],
      exceptions: {},
    },
    {
      id: "m1",
      status: "active",
      hired: "2020-01-01",
      invite: null,
      can_invite: false,
      can_bulk: true,
      can_deactivate: false,
      name: "Bishnu",
      role_id: "r3",
      is_admin: false,
      active: true,
      external: false,
      is_me: false,
      only_pin: true,
      all_stores: false,
      stores: ["s1"],
      exceptions: {},
    },
    {
      id: "m2",
      status: "invited",
      hired: null,
      invite: {
        sent: "2026-12-01T10:00:00Z",
        expires: "2999-12-08T10:00:00Z",
        failed: null,
      },
      can_invite: true,
      can_bulk: true,
      can_deactivate: false,
      name: "Rui",
      role_id: "r1",
      is_admin: false,
      active: false,
      external: false,
      is_me: false,
      only_pin: false,
      all_stores: true,
      stores: [],
      exceptions: { terminate: "stores" },
    },
  ],
}
let askFirst = false
let contactsRefuse = false
/** What person_page answers: one's own without an id. */
const personOf = (id: string | null) => {
  const m = overview.members.find((x) => (id ? x.id === id : x.is_me))!
  const all = !m.is_me
  return {
    ...m,
    only_pin: !!m.only_pin,
    role_name: overview.roles.find((r) => r.id === m.role_id)?.name ?? null,
    stores: overview.stores.filter((s) =>
      (m.stores as string[]).includes(s.id)
    ),
    start: m.hired,
    can: {
      see: true,
      edit: all,
      hr: true,
      email: all,
      access: all,
      bulk: true,
      documents: all,
      see_documents: true,
      items: all,
      see_items: true,
      notes: all,
      invite: m.can_invite,
      pin: all && m.status === "active",
      deactivate: false,
    },
    fields: { email: "", phone: "912000111", nif: "", gross_pay: "1200.00" },
    custom: { f1: "S" },
    by_pin: false,
    has_pin: true,
    custom_fields: overview.custom_fields,
    items: [
      { id: "i1", name: "Chave", handed: "2026-12-14", returned: null },
      { id: "i2", name: "Farda", handed: "2026-12-01", returned: "2026-12-10" },
    ],
    notes: all
      ? [{ id: "n1", body: "Boa", author: "Ana", at: "2026-12-15T10:00:00Z" }]
      : null,
  }
}
const areas = () =>
  role === "staff"
    ? { suppliers: "read", team: "read" }
    : {
        suppliers: "write",
        settings: role === "admin" ? "write" : "read",
        people: role === "admin" ? "write" : "",
        cash: "write",
        sales: "read",
      }

beforeEach(() => {
  calls = []
  role = "manager"
  askFirst = false
  contactsRefuse = false
  companyLanguage = "pt"
  myLanguage = null
  setLanguage("pt")
  passwordOk = true
  pinAnswer = [200, { access_token: jwt, refresh_token: "r" }]
  history.replaceState(null, "", "/app/sign-in")
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  }))
  vi.stubGlobal(
    "fetch",
    async (input: Request | string | URL, init?: RequestInit) => {
      const url = input instanceof Request ? input.url : String(input)
      const method = init?.method ?? "GET"
      const body = String(init?.body ?? "")
      calls.push({ method, url, body })
      const json = (s: number, b: unknown) =>
        new Response(s === 204 ? null : JSON.stringify(b), {
          status: s,
          headers: { "Content-Type": "application/json" },
        })
      if (url.includes("auth.test/pin")) return json(...pinAnswer)
      if (url.includes("/auth/v1/token"))
        return passwordOk
          ? json(200, {
              access_token: jwt,
              refresh_token: "r",
              expires_in: 3600,
              expires_at: exp,
              token_type: "bearer",
              user,
            })
          : json(400, { error_code: "invalid_credentials", msg: "x" })
      if (url.includes("/auth/v1/user")) return json(200, user)
      if (url.includes("/auth/v1/logout")) return json(204, null)
      if (url.includes("/rpc/my_access"))
        return json(200, [
          {
            company_id: "c1",
            company_name: "GIOCO",
            branding: { accent: "teal" },
            company_language: companyLanguage,
            language: myLanguage,
            name: "Ana",
            is_admin: role === "admin",
            role_name: role,
            sees_people: role === "admin",
            areas: areas(),
          },
        ])
      if (url.includes("/rpc/set_my_language")) {
        myLanguage = JSON.parse(body).p_language
        return json(204, null)
      }
      if (url.includes("/rest/v1/companies")) {
        companyLanguage = JSON.parse(body).language
        return json(200, [{ id: "c1" }])
      }
      if (url.includes("/rpc/access_overview")) return json(200, overview)
      if (url.includes("/rpc/i_own_the_platform"))
        return json(200, role === "admin")
      if (url.endsWith("/app/map.json")) return json(200, siteMap)
      if (url.includes("/rpc/change_access"))
        return json(
          200,
          askFirst && !JSON.parse(body).p_confirm
            ? {
                saved: false,
                confirm: "abc",
                changes: [
                  {
                    id: "m2",
                    name: "Rui",
                    gains: [
                      {
                        kind: "permission",
                        key: "add_employees",
                        label: "",
                        from: "",
                        to: "on",
                      },
                      { kind: "person", key: "m1", label: "Bishnu" },
                    ],
                    loses: [
                      {
                        kind: "permission",
                        key: "see_personal_info",
                        label: "",
                        from: "stores",
                        to: "self",
                      },
                    ],
                  },
                ],
              }
            : { saved: true }
        )
      if (url.includes("/rpc/add_person") || url.includes("/rpc/invite_person"))
        return json(200, {
          token: "tok",
          name: "Nova Pessoa",
          email: null,
          phone: "912345678",
        })
      if (url.includes("/rpc/save_custom_field")) return json(200, "f2")
      if (url.includes("/rpc/person_page"))
        return json(200, personOf(JSON.parse(body).p_member))
      if (url.includes("/rpc/people_table"))
        return json(200, {
          custom_fields: overview.custom_fields,
          people: JSON.parse(body).p_members.map(personOf),
        })
      if (url.includes("/rpc/save_people"))
        return json(
          200,
          askFirst && !JSON.parse(body).p_confirm
            ? { saved: false, confirm: "abc", changes: [] }
            : { saved: true }
        )
      if (/rpc\/(hand_item|return_item|add_note|set_my_pin)/.test(url))
        return json(200, null)
      if (url.includes("/rpc/new_pin")) return json(200, "482913")
      if (url.includes("/invite/open"))
        return JSON.parse(body).token === "tok"
          ? json(200, {
              name: "Nova Pessoa",
              email: null,
              company: "GIOCO",
              language: "pt",
              hr: false,
              has_account: false,
            })
          : json(410, { error: "invalid" })
      if (url.includes("/invite/accept")) return json(200, { pin: "123789" })
      if (url.includes("/rpc/create_role")) return json(200, "r2")
      if (/rpc\/(archive_role|rename_role)/.test(url)) return json(204, null)
      if (url.includes("/rpc/access_history"))
        return json(200, [
          {
            id: 5,
            at: "2026-12-11T10:00:00Z",
            actor_name: "Ana",
            kind: "role_edited",
            role_name: "Sala",
            member_name: null,
            before: { grants: { terminate: "" } },
            after: { grants: { terminate: "stores" } },
          },
        ])
      if (url.includes("/rest/v1/suppliers"))
        return json(200, [
          {
            id: "s1",
            name: "Makro",
            categories: ["Alimentar"],
            favorite: false,
            phone: "210000000",
          },
          {
            id: "s2",
            name: "Água & Cia",
            categories: [],
            favorite: true,
            whatsapp: "912 345 678",
          },
        ])
      if (url.includes("/rest/v1/people"))
        return json(200, [{ id: "p1", name: "Bishnu", job_title: "Assembler" }])
      if (url.includes("/rest/v1/contacts"))
        return method === "GET"
          ? json(200, [
              {
                id: "k1",
                group_name: "emergencias",
                name: "112",
                category: null,
                phone: "112",
                sort_order: 1,
                data: {},
              },
              {
                id: "k3",
                group_name: "servicos",
                name: "Canalizador",
                category: null,
                phone: "910000000",
                sort_order: null,
                data: { privado: true },
              },
              {
                id: "k4",
                group_name: "servicos",
                name: "Antigo",
                category: null,
                phone: null,
                sort_order: null,
                data: { arquivado: true },
              },
            ])
          : contactsRefuse
            ? json(403, { code: "42501", message: "denied" })
            : json(201, [{ id: "k2" }])
      throw new Error("unexpected " + url)
    }
  )
})
afterEach(async () => {
  cleanup()
  await supabase.auth.signOut({ scope: "local" })
  localStorage.clear()
  sessionStorage.clear()
})

export async function signInByEmail() {
  render(<App />)
  await userEvent.type(
    await screen.findByRole("textbox", { name: "Email" }),
    "a@b.pt"
  )
  await userEvent.type(screen.getByLabelText("Palavra-passe"), "segredo-longo")
  await userEvent.click(screen.getByRole("button", { name: "Entrar" }))
}

export const sent = (rpc: string) =>
  calls
    .filter((c) => c.url.includes("/rpc/" + rpc))
    .map((c) => JSON.parse(c.body))

export async function openPage(tab?: string) {
  role = "admin"
  await signInByEmail()
  await userEvent.click(
    await screen.findByRole("link", { name: "Organização" })
  )
  if (tab) await userEvent.click(await screen.findByRole("tab", { name: tab }))
  await screen.findByRole("heading", { name: "Organização" })
}
export const names = () =>
  screen
    .getAllByRole("row")
    .slice(1)
    .map((r) => r.querySelector("a")!.lastChild!.textContent)
export const pick = async (label: string, option: string | RegExp) => {
  await userEvent.click(screen.getByRole("combobox", { name: label }))
  await userEvent.click(await screen.findByRole("option", { name: option }))
}
export const save = () =>
  userEvent.click(screen.getByRole("button", { name: "Guardar" }))

export async function openPerson(name: string) {
  await openPage()
  await userEvent.click(await screen.findByRole("link", { name }))
  await screen.findByRole("heading", { name })
}
export const tabs = () => screen.getAllByRole("tab").map((e) => e.textContent)

export const menu = async (button: string) => {
  await userEvent.click(await screen.findByRole("button", { name: button }))
  return (await screen.findAllByRole("menuitem")).map((e) => e.textContent)
}
export const choose = async (item: string) =>
  userEvent.click(screen.getByRole("menuitem", { name: item }))

/** What /app/map.json answers (made from docs/inventory.md on the real site). */
export const siteMap = {
  published: "2026-12-12T10:00:00Z",
  count: { done: 2, waiting: 1, loose: 0, leaves: 0 },
  tree: {
    name: "OS",
    state: "waiting",
    children: [
      { name: "Contacts", state: "done", children: [] },
      { name: "Upload", state: "waiting", reason: "key", children: [] },
    ],
  },
}

/** The tests change how the pretend Supabase answers. */
export function setMock(p: {
  role?: string
  pinAnswer?: [number, object]
  passwordOk?: boolean
  companyLanguage?: string
  myLanguage?: string | null
  askFirst?: boolean
  contactsRefuse?: boolean
}) {
  if (p.role !== undefined) role = p.role
  if (p.pinAnswer !== undefined) pinAnswer = p.pinAnswer
  if (p.passwordOk !== undefined) passwordOk = p.passwordOk
  if (p.companyLanguage !== undefined) companyLanguage = p.companyLanguage
  if (p.myLanguage !== undefined) myLanguage = p.myLanguage
  if (p.askFirst !== undefined) askFirst = p.askFirst
  if (p.contactsRefuse !== undefined) contactsRefuse = p.contactsRefuse
}
