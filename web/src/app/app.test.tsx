import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, expect, test, vi } from "vitest"

// A pretend Supabase: every request of the app passes here, nothing touches the network.
vi.mock("@/config/app", () => ({
  SUPABASE_URL: "https://db.test",
  SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
  AUTH_WORKER_URL: "https://auth.test",
  BASE_PATH: "/app",
}))
import { App } from "./app"
import { setLanguage } from "@/i18n"
import { normalize, whatsappHref } from "@/lib/contacts"
import { supabase } from "@/lib/supabase"

const b64 = (o: object) =>
  btoa(JSON.stringify(o))
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
const exp = Math.floor(Date.now() / 1000) + 3600
const jwt = `${b64({ alg: "HS256" })}.${b64({ sub: "u1", exp, role: "authenticated" })}.${b64({})}`
const user = { id: "u1", aud: "authenticated", email: "a@b.pt" }
// jsdom lacks these; the Radix select asks for them.
Element.prototype.scrollIntoView = () => {}
vi.stubGlobal(
  "ResizeObserver",
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
)
Element.prototype.hasPointerCapture = () => false
let role = "manager"
let pinAnswer: [number, object] = [
  200,
  { access_token: jwt, refresh_token: "r" },
]
let passwordOk = true
let companyLanguage = "pt"
let myLanguage: string | null = null
const sessions = (s: Storage) =>
  Object.keys(s).filter((k) => k.startsWith("sb-")).length
let calls: { method: string; url: string; body: string }[] = []
const perm = (
  key: string,
  scopes: string[],
  needs: string | null = null,
  admin_only = false
) => ({ key, theme: "employees", scopes, needs, admin_only })
const ALL = ["self", "stores", "company"]
const overview = {
  can_edit: true,
  can_add: true,
  can_export: true,
  all_stores: true,
  invite_days: 7,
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
            ])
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

async function signInByEmail() {
  render(<App />)
  await userEvent.type(
    await screen.findByRole("textbox", { name: "Email" }),
    "a@b.pt"
  )
  await userEvent.type(screen.getByLabelText("Palavra-passe"), "segredo-longo")
  await userEvent.click(screen.getByRole("button", { name: "Entrar" }))
}

test("sem sessão, qualquer página vai dar à entrada", async () => {
  history.replaceState(null, "", "/app/contacts")
  render(<App />)
  await screen.findByRole("heading", { name: "Entrar" })
  expect(location.pathname).toBe("/app/sign-in")
  expect(calls.some((c) => c.url.includes("/rest/v1/suppliers"))).toBe(false)
})

test("entra por email, vê os contactos e a cor da empresa; nunca pede dados bancários", async () => {
  await signInByEmail()
  await screen.findByText("Makro")
  expect(document.documentElement.style.getPropertyValue("--primary")).toBe(
    "teal"
  )
  const names = [...document.querySelectorAll('[data-slot="card-title"]')].map(
    (e) => e.textContent
  )
  expect(names[0]).toContain("Água & Cia") // favourites first
  expect(
    screen.getByRole("link", { name: "WhatsApp" }).getAttribute("href")
  ).toBe("https://wa.me/351912345678")
  expect(calls.find((c) => c.url.includes("suppliers"))!.url).not.toMatch(
    /iban|bank/
  )
  await userEvent.type(screen.getByRole("searchbox"), "agua")
  expect(screen.queryByText("Makro")).toBeNull()
  expect(sessions(localStorage)).toBe(1)
})

test("palavra-passe errada", async () => {
  passwordOk = false
  await signInByEmail()
  await screen.findByText("Email ou palavra-passe errados.")
})

test("staff entra por PIN, só lê, e a sessão acaba ao fechar o browser", async () => {
  role = "staff"
  render(<App />)
  await userEvent.click(await screen.findByRole("tab", { name: "PIN" }))
  await userEvent.type(screen.getByLabelText("Nome"), "bishnu")
  await userEvent.type(screen.getByLabelText("PIN (6 números)"), "482915")
  await userEvent.click(screen.getByRole("button", { name: "Entrar" }))
  await screen.findByText("Makro")
  expect(sessions(localStorage)).toBe(0)
  await userEvent.click(screen.getByRole("tab", { name: /Emergências/ }))
  expect(
    await screen.findByText("112", { selector: '[data-slot="card-title"]' })
  ).toBeTruthy()
  expect(screen.queryByRole("button", { name: "Editar" })).toBeNull()
  expect(screen.queryByRole("link", { name: "Organização" })).toBeNull()
})

