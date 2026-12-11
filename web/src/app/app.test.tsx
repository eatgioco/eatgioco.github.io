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
const account = (o: object) => ({
  person_id: "p0",
  member_id: "m0",
  name: "x",
  job_title: null,
  is_admin: false,
  role_name: "Staff",
  by_email: false,
  email: null,
  active: true,
  is_me: false,
  has_pin: true,
  last_sign_in_at: null,
  ...o,
})
const accounts = [
  account({ name: "Ana", is_admin: true, is_me: true, person_id: "p9" }),
  account({ name: "Bishnu", person_id: "p1", member_id: "m1" }),
  account({ name: "Rui", person_id: "p2", member_id: "m2", active: false }),
  account({
    name: "Zé",
    person_id: "p3",
    member_id: null,
    role_name: null,
    active: null,
  }),
]
const overview = {
  areas: ["sales", "cash", "banking", "people"],
  pin_limits: { sales: "write", cash: "write", banking: "", people: "" },
  can_grant_admin: true,
  stores: [
    { id: "s1", name: "Loja Um" },
    { id: "s2", name: "Loja Dois" },
  ],
  roles: [
    {
      id: "r1",
      name: "Sala",
      people: 2,
      levels: { cash: "read", sales: "read" },
    },
    { id: "r2", name: "Livre", people: 0, levels: {} },
  ],
  members: [
    {
      id: "m9",
      name: "Ana",
      role_id: null,
      is_admin: true,
      can_grant_admin: true,
      active: true,
      is_me: true,
      only_pin: false,
      all_stores: true,
      stores: [],
      exceptions: {},
    },
    {
      id: "m1",
      name: "Bishnu",
      role_id: "r1",
      is_admin: false,
      can_grant_admin: false,
      active: true,
      is_me: false,
      only_pin: true,
      all_stores: false,
      stores: ["s1"],
      exceptions: { sales: "" },
    },
  ],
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
      if (url.includes("/rpc/admin_accounts")) return json(200, accounts)
      if (url.includes("/rpc/create_staff_account"))
        return body.includes("Repetida")
          ? json(400, { message: "name_taken", code: "P0001" })
          : json(200, "m9")
      if (url.includes("/rpc/access_overview")) return json(200, overview)
      if (/rpc\/(save_access|save_role|archive_role)/.test(url))
        return json(204, null)
      if (/rpc\/set_(store_pin|account_active)/.test(url))
        return json(204, null)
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
  expect(screen.queryByRole("link", { name: "Contas" })).toBeNull()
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

async function openAccounts() {
  role = "admin"
  await signInByEmail()
  await userEvent.click(await screen.findByRole("link", { name: "Contas" }))
  await screen.findByText("Bishnu")
}
const sent = (rpc: string) =>
  calls
    .filter((c) => c.url.includes("/rpc/" + rpc))
    .map((c) => JSON.parse(c.body))
const row = (name: string) =>
  within(
    screen
      .getAllByText(name)
      .map((e) => e.closest("tr"))
      .find(Boolean) as HTMLElement
  )

test.each(["manager", "staff"])(
  "%s não abre as contas, nem com o endereço",
  async (r) => {
    role = r
    await signInByEmail()
    await screen.findByText("Makro")
    cleanup()
    history.replaceState(null, "", "/app/accounts")
    render(<App />)
    await screen.findByText("Makro")
    expect(location.pathname).toBe("/app/contacts")
    expect(calls.some((c) => c.url.includes("admin_accounts"))).toBe(false)
  }
)

test("contas: estados, e a minha conta não se desativa", async () => {
  await openAccounts()
  row("Bishnu").getByText("Ativa")
  row("Rui").getByText("Desativada")
  row("Zé").getByText("Sem conta")
  expect(row("Ana").queryByRole("button")).toBeNull()
  await userEvent.type(screen.getByRole("searchbox"), "ze")
  expect(screen.queryByText("Bishnu")).toBeNull()
})

test("contas: PIN fraco não segue, PIN bom segue", async () => {
  await openAccounts()
  await userEvent.click(row("Bishnu").getByRole("button"))
  await userEvent.click(
    await screen.findByRole("menuitem", { name: "Novo PIN" })
  )
  const pin = await screen.findByLabelText("PIN (6 números)")
  const again = screen.getByLabelText("Repete o PIN")
  await userEvent.type(pin, "123456")
  await userEvent.type(again, "123456")
  await userEvent.click(screen.getByRole("button", { name: "Guardar" }))
  await screen.findByText(/não pode ser 000000/)
  expect(sent("set_store_pin")).toEqual([])
  await userEvent.clear(pin)
  await userEvent.clear(again)
  await userEvent.type(pin, "482915")
  await userEvent.type(again, "482915")
  await userEvent.click(screen.getByRole("button", { name: "Guardar" }))
  await screen.findByText("PIN novo de Bishnu guardado.")
  expect(sent("set_store_pin")).toEqual([{ p_person: "p1", p_pin: "482915" }])
})

test("contas: desativar pede confirmação; ativar não", async () => {
  await openAccounts()
  await userEvent.click(row("Bishnu").getByRole("button"))
  await userEvent.click(
    await screen.findByRole("menuitem", { name: "Desativar" })
  )
  const dialog = within(await screen.findByRole("dialog"))
  expect(sent("set_account_active")).toEqual([])
  await userEvent.click(dialog.getByRole("button", { name: "Desativar" }))
  await screen.findByText("Conta de Bishnu desativada.")
  await userEvent.click(row("Rui").getByRole("button"))
  await userEvent.click(await screen.findByRole("menuitem", { name: "Ativar" }))
  await screen.findByText("Conta de Rui ativada.")
  expect(sent("set_account_active")).toEqual([
    { p_member: "m1", p_active: false },
    { p_member: "m2", p_active: true },
  ])
})

test("contas: criar uma pessoa nova e dar conta a quem já é da equipa", async () => {
  await openAccounts()
  await userEvent.click(screen.getByRole("button", { name: "Nova conta" }))
  await userEvent.type(await screen.findByLabelText("Nome"), "Repetida")
  await userEvent.type(screen.getByLabelText("PIN (6 números)"), "482915")
  await userEvent.type(screen.getByLabelText("Repete o PIN"), "482915")
  await userEvent.click(screen.getByRole("button", { name: "Criar conta" }))
  await screen.findByText(/Já há alguém com este nome/)
  await userEvent.clear(screen.getByLabelText("Nome"))
  await userEvent.type(screen.getByLabelText("Nome"), "Eva")
  await userEvent.click(screen.getByRole("button", { name: "Criar conta" }))
  await screen.findByText("Conta de Eva criada.")
  await userEvent.click(row("Zé").getByRole("button", { name: "Criar conta" }))
  expect(screen.queryByLabelText("Nome")).toBeNull()
  await userEvent.type(
    await screen.findByLabelText("PIN (6 números)"),
    "593826"
  )
  await userEvent.type(screen.getByLabelText("Repete o PIN"), "593826")
  await userEvent.click(screen.getByRole("button", { name: "Criar conta" }))
  await screen.findByText("Conta de Zé criada.")
  expect(sent("create_staff_account").at(-1)).toMatchObject({
    p_company: "c1",
    p_person: "p3",
    p_pin: "593826",
  })
})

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
  await userEvent.click(screen.getByRole("link", { name: "Accounts" }))
  await screen.findByText("Deactivated")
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

async function openPage(link: string, heading: string) {
  role = "admin"
  await signInByEmail()
  await userEvent.click(await screen.findByRole("link", { name: link }))
  await screen.findByRole("heading", { name: heading })
}
const boxOf = (name: string) =>
  screen.getByRole("checkbox", { name }) as HTMLButtonElement

test("acessos: grelha, exceções, PIN e a minha linha fechada", async () => {
  await openPage("Acessos", "Acessos")
  await screen.findByRole("checkbox", { name: "Bishnu · Caixa · Ver" })
  expect(boxOf("Bishnu · Caixa · Ver").dataset.state).toBe("checked")
  expect(boxOf("Bishnu · Vendas · Ver").dataset.state).toBe("unchecked") // exception
  expect(boxOf("Bishnu · Vendas · Editar").disabled).toBe(true) // I only view sales
  expect(boxOf("Bishnu · Banco · Ver").disabled).toBe(true) // only PIN
  expect(boxOf("Ana · Caixa · Editar").disabled).toBe(true) // mine
  await userEvent.click(boxOf("Bishnu · Caixa · Editar"))
  await waitFor(() => expect(sent("save_access")).toHaveLength(1))
  expect(sent("save_access")[0]).toEqual({
    p_member: "m1",
    p_role: "r1",
    p_exceptions: { sales: "", cash: "write" },
    p_all_stores: false,
    p_stores: ["s1"],
  })
  await userEvent.click(
    await screen.findByRole("button", {
      name: "Repor o da função: Bishnu, Vendas",
    })
  )
  await waitFor(() => expect(sent("save_access")).toHaveLength(2))
  expect(sent("save_access")[1].p_exceptions).toEqual({})
})

test("acessos: mudar a função e as lojas", async () => {
  await openPage("Acessos", "Acessos")
  await userEvent.click(
    await screen.findByRole("button", { name: "Editar os acessos de Bishnu" })
  )
  expect(screen.queryByRole("checkbox", { name: /Administrador/ })).toBeNull() // only PIN
  await userEvent.click(screen.getByRole("combobox", { name: "Função" }))
  await userEvent.click(await screen.findByRole("option", { name: "Livre" }))
  await userEvent.click(screen.getByRole("checkbox", { name: "Loja Dois" }))
  await userEvent.click(screen.getByRole("button", { name: "Guardar" }))
  await waitFor(() => expect(sent("save_access")).toHaveLength(1))
  expect(sent("save_access")[0]).toMatchObject({
    p_role: "r2",
    p_stores: ["s1", "s2"],
    p_exceptions: { sales: "" },
  })
})

test("funções: criar, duplicar; editar marca também ver", async () => {
  await openPage("Funções", "Funções")
  await userEvent.click(
    await screen.findByRole("button", { name: "Ações para Sala" })
  )
  await userEvent.click(
    await screen.findByRole("menuitem", { name: "Duplicar" })
  )
  expect(
    ((await screen.findByLabelText("Função")) as HTMLInputElement).value
  ).toBe("Cópia de Sala")
  await userEvent.click(screen.getByRole("checkbox", { name: "Vendas · Ver" }))
  await userEvent.click(
    screen.getByRole("checkbox", { name: "Criar e gerir pessoas · Editar" })
  )
  expect(
    screen.getByRole("checkbox", { name: "Criar e gerir pessoas · Ver" })
      .dataset.state
  ).toBe("checked")
  await userEvent.click(screen.getByRole("button", { name: "Guardar" }))
  await screen.findByText("Função Cópia de Sala guardada.")
  expect(sent("save_role")).toEqual([
    {
      p_company: "c1",
      p_role: null,
      p_name: "Cópia de Sala",
      p_levels: { cash: "read", sales: "", people: "write" },
    },
  ])
})

test("quem não gere pessoas não abre as funções nem os acessos", async () => {
  await signInByEmail()
  await screen.findByText("Makro")
  expect(screen.queryByRole("link", { name: "Acessos" })).toBeNull()
  cleanup()
  history.replaceState(null, "", "/app/access")
  render(<App />)
  await screen.findByText("Makro")
  expect(location.pathname).toBe("/app/contacts")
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
