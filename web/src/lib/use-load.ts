import { useCallback, useEffect, useState } from "react"

/** Loads data once and again on reload(). Keeps the old data while reloading. */
export function useLoad<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T>()
  const [failed, setFailed] = useState(false)
  const [turn, setTurn] = useState(0)
  useEffect(() => {
    let alive = true
    load().then(
      (d) => alive && (setData(d), setFailed(false)),
      (e) => alive && (console.error(e), setFailed(true))
    )
    return () => {
      alive = false
    }
  }, [load, turn])
  return { data, failed, reload: useCallback(() => setTurn((n) => n + 1), []) }
}