test.each([
  [401, "wrong", "Nome ou PIN errados."],
  [429, "locked", /Demasiadas tentativas/],
  [502, "unavailable", /Não foi possível entrar/],
])("PIN recusado: %s %s", async (status, error, text) => {
  pinAnswer = [status as number, { error }]
  render(<App />)
  await userEvent.click(await screen.findByRole("tab", { name: "PIN" }))
  await userEvent.type(screen.getByLabelText("Nome"), "x")
  await userEvent.type(screen.getByLabelText("PIN (6 números)"), "111112")
  await userEvent.click(screen.getByRole("button", { name: "Entrar" }))
  await screen.findByText(text)
  expect(
    (screen.getByLabelText("PIN (6 números)") as HTMLInputElement).value
  ).toBe("")
})

test("gerente cria um serviço; sem nome não grava", async () => {
  await signInByEmail()
  await userEvent.click(await screen.findByRole("tab", { name: /Serviços/ }))
  await userEvent.click(screen.getByRole("button", { name: "Novo serviço" }))
  const dialog = within(await screen.findByRole("dialog"))
  await userEvent.click(dialog.getByRole("button", { name: "Guardar" }))
  dialog.getByText("Preenche os campos obrigatórios.")
  expect(
    calls.some(
      (c) => c.method === "POST" && c.url.includes("/rest/v1/contacts")
    )
  ).toBe(false)
  await userEvent.type(dialog.getByLabelText("Nome *"), "Canalizador")
  await userEvent.click(dialog.getByRole("button", { name: "Guardar" }))
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
  const post = calls.find(
    (c) => c.method === "POST" && c.url.includes("/rest/v1/contacts")
  )!
  expect(JSON.parse(post.body)).toMatchObject({
    name: "Canalizador",
    group_name: "servicos",
    company_id: "c1",
  })
})

const sent = (rpc: string) =>
  calls
    .filter((c) => c.url.includes("/rpc/" + rpc))
    .map((c) => JSON.parse(c.body))
test("sem escolha nenhuma, tudo nasce em inglês", async () => {
  setLanguage(null)
  companyLanguage = "en"
  role = "admin"
  render(<App />)
  await screen.findByRole("heading", { name: "Sign in" })
  expect(document.documentElement.lang).toBe("en")
  await userEvent.type(
    screen.getByLabelText("Email", { selector: "input" }),
    "a@b.pt"
  )
  await userEvent.type(screen.getByLabelText("Password"), "segredo-longo")
  await userEvent.click(screen.getByRole("button", { name: "Sign in" }))
  await screen.findByRole("heading", { name: "Contacts" })
  await userEvent.click(screen.getByRole("link", { name: "Organization" }))
  await screen.findByText(/Inactive · Invited/)
})

test("a língua da pessoa ganha à da empresa; escolher grava", async () => {
  companyLanguage = "en"
  myLanguage = "pt"
  role = "admin"
  await signInByEmail()
  await screen.findByRole("heading", { name: "Contactos" })
  const choose = async (menu: string, item: string) => {
    await userEvent.click(screen.getByRole("button", { name: /Ana/ }))
    await userEvent.click(await screen.findByRole("menuitem", { name: menu }))
    await userEvent.click(
      await screen.findByRole("menuitemradio", { name: item })
    )
  }
  await choose("O meu idioma", "O da empresa")
  await screen.findByRole("heading", { name: "Contacts" })
  expect(sent("set_my_language")).toEqual([
    { p_company: "c1", p_language: null },
  ])
  await choose("Company language", "Português")
  await screen.findByRole("heading", { name: "Contactos" })
  expect(companyLanguage).toBe("pt")
})

