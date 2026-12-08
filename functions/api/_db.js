import { makeSeed } from '../../src/data/seed.js'
import { sanitizeData } from '../../src/lib/storage.js'

export const APP_ROW_ID = 'main'

const ready = new WeakMap()

/**
 * Tworzy wszystkie tabele aplikacji. Dzięki WeakMap schemat sprawdzamy
 * tylko raz na dany binding D1 w obrębie izolatu.
 */
export async function ensureSchema(db) {
  const cached = ready.get(db)
  if (cached) return cached

  const promise = db
    .batch([
      db
        .prepare(
          'CREATE TABLE IF NOT EXISTS app_state (id TEXT PRIMARY KEY, data TEXT NOT NULL, updated_at TEXT NOT NULL)',
        ),
      db.prepare(
        `CREATE TABLE IF NOT EXISTS users (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          email TEXT NOT NULL,
          password_hash TEXT NOT NULL,
          password_salt TEXT NOT NULL,
          created_at TEXT NOT NULL
        )`,
      ),
      db.prepare('CREATE UNIQUE INDEX IF NOT EXISTS users_email_unique ON users (email)'),
      db.prepare(
        `CREATE TABLE IF NOT EXISTS user_batches (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          recipe_id TEXT NOT NULL,
          name TEXT NOT NULL,
          emoji TEXT NOT NULL,
          started_at TEXT NOT NULL,
          maceration_days INTEGER NOT NULL,
          aging_months INTEGER NOT NULL,
          note TEXT NOT NULL,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        )`,
      ),
      db.prepare(
        'CREATE INDEX IF NOT EXISTS user_batches_user ON user_batches (user_id, created_at)',
      ),
    ])
    .catch((error) => {
      ready.delete(db)
      throw error
    })

  ready.set(db, promise)
  return promise
}

/** Czyta cały stan przepisów; przy pierwszym uruchomieniu zasiewa przykłady. */
export async function readAppStateData(db) {
  await ensureSchema(db)

  const row = await db
    .prepare('SELECT data FROM app_state WHERE id = ?')
    .bind(APP_ROW_ID)
    .first()

  if (!row) {
    const seed = sanitizeData(makeSeed())
    const payload = { recipes: seed.recipes, drinks: seed.drinks }
    await db
      .prepare('INSERT OR IGNORE INTO app_state (id, data, updated_at) VALUES (?, ?, ?)')
      .bind(APP_ROW_ID, JSON.stringify(payload), new Date().toISOString())
      .run()
    return payload
  }

  try {
    return sanitizeData(JSON.parse(row.data))
  } catch {
    return { recipes: [], drinks: [] }
  }
}

/** Zapisuje cały stan przepisów. */
export async function writeAppStateData(db, data) {
  await ensureSchema(db)
  await db
    .prepare(
      `INSERT INTO app_state (id, data, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`,
    )
    .bind(APP_ROW_ID, JSON.stringify(data), new Date().toISOString())
    .run()
}

/** Zamienia wiersz D1 na obiekt używany przez frontend. */
export function rowToBatch(row) {
  return {
    id: row.id,
    recipeId: row.recipe_id,
    name: row.name,
    emoji: row.emoji,
    startedAt: row.started_at,
    macerationDays: Number(row.maceration_days) || 0,
    agingMonths: Number(row.aging_months) || 0,
    note: row.note || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}
