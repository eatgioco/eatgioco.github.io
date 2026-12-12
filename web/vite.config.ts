import { existsSync, readFileSync } from "node:fs"
import { resolve } from "node:path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig, type Plugin } from "vitest/config"

import { buildMap } from "./src/lib/inventory.ts"

// The owner's map (/app/map) is made from docs/inventory.md and the auditor's open
// corrections (docs/audits/open.md) at every build, never by hand.
const siteMap: Plugin = {
  name: "site-map",
  generateBundle() {
    const md = readFileSync(
      resolve(import.meta.dirname, "../docs/inventory.md"),
      "utf8"
    )
    const open = resolve(import.meta.dirname, "../docs/audits/open.md")
    const audits = existsSync(open) ? readFileSync(open, "utf8") : ""
    const map = buildMap(md, new Date().toISOString(), "Backhouse OS", audits)
    this.emitFile({
      type: "asset",
      fileName: "map.json",
      source: JSON.stringify(map),
    })
  },
}

export default defineConfig({
  base: "/app/",
  plugins: [react(), tailwindcss(), siteMap],
  resolve: {
    alias: {
      "@": resolve(import.meta.dirname, "./src"),
    },
  },
  // the tests read docs/inventory.md, one folder up
  server: { fs: { allow: [".."] } },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["src/app/test-setup.ts"],
  },
})
