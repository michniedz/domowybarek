import { readAuth } from './_auth.js'
import { ensureSchema, readAppStateData, rowToBatch } from './_db.js'
import { json, makeId } from './_utils.js'

const MAX_BATCHES_PER_USER = 250
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

function today() {
  return new Date().toISOString().slice(0, 10)
}

function safeDate(value, fallback = today()) {
  if (typeof value !== 'string' || !DATE_RE.test(value)) return fallback
  const date = new Date(`${value}T00:00:00Z`)
  return Number.isNaN(date.getTime()) ? fallback : value
}

function safeInt(value, fallback, min = 0, max = 3650) {
  const number = Number(value)
  if (!Number.isFinite(number)) return fallback
  return Math.min(max, Math.max(min, Math.round(number)))
}

function safeNote(value) {
  return String(value ?? '').trim().slice(0, 600)
}

function unauthorized() {
  return json({ error: 'Brak autoryzacji. Zaloguj się, aby zarządzać nastawami.' }, 401)
}

export async function onRequestGet({ request, env }) {
  if (!env.DB) {
    return json(
      { error: 'Baza D1 nie jest podłączona. Dodaj binding DB w ustawieniach Cloudflare Pages.' },
      500,
    )
  }

  const auth = await readAuth(request, env)
  if (!auth) return unauthorized()

  try {
    await ensureSchema(env.DB)
    const { results } = await env.DB.prepare(
      'SELECT * FROM user_batches WHERE user_id = ? ORDER BY started_at DESC, created_at DESC',
    )
      .bind(auth.id)
      .all()
    return json({ batches: (results || []).map(rowToBatch) })
  } catch {
    return json({ error: 'Nie udało się pobrać nastawów.' }, 500)
  }
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) {
    return json(
      { error: 'Baza D1 nie jest podłączona. Dodaj binding DB w ustawieniach Cloudflare Pages.' },
      500,
    )
  }

  const auth = await readAuth(request, env)
  if (!auth) return unauthorized()

  let body
  try {
    body = await request.json()
  } catch {
    return json({ error: 'Nieprawidłowe dane.' }, 400)
  }

  const recipeId = String(body?.recipeId ?? '').trim()
  if (!recipeId) return json({ error: 'Wybierz przepis.' }, 400)

  try {
    await ensureSchema(env.DB)

    const countRow = await env.DB.prepare(
      'SELECT COUNT(*) AS count FROM user_batches WHERE user_id = ?',
    )
      .bind(auth.id)
      .first()
    if (Number(countRow?.count || 0) >= MAX_BATCHES_PER_USER) {
      return json({ error: 'Masz już zbyt wiele nastawów. Usuń starsze, aby dodać nowy.' }, 409)
    }

    const data = await readAppStateData(env.DB)
    const recipe = data.recipes.find((item) => item.id === recipeId)
    if (!recipe) return json({ error: 'Nie znaleziono przepisu.' }, 404)

    const now = new Date().toISOString()
    const batch = {
      id: makeId('bat'),
      userId: auth.id,
      recipeId: recipe.id,
      name: recipe.name,
      emoji: recipe.emoji || '🍒',
      startedAt: safeDate(body?.startedAt),
      macerationDays: safeInt(body?.macerationDays, recipe.macerationDays),
      agingMonths: safeInt(body?.agingMonths, recipe.agingMonths, 0, 120),
      note: safeNote(body?.note),
      createdAt: now,
      updatedAt: now,
    }

    await env.DB.prepare(
      `INSERT INTO user_batches
        (id, user_id, recipe_id, name, emoji, started_at, maceration_days, aging_months, note, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(
        batch.id,
        batch.userId,
        batch.recipeId,
        batch.name,
        batch.emoji,
        batch.startedAt,
        batch.macerationDays,
        batch.agingMonths,
        batch.note,
        batch.createdAt,
        batch.updatedAt,
      )
      .run()

    return json({
      batch: rowToBatch({
        id: batch.id,
        recipe_id: batch.recipeId,
        name: batch.name,
        emoji: batch.emoji,
        started_at: batch.startedAt,
        maceration_days: batch.macerationDays,
        aging_months: batch.agingMonths,
        note: batch.note,
        created_at: batch.createdAt,
        updated_at: batch.updatedAt,
      }),
    })
  } catch {
    return json({ error: 'Nie udało się zapisać nastawu.' }, 500)
  }
}

export async function onRequestPut({ request, env }) {
  if (!env.DB) {
    return json(
      { error: 'Baza D1 nie jest podłączona. Dodaj binding DB w ustawieniach Cloudflare Pages.' },
      500,
    )
  }

  const auth = await readAuth(request, env)
  if (!auth) return unauthorized()

  let body
  try {
    body = await request.json()
  } catch {
    return json({ error: 'Nieprawidłowe dane.' }, 400)
  }

  const id = String(body?.id ?? '').trim()
  if (!id) return json({ error: 'Brak identyfikatora nastawu.' }, 400)

  try {
    await ensureSchema(env.DB)

    const existing = await env.DB.prepare(
      'SELECT * FROM user_batches WHERE id = ? AND user_id = ?',
    )
      .bind(id, auth.id)
      .first()
    if (!existing) return json({ error: 'Nie znaleziono nastawu.' }, 404)

    const startedAt = safeDate(body?.startedAt, existing.started_at)
    const macerationDays = safeInt(body?.macerationDays, existing.maceration_days)
    const agingMonths = safeInt(body?.agingMonths, existing.aging_months, 0, 120)
    const note = body?.note === undefined ? existing.note : safeNote(body.note)
    const updatedAt = new Date().toISOString()

    await env.DB.prepare(
      `UPDATE user_batches
       SET started_at = ?, maceration_days = ?, aging_months = ?, note = ?, updated_at = ?
       WHERE id = ? AND user_id = ?`,
    )
      .bind(startedAt, macerationDays, agingMonths, note, updatedAt, id, auth.id)
      .run()

    return json({
      batch: rowToBatch({
        ...existing,
        started_at: startedAt,
        maceration_days: macerationDays,
        aging_months: agingMonths,
        note,
        updated_at: updatedAt,
      }),
    })
  } catch {
    return json({ error: 'Nie udało się zaktualizować nastawu.' }, 500)
  }
}

export async function onRequestDelete({ request, env }) {
  if (!env.DB) {
    return json(
      { error: 'Baza D1 nie jest podłączona. Dodaj binding DB w ustawieniach Cloudflare Pages.' },
      500,
    )
  }

  const auth = await readAuth(request, env)
  if (!auth) return unauthorized()

  const url = new URL(request.url)
  const id = String(url.searchParams.get('id') ?? '').trim()
  if (!id) return json({ error: 'Brak identyfikatora nastawu.' }, 400)

  try {
    await ensureSchema(env.DB)
    const result = await env.DB.prepare(
      'DELETE FROM user_batches WHERE id = ? AND user_id = ?',
    )
      .bind(id, auth.id)
      .run()

    if (!result.meta?.changes) return json({ error: 'Nie znaleziono nastawu.' }, 404)
    return json({ ok: true, id })
  } catch {
    return json({ error: 'Nie udało się usunąć nastawu.' }, 500)
  }
}
