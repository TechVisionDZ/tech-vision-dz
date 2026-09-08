import { useEffect, useState } from 'react'
import {
  fetchPrayerTimes,
  readCachedPrayerTimes,
  todayKey,
  writeCachedPrayerTimes,
  type PrayerTimesData,
} from '../lib/prayer-times'

export interface UsePrayerTimesResult {
  prayers: PrayerTimesData | null
  error: string | null
}

export function usePrayerTimes(now: Date): UsePrayerTimesResult {
  const dayKey = todayKey(now)
  const [prayers, setPrayers] = useState<PrayerTimesData | null>(readCachedPrayerTimes)
  const [error, setError] = useState<string | null>(null)

  const hasToday = prayers !== null && prayers.dateKey === dayKey

  useEffect(() => {
    if (hasToday) return
    let active = true
    fetchPrayerTimes(dayKey)
      .then((data) => {
        if (!active) return
        writeCachedPrayerTimes(data)
        setPrayers(data)
        setError(null)
      })
      .catch(() => {
        if (!active) return
        setError('تعذر تحميل مواقيت الصلاة')
      })
    return () => {
      active = false
    }
  }, [dayKey, hasToday])

  return { prayers, error }
}