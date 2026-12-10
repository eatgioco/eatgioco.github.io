// Business rules carried over from the old contacts page.

/** Lower case, without accents: how names are compared in searches. */
export function normalize(s: unknown) {
  return String(s ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
}

export function matches(term: string, fields: unknown[]) {
  const wanted = normalize(term.trim())
  return !wanted || fields.some((f) => normalize(f).includes(wanted))
}

export const telHref = (phone: string) => "tel:" + phone.replace(/[^\d+]/g, "")

/**
 * wa.me takes digits with the country code: a 9 digit number is Portuguese (351).
 * Some suppliers have the LINK of a group instead of a number: used as it is.
 */
export function whatsappHref(value: string): string | undefined {
  const v = value.trim()
  if (/^https:\/\//i.test(v)) return v
  let digits = v.replace(/\D/g, "").replace(/^00/, "")
  if (digits.length === 9) digits = "351" + digits
  return digits.length >= 10 ? "https://wa.me/" + digits : undefined
}
