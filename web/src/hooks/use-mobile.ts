import { useSyncExternalStore } from "react"

const query = () => window.matchMedia("(max-width: 767px)")

export function useIsMobile() {
  return useSyncExternalStore(
    (changed) => {
      const m = query()
      m.addEventListener("change", changed)
      return () => m.removeEventListener("change", changed)
    },
    () => query().matches
  )
}
