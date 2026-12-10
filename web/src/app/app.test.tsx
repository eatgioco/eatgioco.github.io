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
let role = "manager"
let pinAnswer: [number, object] = [
  200,
  { access_token: jwt, refresh_token: "r" },
]
let passwordOk = true
let calls: { method: string; url: string; body: string }[] = []
const areas = () =>
  role === "staff"
    ? { suppliers: "read", team: "read" }
    : { suppliers: "write", team_sensitive: role === "admin" ? "write" : "" }

beforeEach(() => {
  calls = []
  role = "manager"
  passwordOk = true
  pinAnswer = [200, { access_token: jwt, refresh_token: "r" }]
  history.replaceState(null, "", "/app/entrar")
  vi.stubGlobal(
    "fetch",
    async (input: Request | string | URL, init?: RequestInit) => {
      const url = input instanceof Request ? input.url : String(input)
      const method = init?.method ?? "GET"
      calls.push({ method, url, body: String(init?.body ?? "") })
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
            name: "Ana",
            role,
            areas: areas(),
          },
        ])
      if (url.includes("/rpc/access_list"))
        return json(200, [
          {
            person_id: "p1",
            name: "Bishnu",
            job_title: "Assembler",
            has_pin: true,
            role: null,
            email: null,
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
  await userEvent.type(await screen.findByRole("textbox", { name: "Email" }), "a@b.pt")
  await userEvent.type(screen.getByLabelText("Palavra-passe"), "segredo-longo")
  await userEvent.click(screen.getByRole("button", { name: "Entrar" }))
}

test("sem sessão, qualquer página vai dar à entrada", async () => {
  history.replaceState(null, "", "/app/contactos")
  render(<App />)
  await screen.findByRole("heading", { name: "Entrar" })
  expect(location.pathname).toBe("/app/entrar")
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
  expect(localStorage.length).toBe(1)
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
  expect(localStorage.length).toBe(0)
  await userEvent.click(screen.getByRole("tab", { name: /Emergências/ }))
  expect(
    await screen.findByText("112", { selector: '[data-slot="card-title"]' })
  ).toBeTruthy()
  expect(screen.queryByRole("button", { name: "Editar" })).toBeNull()
  expect(screen.queryByRole("link", { name: "Acessos" })).toBeNull()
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

test("o administrador vê os acessos", async () => {
  role = "admin"
  await signInByEmail()
  await userEvent.click(await screen.findByRole("link", { name: "Acessos" }))
  await screen.findByText("PIN definido")
  await userEvent.click(screen.getByRole("button", { name: "Novo PIN" }))
  await userEvent.type(
    await screen.findByLabelText("PIN (6 números)"),
    "123456"
  )
  await userEvent.type(screen.getByLabelText("Repete o PIN"), "123456")
  await userEvent.click(screen.getByRole("button", { name: "Guardar" }))
  await screen.findByText(/não pode ser 000000/)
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
