import { useCallback, useEffect, useRef, useState } from 'react'

interface AsyncState<T> {
  data: T | null
  loading: boolean
  error: boolean
}

// Loads async data with failure isolation and guards against race conditions:
//   * an `active` flag per effect prevents setting state after unmount,
//   * a monotonically increasing request id ensures an out-of-order (stale)
//     response can never overwrite a newer one,
//   * reload keeps the previous data until the fresh result arrives instead of
//     flashing to null, and
//   * reload is ignored while a load is already in flight.
export function useAsyncData<T>(loader: () => Promise<T>): AsyncState<T> & {
  reload: () => void
} {
  const [state, setState] = useState<AsyncState<T>>({
    data: null,
    loading: true,
    error: false,
  })
  const [tick, setTick] = useState(0)
  const requestId = useRef(0)
  const loadingRef = useRef(true)

  // The latest loader is read through a ref so the load effect can depend on
  // `tick` alone. A loader passed inline (a new function identity on every
  // render) must not retrigger the load effect; that caused an infinite
  // re-fetch / re-render loop on pages that pass closures with per-render
  // state. The ref is refreshed after every commit (this effect runs before
  // the load effect below), so the load effect always sees the latest loader.
  const loaderRef = useRef(loader)
  useEffect(() => {
    loaderRef.current = loader
  })

  useEffect(() => {
    loadingRef.current = true
    const id = ++requestId.current
    let active = true

    loaderRef.current()
      .then((data) => {
        if (!active || id !== requestId.current) return
        setState({ data, loading: false, error: false })
      })
      .catch(() => {
        if (!active || id !== requestId.current) return
        setState((prev) => ({ data: prev.data, loading: false, error: true }))
      })
      .finally(() => {
        loadingRef.current = false
      })

    return () => {
      active = false
    }
  }, [tick])

  const reload = useCallback(() => {
    if (loadingRef.current) return
    setState((prev) => ({ data: prev.data, loading: true, error: false }))
    setTick((t) => t + 1)
  }, [])

  return { ...state, reload }
}