test("a língua escolhida na entrada fica a ser a da pessoa", async () => {
  companyLanguage = "en"
  setLanguage("en")
  render(<App />)
  await userEvent.click(
    await screen.findByRole("combobox", { name: "Language" })
  )
  await userEvent.click(
    await screen.findByRole("option", { name: "Português" })
  )
  cleanup()
  await signInByEmail()
  await screen.findByRole("heading", { name: "Contactos" })
  expect(sent("set_my_language")).toEqual([
    { p_company: "c1", p_language: "pt" },
  ])
})

test("os endereços antigos continuam a abrir", async () => {
  history.replaceState(null, "", "/app/entrar")
  render(<App />)
  await screen.findByRole("heading", { name: "Entrar" })
  expect(location.pathname).toBe("/app/sign-in")
})

async function openPage(tab?: string) {
  role = "admin"
  await signInByEmail()
  await userEvent.click(
    await screen.findByRole("link", { name: "Organização" })
  )
  if (tab) await userEvent.click(await screen.findByRole("tab", { name: tab }))
  await screen.findByRole("heading", { name: "Organização" })
}
const names = () =>
  screen
    .getAllByRole("row")
    .slice(1)
    .map((r) => r.querySelector("a")!.lastChild!.textContent)
const pick = async (label: string, option: string | RegExp) => {
  await userEvent.click(screen.getByRole("combobox", { name: label }))
  await userEvent.click(await screen.findByRole("option", { name: option }))
}
const save = () =>
  userEvent.click(screen.getByRole("button", { name: "Guardar" }))

