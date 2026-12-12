// Area «organization»: people, person, roles, history and custom fields.
import { App } from "@/app/app"
import {
  screen,
  waitFor,
  within,
  cleanup,
  render,
} from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, test } from "vitest"

import {
  calls,
  choose,
  menu,
  names,
  openPage,
  openPerson,
  overview,
  pick,
  save,
  sent,
  setMock,
  signInByEmail,
  tabs,
} from "@/app/test-kit"

test("pessoas: colunas, pesquisa, filtros e menu de cada linha", async () => {
  await openPage()
  await screen.findByText("Bishnu")
  expect(screen.getAllByRole("columnheader").map((e) => e.textContent)).toEqual(
    ["", "Pessoa", "Função", "Lojas", "Entrada", "Estado do acesso", ""]
  )
  expect(names()).toEqual(["Ana", "Bishnu", "Rui"])
  screen.getByText(/^Enviado .* · Expira/)
  screen.getByText(/^há \d+ anos$/)
  await userEvent.click(screen.getByRole("button", { name: "Pesquisar" }))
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
  // resending and exceptions live only on the person's page
  expect(await menu("Ações: Rui")).toEqual(["Mudar a função"])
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
  const radio = (name: string) =>
    d.getByRole<HTMLButtonElement>("radio", { name })
  expect(
    within(d.getByRole("navigation"))
      .getAllByRole("button")
      .map((e) => e.textContent)
  ).toEqual([
    "1Informação geral",
    "2Ficha de RH",
    "3Contrato",
    "4O que se entrega",
    "5Campos personalizados",
    "6Acesso",
  ])
  expect(at("Anterior").disabled).toBe(true)
  await userEvent.click(at("Acesso"))
  expect(at("Seguinte").disabled).toBe(true)
  await userEvent.click(radio("Não convidar ainda"))
  expect(radio("Link de convite").disabled).toBe(true)
  expect(radio("Convite por email").disabled).toBe(true)
  await userEvent.click(at("Adicionar pessoa"))
  d.getByText("Escreve o nome e o apelido.")
  await userEvent.type(d.getByLabelText("Nome *"), "Nova")
  await userEvent.type(d.getByLabelText("Apelido *"), "Pessoa")
  await userEvent.type(
    d.getByLabelText("Telefone (se não tiver email)"),
    "912345678"
  )
  await pick("Copiar de outra pessoa", "Rui")
  expect(d.getByLabelText("Função *").textContent).toBe("Sala")
  d.getByRole("button", { name: "Lojas: Todas as lojas" })
  await userEvent.click(at("Adicionar e criar link"))
  d.getByText("Preenche os campos obrigatórios.")
  await pick("Farda *", "M")
  await userEvent.click(at("Ficha de RH"))
  expect(d.queryByLabelText("NIF")).toBeNull()
  await userEvent.click(radio("Eu, agora"))
  await userEvent.type(d.getByLabelText("NIF"), "245678901")
  await userEvent.click(at("Contrato"))
  await userEvent.type(d.getByLabelText("Salário bruto"), "1.200,50")
  await userEvent.tab()
  await userEvent.click(at("O que se entrega"))
  await userEvent.click(at("Adicionar item"))
  await userEvent.type(d.getByLabelText("Item 1"), "Chave")
  await userEvent.click(at("Acesso"))
  await userEvent.click(radio("Link de convite"))
  await userEvent.click(at("Adicionar e criar link"))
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
        hr_by: "me",
        details: { nif: "245678901", gross_pay: "1200.50" },
        items: ["Chave"],
        custom: { f1: "M" },
        invite: true,
      },
    },
  ])
})

test("adicionar pessoa: o acesso segue o contacto, e muda-se à mão", async () => {
  await openPage()
  await userEvent.click(
    await screen.findByRole("button", { name: "Adicionar pessoa" })
  )
  const d = within(await screen.findByRole("dialog"))
  const at = (name: string) =>
    d.getByRole<HTMLButtonElement>("button", { name })
  const radio = (name: string) =>
    d.getByRole<HTMLButtonElement>("radio", { name })
  const on = (name: string) => radio(name).getAttribute("aria-checked")
  d.getByRole("button", { name: "Adicionar pessoa" })
  await userEvent.type(d.getByLabelText("Email"), "a@b.pt")
  d.getByRole("button", { name: "Adicionar e criar link" })
  await userEvent.click(at("Acesso"))
  // No email is sent yet: the email invitation stays inactive.
  expect(radio("Convite por email").disabled).toBe(true)
  expect(on("Link de convite")).toBe("true")
  await userEvent.click(at("Informação geral"))
  await userEvent.clear(d.getByLabelText("Email"))
  await userEvent.type(
    d.getByLabelText("Telefone (se não tiver email)"),
    "912345678"
  )
  await userEvent.click(at("Acesso"))
  expect(on("Link de convite")).toBe("true")
  await userEvent.click(radio("Não convidar ainda"))
  d.getByRole("button", { name: "Adicionar pessoa" })
})

