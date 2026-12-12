// Rules about text shared by the whole OS.

/** Lower case, without accents: how names are compared in searches. */
export function normalize(s: unknown) {
  return String(s ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
}
