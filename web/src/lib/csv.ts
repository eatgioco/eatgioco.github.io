/** Downloads rows as a spreadsheet. */
export function downloadCsv(name: string, rows: string[][]) {
  const cell = (v: string) =>
    // A value that looks like a formula is only text in the spreadsheet.
    `"${(/^[=+\-@\t\r]/.test(v) ? "'" + v : v).replace(/"/g, '""')}"`
  const text = rows.map((r) => r.map(cell).join(";")).join("\r\n")
  const a = document.createElement("a")
  a.href = URL.createObjectURL(
    new Blob(["﻿" + text], { type: "text/csv;charset=utf-8" })
  )
  a.download = name
  a.click()
  URL.revokeObjectURL(a.href)
}
