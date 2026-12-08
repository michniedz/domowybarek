import { makeSeed } from '../../src/data/seed.js'
import { sanitizeData } from '../../src/lib/storage.js'
import { json, verifyRequest } from './_utils.js'

const ROW_ID = 'main'
const MAX_PAYLOAD = 1_500_000

async function ensureSchema(db) {
  await db
    .prepare(
      'CREATE TABLE IF NOT EXISTS app_state (id TEXT PRIMARY KEY, data TEXT NOT NULL, updated_at TEXT NOT NULL)',
    )
    .run()
}

async function readData(db) {
  await ensureSchema(db)

  const row = await db.prepare('SELECT data FROM app_state WHERE id = ?').bind(ROW_ID).first()
  if (!row) {
    // Pierwsze uruchomienie: zasiewamy bazę przykładowymi przepisami.
    const seed = sanitizeData(makeSeed())
    const payload = { recipes: seed.recipes, drinks: seed.drinks }
    await db
      .prepare('INSERT OR IGNORE INTO app_state (id, data, updated_at) VALUES (?, ?, ?)')
      .bind(ROW_ID, JSON.stringify(payload), new Date().toISOString())
      .run()
    return payload
  }

  try {
    return sanitizeData(JSON.parse(row.data))
  } catch {
    return { recipes: [], drinks: [] }
  }
}

export async function onRequestGet({ env }) {
  if (!env.DB) {
    return json(
      { error: 'Baza D1 nie jest podłączona. Dodaj binding DB w ustawieniach Cloudflare Pages.' },
      500,
    )
  }

  try {
    const data = await readData(env.DB)
    return json({ recipes: data.recipes, drinks: data.drinks })
  } catch {
    return json({ error: 'Nie udało się pobrać przepisów.' }, 500)
  }
}

export async function onRequestPut({ request, env }) {
  if (!env.DB) {
    return json(
      { error: 'Baza D1 nie jest podłączona. Dodaj binding DB w ustawieniach Cloudflare Pages.' },
      500,
    )
  }

  const secret = env.AUTH_SECRET || env.ADMIN_PASSWORD
  if (!secret) {
    return json({ error: 'Brak konfiguracji logowania (ADMIN_PASSWORD).' }, 500)
  }

  if (!(await verifyRequest(request, secret))) {
    return json({ error: 'Brak autoryzacji. Zaloguj się jako właściciel.' }, 401)
  }

  const declaredLength = Number(request.headers.get('content-length') || 0)
  if (declaredLength > MAX_PAYLOAD) {
    return json({ error: 'Dane są za duże.' }, 413)
  }

  let body
  try {
    body = await request.json()
  } catch {
    return json({ error: 'Nieprawidłowy JSON.' }, 400)
  }

  if (!Array.isArray(body?.recipes) || !Array.isArray(body?.drinks)) {
    return json({ error: 'Oczekiwano tablic recipes i drinks.' }, 400)
  }

  const clean = sanitizeData(body)
  const payload = { recipes: clean.recipes, drinks: clean.drinks }
  const serialized = JSON.stringify(payload)

  if (serialized.length > MAX_PAYLOAD) {
    return json({ error: 'Dane są za duże.' }, 413)
  }

  try {
    await ensureSchema(env.DB)
    await env.DB.prepare(
      `INSERT INTO app_state (id, data, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`,
    )
      .bind(ROW_ID, serialized, new Date().toISOString())
      .run()

    return json({ ok: true, updatedAt: new Date().toISOString() })
  } catch {
    return json({ error: 'Nie udało się zapisać danych.' }, 500)
  }
}