test("campos personalizados: criar e editar", async () => {
  setMock({ role: "admin" })
  await signInByEmail()
  await userEvent.click(
    await screen.findByRole("link", { name: "Campos personalizados" })
  )
  await userEvent.click(
    await screen.findByRole("button", { name: "Adicionar campo" })
  )
  await userEvent.type(await screen.findByLabelText("Título"), "Calçado")
  expect(screen.queryByLabelText("Opções")).toBeNull()
  await pick("Tipo de campo", "Escolha única")
  await userEvent.type(screen.getByLabelText("Opções"), "40")
  await userEvent.click(screen.getByRole("button", { name: "Guardar" }))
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
  await screen.findByRole("button", { name: "Tirar opção: M" })
})

test("pessoa: cabeçalho, separadores e lápis", async () => {
  setMock({ askFirst: true })
  await openPerson("Rui")
  screen.getByText("Sala · Todas as lojas")
  expect(screen.queryByText(/não aceitou/)).toBeNull() // only in Login and security
  within(screen.getByRole("navigation", { name: "Onde estás" })).getByRole(
    "link",
    { name: "Organização" }
  )
  expect(
    screen.getByRole<HTMLButtonElement>("button", {
      name: "Entrar como esta pessoa",
    }).disabled
  ).toBe(true)
  expect(tabs()).toEqual([
    "Resumo",
    "Ficha de RH",
    "Contrato",
    "Campos personalizados",
    "Documentos",
    "O que se entrega",
    "Entrada e segurança",
    "Notas",
    "Permissões",
  ])
  // a pencil: editable, with Cancel and Save
  await userEvent.click(
    screen.getByRole("button", { name: "Editar: Telefone" })
  )
  const phone = screen.getByLabelText<HTMLInputElement>("Telefone")
  await userEvent.clear(phone)
  await userEvent.type(phone, "913000000")
  await userEvent.click(screen.getByRole("button", { name: "Guardar" }))
  await userEvent.click(
    await screen.findByRole("button", { name: "Confirmar" })
  )
  await screen.findByLabelText("Guardado")
  expect(sent("save_people")).toEqual([
    {
      p_company: "c1",
      p_change: { changes: [{ member: "m2", fields: { phone: "913000000" } }] },
      p_confirm: null,
    },
    expect.objectContaining({ p_confirm: "abc" }),
  ])
  await userEvent.click(screen.getByRole("tab", { name: "O que se entrega" }))
  screen.getByText("Entregue 01/12/2026 · devolvido 10/12/2026")
  await userEvent.click(
    screen.getByRole("button", { name: "Marcar como devolvido" })
  )
  await waitFor(() => expect(sent("return_item")).toEqual([{ p_item: "i1" }]))
  await userEvent.click(
    screen.getByRole("tab", { name: "Entrada e segurança" })
  )
  expect(
    within(screen.getByRole("tabpanel"))
      .getAllByRole("listitem")
      .map((e) => e.firstChild!.textContent)
  ).toEqual(["Email", "Convite", "Palavra-passe", "PIN", "Todos os aparelhos"])
  expect(
    screen.getByRole<HTMLButtonElement>("button", { name: "Gerar novo PIN" })
      .disabled
  ).toBe(true) // not accepted yet
  await userEvent.click(screen.getByRole("tab", { name: "Notas" }))
  screen.getByText("Ana · 15/12")
})

test("pessoa: permissões como as da função; o que difere fica assinalado", async () => {
  await openPerson("Rui")
  // the person page has no ⋯: what it had is already on the page
  expect(screen.queryByRole("button", { name: "Ações: Rui" })).toBeNull()
  await userEvent.keyboard("{Escape}")
  await userEvent.click(screen.getByRole("tab", { name: "Permissões" }))
  const panel = within(screen.getByRole("tabpanel"))
  const differs = () =>
    panel
      .getAllByText("Diferente da função")
      .map((e) => e.closest("li")!.querySelector("label")!.textContent)
  expect(differs()).toEqual([expect.stringMatching(/^Dar saída a pessoas/)]) // the exception he already has
  expect(
    panel.getByRole<HTMLButtonElement>("button", { name: "Guardar" }).disabled
  ).toBe(true)
  // switching off what depends on it goes too
  await userEvent.click(
    panel.getByRole("switch", { name: /^Ver dados pessoais/ })
  )
  expect(
    panel
      .getByRole("switch", { name: /^Editar dados pessoais/ })
      .getAttribute("aria-checked")
  ).toBe("false")
  await userEvent.click(
    panel.getByRole("switch", { name: /^Dar saída a pessoas/ })
  )
  expect(differs()).toEqual([
    expect.stringMatching(/^Ver dados pessoais/),
    expect.stringMatching(/^Editar dados pessoais/),
  ])
  await userEvent.click(panel.getByRole("button", { name: "Guardar" }))
  await waitFor(() =>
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
  )
})

