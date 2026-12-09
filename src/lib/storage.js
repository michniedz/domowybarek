import { CATEGORIES, UNITS } from './constants'
import { toNum, uid } from './utils'

const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value)

function safeDateString(value, fallback) {
  if (typeof value === 'string' && value) {
    const date = new Date(value)
    if (!Number.isNaN(date.getTime())) return value
  }
  return fallback
}

function normalizeIngredient(raw, type) {
  if (!isObject(raw)) return null
  const name = String(raw.name ?? '').trim().slice(0, 120)
  if (!name) return null
  const base = { id: typeof raw.id === 'string' && raw.id ? raw.id : uid('ing'), name }

  if (type === 'drink') {
    return { ...base, ml: toNum(raw.ml ?? raw.amount), abv: toNum(raw.abv) }
  }

  const unit = UNITS.includes(raw.unit) ? raw.unit : 'ml'
  return { ...base, amount: toNum(raw.amount), unit, abv: toNum(raw.abv) }
}

function normalizeRecipe(raw) {
  if (!isObject(raw)) return null
  const name = String(raw.name ?? '').trim().slice(0, 120)
  if (!name) return null

  const now = new Date()
  const nowIso = now.toISOString()
  const today = nowIso.slice(0, 10)

  const ingredients = Array.isArray(raw.ingredients)
    ? raw.ingredients.map((item) => normalizeIngredient(item, 'recipe')).filter(Boolean)
    : []

  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : uid('rec'),
    name,
    category: CATEGORIES.includes(raw.category) ? raw.category : 'Inne',
    emoji: String(raw.emoji ?? '🍒').slice(0, 40) || '🍒',
    ingredients,
    steps: String(raw.steps ?? '').slice(0, 6000),
    macerationDays: Math.max(0, toNum(raw.macerationDays)),
    agingMonths: Math.max(0, toNum(raw.agingMonths)),
    startedAt: safeDateString(raw.startedAt, today),
    rating: Math.min(5, Math.max(0, Math.round(toNum(raw.rating)))),
    favorite: Boolean(raw.favorite),
    createdAt: safeDateString(raw.createdAt, nowIso),
    updatedAt: safeDateString(raw.updatedAt, nowIso),
  }
}

function normalizeDrink(raw) {
  if (!isObject(raw)) return null
  const name = String(raw.name ?? '').trim().slice(0, 120)
  if (!name) return null

  const nowIso = new Date().toISOString()

  const ingredients = Array.isArray(raw.ingredients)
    ? raw.ingredients.map((item) => normalizeIngredient(item, 'drink')).filter(Boolean)
    : []

  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : uid('drk'),
    name,
    glass: String(raw.glass ?? 'Inne').slice(0, 40),
    ingredients,
    instructions: String(raw.instructions ?? '').slice(0, 6000),
    rating: Math.min(5, Math.max(0, Math.round(toNum(raw.rating)))),
    favorite: Boolean(raw.favorite),
    createdAt: safeDateString(raw.createdAt, nowIso),
    updatedAt: safeDateString(raw.updatedAt, nowIso),
  }
}

/** Czyści i waliduje dane przychodzące z API. */
export function sanitizeData(input) {
  const recipes = Array.isArray(input?.recipes)
    ? input.recipes.map(normalizeRecipe).filter(Boolean)
    : []
  const drinks = Array.isArray(input?.drinks)
    ? input.drinks.map(normalizeDrink).filter(Boolean)
    : []

  return { recipes, drinks, total: recipes.length + drinks.length }
}
