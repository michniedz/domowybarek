import { DAY_MS, toNum } from './utils'

/**
 * Moc nalewki liczymy tylko ze składników podanych w mililitrach.
 * Składniki w gramach / sztukach nie wpływają na objętość (przybliżenie).
 */
export function recipeLiquid(ingredients = []) {
  let liquid = 0
  let alcohol = 0

  for (const item of ingredients) {
    if (item.unit && item.unit !== 'ml') continue
    const amount = toNum(item.amount)
    liquid += amount
    alcohol += (amount * toNum(item.abv)) / 100
  }

  return {
    liquid,
    alcohol,
    abv: liquid > 0 ? (alcohol / liquid) * 100 : 0,
    standardDrinks: (alcohol * 0.789) / 10,
  }
}

/** Mieszanka / drink: każdy składnik ma objętość w ml i moc w %. */
export function mixStats(components = []) {
  let volume = 0
  let alcohol = 0

  for (const item of components) {
    const ml = toNum(item.ml ?? item.amount)
    volume += ml
    alcohol += (ml * toNum(item.abv)) / 100
  }

  return {
    volume,
    alcohol,
    abv: volume > 0 ? (alcohol / volume) * 100 : 0,
    standardDrinks: (alcohol * 0.789) / 10,
  }
}

/**
 * Ile dodać, żeby uzyskać docelową moc:
 * - addWater: ile ml wody/soku dodać (gdy mieszanka jest za mocna),
 * - addSpirit: ile ml spirytusu 95% dodać (gdy jest za słaba).
 */
export function dilution(stats, targetAbv) {
  const target = toNum(targetAbv)
  if (!stats || stats.alcohol <= 0 || target <= 0 || target >= 100) return null

  const finalVolume = stats.alcohol / (target / 100)
  const addWater = finalVolume - stats.volume
  const addSpirit =
    target < 95
      ? ((target / 100) * stats.volume - stats.alcohol) / (0.95 - target / 100)
      : 0

  return { target, addWater, addSpirit, finalVolume }
}

/** Postęp maceracji i dojrzewania nalewki. */
export function recipeTimeline(recipe) {
  let startedAt = new Date(recipe.startedAt || recipe.createdAt || Date.now()).getTime()
  if (!Number.isFinite(startedAt)) startedAt = Date.now()
  const now = Date.now()
  const macerationMs = Math.max(0, toNum(recipe.macerationDays)) * DAY_MS
  const agingMs = Math.max(0, toNum(recipe.agingMonths)) * 30 * DAY_MS
  const totalMs = macerationMs + agingMs
  const elapsed = Math.max(0, now - startedAt)
  const readyAt = startedAt + totalMs
  const daysLeft = Math.max(0, Math.ceil((readyAt - now) / DAY_MS))
  const daysSinceReady = Math.max(0, Math.floor((now - readyAt) / DAY_MS))

  let phase = 'gotowe'
  if (totalMs > 0 && elapsed < totalMs) {
    phase = elapsed < macerationMs ? 'maceracja' : 'dojrzewanie'
  }

  const progress = totalMs > 0 ? Math.min(100, (elapsed / totalMs) * 100) : 100

  return {
    phase,
    progress,
    startedAt,
    readyAt,
    daysLeft,
    daysSinceReady,
    done: phase === 'gotowe',
  }
}

export const PHASE_LABELS = {
  maceracja: 'Maceracja',
  dojrzewanie: 'Dojrzewanie',
  gotowe: 'Gotowe',
}