test("pessoa: quem só tem PIN não recebe o que um PIN não abre; o Administrator dá-se na página", async () => {
  await openPerson("Bishnu")
  await userEvent.click(screen.getByRole("tab", { name: "Permissões" }))
  expect(
    within(screen.getByRole("tabpanel"))
      .getAllByRole("switch")
      .map((e) => e.id)
  ).toEqual(["see_personal_info"])
  // Role with the pencil: the administrator is here, not in Add person
  await userEvent.click(screen.getByRole("button", { name: "Editar: Função" }))
  await userEvent.click(screen.getByRole("combobox", { name: "Função" }))
  expect(
    (await screen.findAllByRole("option")).map((e) => e.textContent)
  ).toEqual(["Sala", "Livre", "Employee"]) // only a PIN: never administrator
  await userEvent.click(screen.getByRole("option", { name: "Livre" }))
  // the Permissions tab has its own Save, still disabled
  await userEvent.click(
    screen
      .getAllByRole<HTMLButtonElement>("button", { name: "Guardar" })
      .find((b) => !b.disabled)!
  )
  await waitFor(() =>
    expect(sent("save_people")[0]).toMatchObject({
      p_change: { changes: [{ member: "m1", fields: { role: "r2" } }] },
    })
  )
  await userEvent.click(
    within(screen.getByRole("navigation", { name: "Onde estás" })).getByRole(
      "link",
      { name: "Organização" }
    )
  )
  await userEvent.click(await screen.findByRole("link", { name: "Rui" }))
  await screen.findByRole("heading", { name: "Rui" })
  await userEvent.click(screen.getByRole("button", { name: "Editar: Lojas" }))
  await userEvent.click(screen.getByRole("button", { name: /^Lojas:/ }))
  await userEvent.click(
    await screen.findByRole("checkbox", { name: "Todas as lojas" })
  )
  await userEvent.click(screen.getByRole("checkbox", { name: "Loja Um" }))
  await userEvent.keyboard("{Escape}")
  await userEvent.click(screen.getByRole("button", { name: "Guardar" }))
  await waitFor(() =>
    expect(sent("save_people")[1]).toMatchObject({
      p_change: {
        changes: [
          { member: "m2", fields: { all_stores: false, stores: ["s1"] } },
        ],
      },
    })
  )
})

test("a minha página: sem notas e só a palavra-passe e o PIN", async () => {
  setMock({ role: "admin" })
  await signInByEmail()
  await screen.findByRole("heading", { name: "Contactos" })
  await userEvent.click(screen.getByRole("button", { name: /Ana/ }))
  await userEvent.click(
    await screen.findByRole("menuitem", { name: "A minha página" })
  )
  await screen.findByRole("heading", { name: "Ana" })
  expect(tabs()).not.toContain("Notas")
  expect(tabs()).toContain("Palavra-passe e PIN")
  expect(screen.queryByRole("button", { name: "Editar: Telefone" })).toBeNull()
  await userEvent.click(screen.getByRole("tab", { name: "Ficha de RH" }))
  await userEvent.click(screen.getByRole("button", { name: "Editar: NIF" }))
  await userEvent.click(screen.getByRole("tab", { name: "O que se entrega" }))
  expect(
    screen.queryByRole("button", { name: "Marcar como devolvido" })
  ).toBeNull()
  await userEvent.click(
    screen.getByRole("tab", { name: "Palavra-passe e PIN" })
  )
  await userEvent.click(screen.getByRole("button", { name: "Mudar o PIN" }))
  await userEvent.type(screen.getByLabelText("Novo PIN"), "482913")
  await userEvent.type(screen.getByLabelText("Repete o PIN"), "482913")
  await userEvent.click(screen.getByRole("button", { name: "Guardar" }))
  await waitFor(() =>
    expect(sent("set_my_pin")).toEqual([{ p_company: "c1", p_pin: "482913" }])
  )
})

