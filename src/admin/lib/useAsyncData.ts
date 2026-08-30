import { useCallback, useEffect, useState } from 'react'

interface AsyncState<T> {
  data: T | null
  loading: boolean
  error: boolean
}

export function useAsyncData<T>(loader: () => Promise<T>): AsyncState<T> & {
  reload: () => void
} {
  const [state, setState] = useState<AsyncState<T>>({
    data: null,
    loading: true,
    error: false,
  })
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let active = true
    loader()
      .then((data) => {
        if (active) setState({ data, loading: false, error: false })
      })
      .catch(() => {
        if (active) setState({ data: null, loading: false, error: true })
      })
    return () => {
      active = false
    }
  }, [loader, tick])

  const reload = useCallback(() => {
    setState({ data: null, loading: true, error: false })
    setTick((t) => t + 1)
  }, [])

  return { ...state, reload }
}
