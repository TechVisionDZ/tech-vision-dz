import { useEffect, useState } from 'react'
import {
  getNextPrayer,
  nowDateLabel,
  nowTimeLabel,
  todayKey,
  PRAYER_KEYS,
  PRAYER_LABELS,
} from '../lib/prayer-times'
import { usePrayerTimes } from '../hooks/usePrayerTimes'

export function PrayerTimesWidget() {
  const [now, setNow] = useState(() => new Date())
  const { prayers } = usePrayerTimes(now)

  // The widget only renders HH:MM and a day-level highlight, so a 1 Hz tick was
  // re-rendering the whole list 60 times a minute for nothing. Re-align to the
  // next wall-clock minute instead: the first update lands exactly on the
  // boundary (not up to a second late) and each later tick keeps that phase.
  useEffect(() => {
    let timer = 0
    const schedule = () => {
      const delay = 60_000 - (Date.now() % 60_000)
      timer = window.setTimeout(() => {
        setNow(new Date())
        schedule()
      }, delay + 50)
    }
    schedule()
    // Hidden tabs throttle timers; catch up as soon as the tab is visible again.
    const onVisibility = () => {
      if (!document.hidden) setNow(new Date())
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  if (!prayers || prayers.dateKey !== todayKey(now)) return null

  const nextPrayer = getNextPrayer(prayers.timings, now)

  return (
    <div className="prayer-times">
      <div className="container prayer-times__inner">
        <div className="prayer-times__primary">
          <span className="prayer-times__icon" aria-hidden="true">
            <CrescentIcon />
          </span>
          <div className="prayer-times__intro">
            <span className="prayer-times__title">مواقيت الصلاة</span>
            <time className="prayer-times__date" dateTime={todayKey(now)}>
              {nowDateLabel(now)}
            </time>
          </div>
        </div>

        <time className="prayer-times__clock" dateTime={nowTimeLabel(now)}>
          {nowTimeLabel(now)}
        </time>

        <ul className="prayer-times__list">
          {PRAYER_KEYS.map((key) => (
            <li
              key={key}
              className={`prayer-times__item${
                nextPrayer === key ? ' prayer-times__item--next' : ''
              }`}
            >
              <span className="prayer-times__label">{PRAYER_LABELS[key]}</span>
              <span className="prayer-times__value" dir="ltr">
                {prayers.timings[key]}
              </span>
              {nextPrayer === key && (
                <span className="prayer-times__badge">الصلاة القادمة</span>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

function CrescentIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  )
}