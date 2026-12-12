// Area «contacts».
import { screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, test } from "vitest"

import { calls, setMock, signInByEmail } from "@/app/test-kit"
import { whatsappHref } from "@/lib/contacts"
import { normalize } from "@/lib/text"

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
  await userEvent.type(dialog.getByLabelText("Nome *"), "Eletricista")
  await userEvent.click(dialog.getByRole("button", { name: "Guardar" }))
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
  const post = calls.find(
    (c) => c.method === "POST" && c.url.includes("/rest/v1/contacts")
  )!
  expect(JSON.parse(post.body)).toMatchObject({
    name: "Eletricista",
    group_name: "servicos",
    company_id: "c1",
  })
})

test("regras dos contactos", () => {
  expect(normalize("Ágüa Ç")).toBe("agua c")
  expect(whatsappHref("https://chat.whatsapp.com/x")).toBe(
    "https://chat.whatsapp.com/x"
  )
  expect(whatsappHref("123")).toBeUndefined()
  expect(whatsappHref("javascript:alert(1)")).toBeUndefined()
})

const services = async () => {
  await signInByEmail()
  await userEvent.click(await screen.findByRole("tab", { name: /Serviços/ }))
}

test("privados só para quem edita; arquivados no sistema antigo nunca", async () => {
  await services()
  await screen.findByText("Canalizador")
  screen.getByText("Privado")
  expect(screen.queryByText("Antigo")).toBeNull()
})

test("sem permissão: sem privados, sem criar e sem ⋯", async () => {
  setMock({ role: "staff" })
  await services()
  await screen.findByText("Sem contactos para mostrar.")
  expect(screen.queryByText("Canalizador")).toBeNull()
  expect(screen.queryByRole("button", { name: "Novo serviço" })).toBeNull()
  expect(screen.queryByRole("button", { name: /^Ações/ })).toBeNull()
})

test("arquivar pelo ⋯, com confirmação", async () => {
  await services()
  await userEvent.click(
    await screen.findByRole("button", { name: "Ações: Canalizador" })
  )
  await userEvent.click(screen.getByRole("menuitem", { name: "Arquivar" }))
  const dialog = within(await screen.findByRole("dialog"))
  await userEvent.click(dialog.getByRole("button", { name: "Arquivar" }))
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
  const patch = calls.find(
    (c) => c.method === "PATCH" && c.url.includes("/rest/v1/contacts")
  )!
  expect(patch.url).toContain("id=eq.k3")
  expect(JSON.parse(patch.body).voided_at).toBeTruthy()
})

test("sem permissão na base de dados: o erro aparece e nada fecha", async () => {
  setMock({ contactsRefuse: true })
  await services()
  await userEvent.click(
    await screen.findByRole("button", { name: "Ações: Canalizador" })
  )
  await userEvent.click(screen.getByRole("menuitem", { name: "Arquivar" }))
  const dialog = within(await screen.findByRole("dialog"))
  await userEvent.click(dialog.getByRole("button", { name: "Arquivar" }))
  await dialog.findByText("Não tens permissão para fazer isto.")
})