test("lista: barra das escolhidas, ações e editar em tabela", async () => {
  await openPage()
  await userEvent.click(
    await screen.findByRole("checkbox", { name: "Escolher Bishnu" })
  )
  await userEvent.click(screen.getByRole("checkbox", { name: "Escolher Rui" }))
  screen.getByText("2 escolhidas")
  await userEvent.click(screen.getByRole("button", { name: "Ações" }))
  const items = await screen.findAllByRole("menuitem")
  expect(items.map((e) => e.textContent)).toEqual([
    "Enviar convite",
    "Mudar a função",
    "Juntar a uma loja",
    "Exportar as escolhidas",
  ])
  expect(items[0].getAttribute("aria-disabled")).toBe("true") // nobody to invite yet
  await userEvent.click(
    screen.getByRole("menuitem", { name: "Juntar a uma loja" })
  )
  await pick("Lojas", "Loja Dois")
  await userEvent.click(screen.getByRole("button", { name: "Guardar" }))
  await waitFor(() =>
    expect(sent("change_access")[0]).toEqual({
      p_company: "c1",
      p_change: { type: "add_store", store: "s2", members: ["m1", "m2"] },
      p_confirm: null,
    })
  )
  await userEvent.click(
    await screen.findByRole("button", { name: "Editar em tabela" })
  )
  await screen.findByRole("heading", { name: "Editar em tabela" })
  screen.getByText("2 pessoas · 0 alterações")
  expect(screen.getAllByRole("columnheader").map((e) => e.textContent)).toEqual(
    ["Pessoa", "Email", "Telefone", "Função", "Lojas", "Data de entrada"]
  )
  const cell = screen.getByLabelText<HTMLInputElement>("Telefone: Bishnu")
  await userEvent.clear(cell)
  await userEvent.type(cell, "910000000")
  // two rows from another spreadsheet
  await userEvent.click(screen.getByLabelText("Email: Bishnu"))
  await userEvent.paste("b@x.pt\nr@x.pt\t930000000")
  screen.getByText("2 pessoas · 4 alterações")
  await userEvent.click(screen.getByRole("button", { name: "Colunas" }))
  await userEvent.click(
    await screen.findByRole("menuitemcheckbox", { name: "NIF" })
  )
  await userEvent.keyboard("{Escape}")
  screen.getByRole("columnheader", { name: "NIF" })
  await userEvent.click(screen.getByRole("button", { name: "Guardar" }))
  await waitFor(() => expect(sent("save_people")).toHaveLength(1))
  expect(sent("save_people")[0]).toEqual({
    p_company: "c1",
    p_change: {
      bulk: true,
      changes: [
        { member: "m1", fields: { email: "b@x.pt", phone: "910000000" } },
        { member: "m2", fields: { email: "r@x.pt", phone: "930000000" } },
      ],
    },
    p_confirm: null,
  })
  // "Organização" in the header goes back to the list
  await userEvent.click(
    await screen.findByRole("checkbox", { name: "Escolher Rui" })
  )
  await userEvent.click(
    await screen.findByRole("button", { name: "Editar em tabela" })
  )
  await userEvent.click(
    within(screen.getByRole("navigation", { name: "Onde estás" })).getByRole(
      "link",
      { name: "Organização" }
    )
  )
  await screen.findByRole("button", { name: "Adicionar pessoa" })
  expect(screen.queryByRole("heading", { name: "Editar em tabela" })).toBeNull()
})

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
  expect(await menu("Ações: Administrator")).toEqual(["Duplicar"])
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
  setMock({ askFirst: true })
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
  await userEvent.click(screen.getByRole("button", { name: "Guardar" }))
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
  expect(screen.queryByRole("button", { name: "Guardar" })).toBeNull()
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
  await choose("Mudar a função")
  // Rui is not active yet: never Administrator
  await pick("Função", "Livre")
  await save()
  await waitFor(() => expect(sent("change_access")).toHaveLength(2))
  await userEvent.click(screen.getByRole("tab", { name: "Visibilidade" }))
  await userEvent.click(screen.getByRole("radio", { name: "Grupo dinâmico" }))
  const saveAll = () =>
    userEvent.click(screen.getByRole("button", { name: "Guardar" }))
  await saveAll()
  await screen.findByText("Escolhe pelo menos um.")
  await userEvent.click(screen.getByRole("checkbox", { name: "Employee" }))
  await saveAll()
  await waitFor(() => expect(sent("change_access")).toHaveLength(3))
  expect(sent("change_access").map((c) => c.p_change)).toEqual([
    { type: "move", role: "r1", members: ["m1"] },
    { type: "move", role: "r2", members: ["m2"] },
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
  await userEvent.click(dialog.getAllByRole("button", { name: "Fechar" })[0])
  await userEvent.click(screen.getByRole("button", { name: "Filtrar" }))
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
