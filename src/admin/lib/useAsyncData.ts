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

  useEffect(() => {
    loadingRef.current = true
    const id = ++requestId.current
    let active = true

    loader()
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
  }, [loader, tick])

  const reload = useCallback(() => {
    if (loadingRef.current) return
    setState((prev) => ({ data: prev.data, loading: true, error: false }))
    setTick((t) => t + 1)
  }, [])

  return { ...state, reload }
}
