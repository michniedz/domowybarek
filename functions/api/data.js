import { sanitizeData } from '../../src/lib/storage.js'
import { isAdmin, readAuth } from './_auth.js'
import { readAppStateData, writeAppStateData } from './_db.js'
import { json } from './_utils.js'

const MAX_PAYLOAD = 1_500_000

export async function onRequestGet({ env }) {
  if (!env.DB) {
    return json(
      { error: 'Baza D1 nie jest podłączona. Dodaj binding DB w ustawieniach Cloudflare Pages.' },
      500,
    )
  }

  try {
    const data = await readAppStateData(env.DB)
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

  const auth = await readAuth(request, env)
  if (!isAdmin(auth)) {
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
  const serialized = JSON.stringify({ recipes: clean.recipes, drinks: clean.drinks })
  if (serialized.length > MAX_PAYLOAD) {
    return json({ error: 'Dane są za duże.' }, 413)
  }

  try {
    await writeAppStateData(env.DB, { recipes: clean.recipes, drinks: clean.drinks })
    return json({ ok: true, updatedAt: new Date().toISOString() })
  } catch {
    return json({ error: 'Nie udało się zapisać danych.' }, 500)
  }
}
