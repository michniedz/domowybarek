export const DAY_MS = 86_400_000

let counter = 0

/** Krótkie, unikalne id odporne na brak crypto.randomUUID. */
export function uid(prefix = 'id') {
  counter += 1
  const random =
    globalThis.crypto?.randomUUID?.() ??
    `${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`
  return `${prefix}_${random.replace(/-/g, '').slice(0, 12)}${counter.toString(36)}`
}

/** Zamienia wartość z formularza (także "1,5") na liczbę. */
export function toNum(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0
  if (typeof value !== 'string') return 0
  const parsed = Number(value.replace(',', '.').trim())
  return Number.isFinite(parsed) ? parsed : 0
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

export function formatMl(value) {
  const ml = Math.round(toNum(value))
  if (ml >= 1000) {
    return `${(ml / 1000).toLocaleString('pl-PL', { maximumFractionDigits: 2 })} l`
  }
  return `${ml.toLocaleString('pl-PL')} ml`
}

export function formatPercent(value) {
  const rounded = Math.round(toNum(value) * 10) / 10
  return `${rounded.toLocaleString('pl-PL', { maximumFractionDigits: 1 })}%`
}

export function formatAmount(amount, unit = 'ml') {
  const value = toNum(amount)
  if (unit === 'ml') return formatMl(value)
  if (unit === 'g') return `${Math.round(value).toLocaleString('pl-PL')} g`
  const rounded = Math.round(value * 10) / 10
  return `${rounded.toLocaleString('pl-PL', { maximumFractionDigits: 1 })} ${unit}`
}

export function formatDate(value) {
  const date = value ? new Date(value) : null
  if (!date || Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('pl-PL', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

/** Odmiana rzeczowników: plural(3, 'przepis', 'przepisy', 'przepisów'). */
export function plural(count, one, few, many) {
  const abs = Math.abs(Math.round(count))
  if (abs === 1) return one
  const mod10 = abs % 10
  const mod100 = abs % 100
  if (mod10 >= 2 && mod10 <= 4 && !(mod100 >= 12 && mod100 <= 14)) return few
  return many
}

export function upsert(list, item) {
  const index = list.findIndex((entry) => entry.id === item.id)
  if (index === -1) return [item, ...list]
  const next = [...list]
  next[index] = item
  return next
}

export function mergeById(current, incoming) {
  const map = new Map(current.map((item) => [item.id, item]))
  incoming.forEach((item) => map.set(item.id, item))
  return [...map.values()]
}
