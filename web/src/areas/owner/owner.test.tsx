// Area «owner»: the map of the OS, only for the owner of the platform.
import { cleanup, render, screen } from "@testing-library/react"
import { expect, test, vi } from "vitest"

import { App } from "@/app/app"
import { calls, setMock, signInByEmail, siteMap } from "@/app/test-kit"

test("mapa: só o dono o vê; a cada minuto vai buscá-lo e muda sem recarregar", async () => {
  setMock({ role: "admin" })
  await signInByEmail()
  await screen.findByText("Makro")
  cleanup()
  vi.useFakeTimers({ shouldAdvanceTime: true })
  history.replaceState(null, "", "/app/map")
  render(<App />)
  await screen.findByText(
    "2 feitos · 1 à espera · 0 pontas soltas · 0 saem na troca"
  )
  expect(screen.getByText("Upload")).toBeTruthy()
  expect(screen.getByText("└─")).toBeTruthy()
  expect(screen.queryByRole("navigation")).toBeNull()
  siteMap.count.done = 3
  siteMap.tree.children.push({ name: "Map", state: "done", children: [] })
  await vi.advanceTimersByTimeAsync(60_000)
  await screen.findByText("Map")
  expect(screen.getByText(/^3 feitos/)).toBeTruthy()
  expect(calls.filter((c) => c.url.endsWith("/app/map.json")).length).toBe(2)
  vi.useRealTimers()
})

test("mapa: quem não é o dono vai para o início", async () => {
  await signInByEmail()
  await screen.findByText("Makro")
  cleanup()
  history.replaceState(null, "", "/app/map")
  render(<App />)
  await screen.findByText("Makro")
  expect(location.pathname).toBe("/app/contacts")
})
