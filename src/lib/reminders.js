import { DAY_MS, plural } from './utils'

const REMINDER_WINDOW_DAYS = 7
const RECENT_READY_DAYS = 3
const NOTIFIED_KEY = 'domowybarek.notified'

/**
 * Terminy nastawu. Używamy tych samych zasad co przy przepisach:
 * maceracja w dniach, dojrzewanie w miesiącach (1 miesiąc = 30 dni).
 */
export function batchTimeline(batch) {
  const started = new Date(batch.startedAt || Date.now()).getTime()
  const startedAt = Number.isFinite(started) ? started : Date.now()
  const now = Date.now()
  const macerationMs = Math.max(0, Number(batch.macerationDays) || 0) * DAY_MS
  const agingMs = Math.max(0, Number(batch.agingMonths) || 0) * 30 * DAY_MS
  const totalMs = macerationMs + agingMs
  const macerationEndsAt = startedAt + macerationMs
  const readyAt = startedAt + totalMs
  const elapsed = Math.max(0, now - startedAt)

  let phase = 'gotowe'
  if (totalMs > 0 && now < readyAt) {
    phase = now < macerationEndsAt ? 'maceracja' : 'dojrzewanie'
  }

  const progress = totalMs > 0 ? Math.min(100, (elapsed / totalMs) * 100) : 100

  return {
    phase,
    progress,
    startedAt,
    macerationEndsAt,
    readyAt,
    daysLeft: Math.max(0, Math.ceil((readyAt - now) / DAY_MS)),
    macerationDaysLeft: Math.max(0, Math.ceil((macerationEndsAt - now) / DAY_MS)),
    daysSinceReady: Math.max(0, Math.floor((now - readyAt) / DAY_MS)),
    done: phase === 'gotowe',
  }
}

function macerationText(days) {
  if (days <= 0) return 'Maceracja właśnie się zakończyła — czas oddzielić owoce i przelać nalewkę.'
  return `Za ${days} ${plural(days, 'dzień', 'dni', 'dni')} kończy się maceracja.`
}

function readyText(days) {
  if (days <= 0) return 'Nalewka jest już gotowa do degustacji.'
  return `Za ${days} ${plural(days, 'dzień', 'dni', 'dni')} nalewka będzie gotowa do degustacji.`
}

/** Zwraca najważniejsze przypomnienie dla jednego nastawu albo null. */
export function batchReminder(batch) {
  const time = batchTimeline(batch)

  if (time.phase === 'maceracja' && time.macerationDaysLeft <= REMINDER_WINDOW_DAYS) {
    return {
      batch,
      kind: 'maceracja',
      days: time.macerationDaysLeft,
      urgent: time.macerationDaysLeft <= 2,
      tone: 'soon',
      text: macerationText(time.macerationDaysLeft),
    }
  }

  if (time.phase === 'dojrzewanie' && time.daysLeft <= REMINDER_WINDOW_DAYS) {
    return {
      batch,
      kind: 'gotowe',
      days: time.daysLeft,
      urgent: time.daysLeft <= 2,
      tone: 'ready',
      text: readyText(time.daysLeft),
    }
  }

  if (time.done && time.daysSinceReady <= RECENT_READY_DAYS) {
    return {
      batch,
      kind: 'degustacja',
      days: time.daysSinceReady,
      urgent: false,
      tone: 'ready',
      text:
        time.daysSinceReady > 0
          ? `Gotowa do degustacji od ${time.daysSinceReady} ${plural(time.daysSinceReady, 'dnia', 'dni', 'dni')}.`
          : 'Gotowa do degustacji. Czas na pierwszy kieliszek!',
    }
  }

  return null
}

export function collectReminders(batches = []) {
  return batches
    .map((batch) => batchReminder(batch))
    .filter(Boolean)
    .sort((a, b) => {
      if (a.urgent !== b.urgent) return a.urgent ? -1 : 1
      return a.days - b.days
    })
}

export function notificationsSupported() {
  return typeof window !== 'undefined' && 'Notification' in window
}

export function notificationPermission() {
  if (!notificationsSupported()) return 'unsupported'
  return Notification.permission
}

export async function requestNotificationPermission() {
  if (!notificationsSupported()) return 'unsupported'
  try {
    return await Notification.requestPermission()
  } catch {
    return Notification.permission
  }
}

function readNotified() {
  try {
    const raw = localStorage.getItem(NOTIFIED_KEY)
    const parsed = raw ? JSON.parse(raw) : {}
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
  } catch {
    return {}
  }
}

function writeNotified(value) {
  try {
    localStorage.setItem(NOTIFIED_KEY, JSON.stringify(value))
  } catch {
    // bez localStorage powiadomienia mogą się powtórzyć
  }
}

/**
 * Pokazuje systemowe powiadomienia tylko raz dziennie dla danego nastawu.
 * Wymaga wcześniejszego pozwolenia użytkownika.
 */
export async function showReminderNotifications(reminders = []) {
  if (!reminders.length || !notificationsSupported()) return 0
  if (Notification.permission !== 'granted') return 0

  const today = new Date().toISOString().slice(0, 10)
  const notified = readNotified()
  const sent = []

  for (const reminder of reminders.slice(0, 3)) {
    const key = `${reminder.batch.id}:${reminder.kind}:${today}`
    if (notified[key]) continue

    const title = `Domowy Barek — ${reminder.batch.name}`
    const options = {
      body: reminder.text,
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      tag: `domowybarek-${reminder.batch.id}-${reminder.kind}`,
    }

    try {
      if ('serviceWorker' in navigator) {
        const registration = await navigator.serviceWorker.getRegistration()
        if (registration?.showNotification) {
          await registration.showNotification(title, options)
        } else {
          new Notification(title, options)
        }
      } else {
        new Notification(title, options)
      }
      notified[key] = Date.now()
      sent.push(key)
    } catch {
      // np. iOS nie pozwala na powiadomienia poza zainstalowaną PWA
    }
  }

  if (sent.length) {
    const cutoff = Date.now() - 60 * DAY_MS
    const pruned = Object.fromEntries(
      Object.entries(notified).filter(([, value]) => Number(value) >= cutoff),
    )
    writeNotified(pruned)
  }

  return sent.length
}