test("pessoas: colunas, pesquisa, filtros e menu de cada linha", async () => {
  await openPage()
  await screen.findByText("Bishnu")
  expect(screen.getAllByRole("columnheader").map((e) => e.textContent)).toEqual(
    ["", "Pessoa", "Função", "Lojas", "Entrada", "Estado do acesso", ""]
  )
  expect(names()).toEqual(["Ana", "Bishnu", "Rui"])
  screen.getByText(/^Enviado .* · Expira/)
  screen.getByText(/^há \d+ anos$/)
  await userEvent.type(screen.getByRole("searchbox"), "bís")
  expect(names()).toEqual(["Bishnu"])
  await userEvent.clear(screen.getByRole("searchbox"))
  await userEvent.click(screen.getByRole("button", { name: "Filtrar" }))
  await pick("Função", "Administrator")
  expect(names()).toEqual(["Ana"])
  await pick("Função", "Qualquer função")
  await pick("Lojas", "Loja Dois") // whoever has every store counts
  expect(names()).toEqual(["Ana", "Rui"])
  await pick("Estado do acesso", /Convidada/)
  expect(names()).toEqual(["Rui"])
  await pick("Estado do acesso", /Desativada/)
  screen.getByText("Ninguém para mostrar.")
  await userEvent.click(screen.getByRole("button", { name: "Limpar" }))
  await userEvent.keyboard("{Escape}")
  await userEvent.click(screen.getByRole("button", { name: "Colunas" }))
  await userEvent.click(
    await screen.findByRole("menuitemcheckbox", { name: "Lojas" })
  )
  await userEvent.keyboard("{Escape}")
  expect(screen.queryByRole("columnheader", { name: "Lojas" })).toBeNull()
  expect(screen.queryByRole("button", { name: "Ações: Ana" })).toBeNull()
  expect(await menu("Ações: Rui")).toEqual([
    "Reenviar convite",
    "Mudar a função",
  ])
  await choose("Reenviar convite")
  const link = await screen.findByLabelText<HTMLInputElement>("Link do convite")
  expect(link.value).toMatch(/\/app\/invite#tok$/)
})

test("pessoas: abre na vista por defeito; quem saiu só aparece com o filtro", async () => {
  overview.views = [
    {
      id: "v1",
      name: "Sala",
      config: { columns: ["role"], status: "deactivated" },
      is_default: true,
      mine: false,
    },
  ]
  overview.members[1].status = "deactivated"
  await openPage()
  await screen.findByRole("link", { name: "Bishnu" })
  expect(names()).toEqual(["Bishnu"])
  expect(screen.getAllByRole("columnheader")).toHaveLength(4)
  await userEvent.click(screen.getByRole("button", { name: "Vista" }))
  await userEvent.click(
    await screen.findByRole("menuitemradio", { name: "Todas as pessoas" })
  )
  expect(names()).toEqual(["Ana", "Rui"])
  overview.views = []
  overview.members[1].status = "active"
})

test("adicionar pessoa: secções, cópia, obrigatórios e convite", async () => {
  await openPage()
  await userEvent.click(
    await screen.findByRole("button", { name: "Adicionar pessoa" })
  )
  const d = within(await screen.findByRole("dialog"))
  const at = (name: string) =>
    d.getByRole<HTMLButtonElement>("button", { name })
  expect(
    within(d.getByRole("navigation"))
      .getAllByRole("button")
      .map((e) => e.textContent)
  ).toEqual([
    "Informação geral",
    "Ficha de RH",
    "Contrato",
    "O que se entrega",
    "Campos personalizados",
    "Acesso",
  ])
  expect(at("Anterior").disabled).toBe(true)
  await userEvent.click(at("Acesso"))
  expect(at("Seguinte").disabled).toBe(true)
  await userEvent.click(d.getByRole("radio", { name: "Não convidar ainda" }))
  expect(
    d.getByRole<HTMLButtonElement>("radio", { name: "Link por WhatsApp" })
      .disabled
  ).toBe(true)
  await userEvent.click(at("Adicionar pessoa"))
  d.getByText("Escreve o nome e o apelido.")
  await userEvent.type(d.getByLabelText("Nome *"), "Nova")
  await userEvent.type(d.getByLabelText("Apelido *"), "Pessoa")
  await userEvent.type(d.getByLabelText("Telefone *"), "912345678")
  await pick("Copiar de outra pessoa", "Rui")
  expect(d.getByLabelText("Função *").textContent).toBe("Sala")
  expect(
    d
      .getByRole("checkbox", { name: "Todas as lojas" })
      .getAttribute("aria-checked")
  ).toBe("true")
  await userEvent.click(at("Adicionar pessoa"))
  d.getByText("Preenche os campos obrigatórios.")
  await pick("Farda *", "M")
  await userEvent.click(at("O que se entrega"))
  await userEvent.click(at("Adicionar item"))
  await userEvent.type(d.getByLabelText("Item 1"), "Chave")
  await userEvent.click(at("Acesso"))
  await userEvent.click(d.getByRole("radio", { name: "Link por WhatsApp" }))
  await userEvent.click(at("Adicionar e convidar"))
  const go = await screen.findByRole<HTMLAnchorElement>("link", {
    name: "Enviar por WhatsApp",
  })
  expect(go.href).toContain("invite%23tok")
  expect(sent("add_person")).toEqual([
    {
      p_company: "c1",
      p: {
        first_name: "Nova",
        last_name: "Pessoa",
        email: "",
        phone: "912345678",
        start: "",
        role: "r1",
        all_stores: true,
        stores: [],
        exceptions: { terminate: "stores" },
        hr_by: "later",
        items: ["Chave"],
        custom: { f1: "M" },
        invite: true,
      },
    },
  ])
})

test("campos personalizados: criar e editar", async () => {
  role = "admin"
  await signInByEmail()
  await userEvent.click(
    await screen.findByRole("link", { name: "Campos personalizados" })
  )
  await userEvent.click(
    await screen.findByRole("button", { name: "Adicionar campo" })
  )
  await userEvent.type(await screen.findByLabelText("Título"), "Calçado")
  expect(screen.queryByLabelText("Opção 1")).toBeNull()
  await pick("Tipo de campo", "Escolha única")
  await userEvent.type(screen.getByLabelText("Opção 1"), "40")
  await userEvent.click(screen.getByRole("button", { name: "Criar campo" }))
  await waitFor(() =>
    expect(sent("save_custom_field")).toEqual([
      {
        p_company: "c1",
        p_field: null,
        p: {
          title: "Calçado",
          type: "choice",
          required: false,
          options: ["40"],
        },
      },
    ])
  )
  await menu("Ações: Farda")
  await choose("Editar")
  expect(
    (await screen.findByLabelText<HTMLInputElement>("Opção 2")).value
  ).toBe("M")
})

test("convite: só se gasta no botão; sem email dá logo o PIN", async () => {
  history.replaceState(null, "", "/app/invite#tok")
  render(<App />)
  const accept = await screen.findByRole("button", { name: "Aceitar convite" })
  expect(calls.some((c) => c.url.includes("/invite/accept"))).toBe(false)
  await userEvent.click(accept)
  await screen.findByText("123789")
  await userEvent.click(screen.getByRole("button", { name: "Continuar" }))
  await screen.findByRole("heading", { name: "Entrar" })
  expect(location.hash).toBe("")
})

test("convite que já não vale", async () => {
  history.replaceState(null, "", "/app/invite#velho")
  render(<App />)
  await screen.findByText(/já não é válido/)
})

async function openPerson(name: string) {
  await openPage()
  await userEvent.click(await screen.findByRole("link", { name }))
  await screen.findByRole("heading", { name })
}
test("pessoa: função, lojas e exceções; o que depende de outra vai atrás", async () => {
  await openPerson("Rui")
  screen.getByText("Função: Desligado") // the exception he already has
  await userEvent.click(screen.getByRole("button", { name: "Nova exceção" }))
  expect(
    (await screen.findAllByRole("menuitem")).map((e) => e.textContent)
  ).toEqual([
    "Adicionar pessoas",
    "Importar pessoas",
    "Ver dados pessoais",
    "Editar dados pessoais",
  ])
  await userEvent.click(
    screen.getByRole("menuitem", { name: "Ver dados pessoais" })
  )
  await save()
  await screen.findByText("Escolhe o que a exceção nova dá.")
  // never beyond what the role sees
  await userEvent.click(
    screen.getByRole("combobox", { name: "Ver dados pessoais" })
  )
  expect(
    (await screen.findAllByRole("option")).map((e) => e.textContent)
  ).toEqual(["Desligado", "Só dos próprios"])
  await userEvent.click(screen.getByRole("option", { name: "Desligado" }))
  await userEvent.click(
    screen.getByRole("button", { name: "Repor: Dar saída a pessoas" })
  )
  await save()
  await screen.findByRole("heading", { name: "Organização" })
  expect(sent("change_access")).toEqual([
    {
      p_company: "c1",
      p_change: {
        type: "person",
        member: "m2",
        role: "r1",
        exceptions: { see_personal_info: "", edit_personal_info: "" },
        all_stores: true,
        stores: [],
      },
      p_confirm: null,
    },
  ])
})

test("pessoa: quem só tem PIN não recebe o que um PIN não abre; exceções impossíveis caem", async () => {
  await openPerson("Bishnu")
  expect(screen.queryByRole("button", { name: "Ações" })).toBeNull()
  await userEvent.click(screen.getByRole("button", { name: "Nova exceção" }))
  expect(
    (await screen.findAllByRole("menuitem")).map((e) => e.textContent)
  ).toEqual(["Ver dados pessoais"])
  cleanup()
  await supabase.auth.signOut({ scope: "local" })
  history.replaceState(null, "", "/app/sign-in")
  await openPerson("Rui")
  await userEvent.click(screen.getByRole("combobox", { name: "Função" }))
  // the administrator role is not given here
  expect(
    (await screen.findAllByRole("option")).map((e) => e.textContent)
  ).toEqual(["Sala", "Livre", "Employee"])
  await userEvent.click(screen.getByRole("option", { name: "Livre" }))
  expect(screen.queryByRole("button", { name: /^Repor/ })).toBeNull()
  await userEvent.click(
    screen.getByRole("checkbox", { name: "Todas as lojas" })
  )
  await userEvent.click(screen.getByRole("checkbox", { name: "Loja Um" }))
  await save()
  await waitFor(() => expect(sent("change_access")).toHaveLength(1))
  expect(sent("change_access")[0]).toMatchObject({
    p_change: { role: "r2", exceptions: {}, stores: ["s1"], all_stores: false },
  })
})

test("pessoa: o administrador tem só acesso total; dar o estatuto mostra o que muda", async () => {
  askFirst = true
  await openPerson("Ana")
  await screen.findByText("Acesso total")
  expect(screen.queryByRole("combobox")).toBeNull()
  await userEvent.click(screen.getByRole("link", { name: "Organização" }))
  await userEvent.click(await screen.findByRole("link", { name: "Rui" }))
  await userEvent.click(await screen.findByRole("button", { name: "Ações" }))
  await userEvent.click(
    await screen.findByRole("menuitem", { name: "Tornar administrador" })
  )
  const dialog = within(await screen.findByRole("dialog"))
  dialog.getByText("Adicionar pessoas")
  dialog.getByText("Ver: Bishnu")
  dialog.getByText("Ver dados pessoais: Das suas lojas → Só dos próprios")
  await userEvent.click(dialog.getByRole("button", { name: "Confirmar" }))
  await waitFor(() =>
    expect(sent("change_access")).toMatchObject([
      {
        p_change: { type: "admin", member: "m2", admin: true },
        p_confirm: null,
      },
      { p_confirm: "abc" },
    ])
  )
})

const menu = async (button: string) => {
  await userEvent.click(await screen.findByRole("button", { name: button }))
  return (await screen.findAllByRole("menuitem")).map((e) => e.textContent)
}
const choose = async (item: string) =>
  userEvent.click(screen.getByRole("menuitem", { name: item }))

test("funções: pessoas e permissões de cada uma; duplicar; só se apaga a vazia", async () => {
  await openPage("Funções")
  await screen.findByText("Sala")
  expect(
    screen
      .getAllByRole("row")
      .slice(1)
      .map((r) =>
        [...r.querySelectorAll("td")].slice(0, 3).map((c) => c.textContent)
      )
  ).toEqual([
    ["Administrator", "1", "2"],
    ["Sala", "1", "2"],
    ["Livre", "0", "0"],
    ["Employee", "1", "1"],
  ])
  expect(await menu("Ações: Administrator")).toEqual([
    "Duplicar",
    "Visibilidade",
  ])
  await userEvent.keyboard("{Escape}")
  expect(await menu("Ações: Livre")).toContain("Apagar")
  await choose("Apagar")
  await userEvent.click(await screen.findByRole("button", { name: "Apagar" }))
  await waitFor(() => expect(sent("archive_role")).toEqual([{ p_role: "r2" }]))
  expect(await menu("Ações: Sala")).not.toContain("Apagar") // someone has it
  await choose("Duplicar")
  expect((await screen.findByLabelText<HTMLInputElement>("Nome")).value).toBe(
    "Cópia de Sala"
  )
  await save()
  await screen.findByRole("heading", { name: "Livre" })
  expect(sent("create_role")).toEqual([
    { p_company: "c1", p_name: "Cópia de Sala", p_copy: "r1" },
  ])
})

test("função: permissões ligam-se umas às outras e confirmam-se", async () => {
  askFirst = true
  await openPage("Funções")
  await userEvent.click(await screen.findByRole("link", { name: "Sala" }))
  await userEvent.click(await screen.findByRole("tab", { name: "Permissões" }))
  const on = (name: string) =>
    screen.getByRole("switch", { name }).getAttribute("aria-checked")
  expect(screen.queryByRole("switch", { name: /administradores/ })).toBeNull()
  await userEvent.click(
    screen.getByRole("switch", { name: "Importar pessoas" })
  )
  expect(on("Adicionar pessoas")).toBe("true")
  await userEvent.click(
    screen.getByRole("switch", { name: "Ver dados pessoais" })
  )
  expect(on("Editar dados pessoais")).toBe("false")
  await userEvent.click(screen.getByRole("tab", { name: "Visibilidade" }))
  await userEvent.click(screen.getByRole("tab", { name: "Permissões" }))
  await userEvent.click(
    screen.getByRole("button", { name: "Guardar alterações" })
  )
  await userEvent.click(
    await screen.findByRole("button", { name: "Confirmar" })
  )
  await waitFor(() => expect(sent("change_access")).toHaveLength(2))
  expect(sent("change_access")[1]).toEqual({
    p_company: "c1",
    p_change: {
      type: "permissions",
      role: "r1",
      grants: { add_employees: "on", import_employees: "on" },
    },
    p_confirm: "abc",
  })
})

test("função: o Administrator não se edita", async () => {
  await openPage("Funções")
  await userEvent.click(
    await screen.findByRole("link", { name: "Administrator" })
  )
  await userEvent.click(await screen.findByRole("tab", { name: "Permissões" }))
  expect(
    screen.getAllByRole<HTMLButtonElement>("switch").every((s) => s.disabled)
  ).toBe(true)
  expect(
    screen.queryByRole("button", { name: "Guardar alterações" })
  ).toBeNull()
})

test("função: juntar pessoas, mudar de função e escolher quem vê", async () => {
  await openPage("Funções")
  await userEvent.click(await screen.findByRole("link", { name: "Sala" }))
  await userEvent.click(
    await screen.findByRole("button", { name: "Juntar pessoas" })
  )
  // never me
  expect(screen.queryByRole("checkbox", { name: "Ana" })).toBeNull()
  await userEvent.click(
    await screen.findByRole("checkbox", { name: "Escolher todas" })
  )
  await userEvent.click(screen.getByRole("button", { name: "Juntar (1)" }))
  await waitFor(() => expect(sent("change_access")).toHaveLength(1))
  await menu("Ações: Rui")
  await choose("Mudar para outra função")
  await pick("Função", "Administrator")
  await save()
  await waitFor(() => expect(sent("change_access")).toHaveLength(2))
  await userEvent.click(screen.getByRole("tab", { name: "Visibilidade" }))
  await userEvent.click(screen.getByRole("radio", { name: "Grupo dinâmico" }))
  const saveAll = () =>
    userEvent.click(screen.getByRole("button", { name: "Guardar alterações" }))
  await saveAll()
  await screen.findByText("Escolhe pelo menos um.")
  await userEvent.click(screen.getByRole("checkbox", { name: "Employee" }))
  await saveAll()
  await waitFor(() => expect(sent("change_access")).toHaveLength(3))
  expect(sent("change_access").map((c) => c.p_change)).toEqual([
    { type: "move", role: "r1", members: ["m1"] },
    { type: "move", role: "r0", members: ["m2"] },
    { type: "visibility", role: "r1", visibility: "roles", seen: ["r3"] },
  ])
})

test("histórico: quem mudou o quê, com filtros e o antes e depois", async () => {
  await openPage("Funções")
  await userEvent.click(await screen.findByRole("link", { name: "Histórico" }))
  await screen.findByText("Função editada: Sala")
  await userEvent.click(screen.getByRole("button", { name: "Ver detalhes" }))
  const dialog = within(await screen.findByRole("dialog"))
  dialog.getByText("Dar saída a pessoas: Desligado")
  dialog.getByText("Dar saída a pessoas: Das suas lojas")
  await userEvent.keyboard("{Escape}")
  await pick("Pessoa", "Rui")
  await waitFor(() =>
    expect(sent("access_history").at(-1)).toMatchObject({ p_member: "m2" })
  )
})

test.each([
  "people",
  "person",
  "roles",
  "role",
  "access-history",
  "access",
  "custom-fields",
])("quem não gere pessoas não abre /%s", async (address) => {
  await signInByEmail()
  await screen.findByText("Makro")
  expect(screen.queryByRole("link", { name: "Organização" })).toBeNull()
  cleanup()
  history.replaceState(null, "", "/app/" + address)
  render(<App />)
  await screen.findByText("Makro")
  expect(location.pathname).toBe("/app/contacts")
  expect(calls.some((c) => c.url.includes("access_overview"))).toBe(false)
})

test("link do email só se gasta quando a pessoa carrega no botão", async () => {
  history.replaceState(
    null,
    "",
    "/app/palavra-passe?token_hash=abc&type=invite"
  )
  render(<App />)
  await screen.findByRole("button", { name: "Continuar" })
  expect(calls.some((c) => c.url.includes("/verify"))).toBe(false)
})

test("regras dos contactos", () => {
  expect(normalize("Ágüa Ç")).toBe("agua c")
  expect(whatsappHref("https://chat.whatsapp.com/x")).toBe(
    "https://chat.whatsapp.com/x"
  )
  expect(whatsappHref("123")).toBeUndefined()
  expect(whatsappHref("javascript:alert(1)")).toBeUndefined()
})
