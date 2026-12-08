import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { makeSeed } from './src/data/seed.js'

const DATA_FILE = path.resolve(process.cwd(), '.dev-data.json')
const DEV_TOKEN = 'dev-owner-token'
const DEV_SECRET = process.env.AUTH_SECRET || 'domowy-barek-dev-secret'
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin'
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'admin@domowybarek.local').toLowerCase()
const ADMIN_NAME = process.env.ADMIN_NAME || 'Właściciel'
const MAX_BODY = 2_000_000
const DAY = 86_400_000
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

/* ---------- Plik z danymi ---------- */

function readStore() {
  let parsed
  try {
    parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'))
  } catch {
    parsed = null
  }

  if (!parsed || !Array.isArray(parsed.recipes) || !Array.isArray(parsed.drinks)) {
    const seed = makeSeed()
    parsed = { recipes: seed.recipes, drinks: seed.drinks }
  }

  if (!Array.isArray(parsed.users)) parsed.users = []
  if (!Array.isArray(parsed.batches)) parsed.batches = []
  return parsed
}

function writeStore(store) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2))
}

function readData() {
  const store = readStore()
  return { recipes: store.recipes, drinks: store.drinks }
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    let raw = ''
    request.on('data', (chunk) => {
      raw += chunk
      if (raw.length > MAX_BODY) {
        reject(new Error('Za duże dane'))
        request.destroy()
      }
    })
    request.on('end', () => resolve(raw))
    request.on('error', reject)
  })
}

function send(response, status, body) {
  response.statusCode = status
  response.setHeader('content-type', 'application/json; charset=utf-8')
  response.setHeader('cache-control', 'no-store')
  response.end(JSON.stringify(body))
}

async function readJson(request) {
  return JSON.parse((await readBody(request)) || '{}')
}

/* ---------- Hasła i tokeny ---------- */

function normalizeEmail(value) {
  return String(value ?? '').trim().toLowerCase()
}

function isValidEmail(email) {
  return /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(email) && email.length <= 160
}

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  return { salt, hash: crypto.scryptSync(password, salt, 64).toString('hex') }
}

function verifyPasswordHash(password, salt, hash) {
  try {
    const actual = crypto.scryptSync(password, salt, 64)
    const expected = Buffer.from(hash, 'hex')
    return expected.length === actual.length && crypto.timingSafeEqual(actual, expected)
  } catch {
    return false
  }
}

function sign(payload) {
  return crypto.createHmac('sha256', DEV_SECRET).update(payload).digest('base64url')
}

function createToken(claims) {
  const payload = Buffer.from(
    JSON.stringify({ ...claims, exp: Date.now() + 30 * DAY }),
  ).toString('base64url')
  return `${payload}.${sign(payload)}`
}

function verifyToken(token) {
  const [payload, signature] = String(token || '').split('.')
  if (!payload || !signature) return null
  const expected = sign(payload)
  const a = Buffer.from(signature)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null
  try {
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
    if (!claims || typeof claims.exp !== 'number' || claims.exp < Date.now()) return null
    return claims
  } catch {
    return null
  }
}

function readAuth(request) {
  const header = request.headers.authorization || ''
  if (header === `Bearer ${DEV_TOKEN}`) {
    return { id: 'admin', role: 'admin', name: ADMIN_NAME, email: ADMIN_EMAIL }
  }
  if (!header.startsWith('Bearer ')) return null
  const claims = verifyToken(header.slice(7).trim())
  if (!claims) return null
  if (claims.role === 'admin') {
    return {
      id: claims.sub || 'admin',
      role: 'admin',
      name: claims.name || ADMIN_NAME,
      email: claims.email || ADMIN_EMAIL,
    }
  }
  if (claims.role === 'user' && claims.sub) {
    return {
      id: claims.sub,
      role: 'user',
      name: claims.name || 'Użytkownik',
      email: claims.email || '',
    }
  }
  return null
}

function authResponse(user) {
  const token = createToken({
    sub: user.id,
    role: user.role,
    name: user.name,
    email: user.email,
  })
  const { id, name, email, role } = user
  return { token, user: { id, name, email, role }, expiresInDays: 30 }
}

/* ---------- Nastawy ---------- */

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

/* ---------- Routing ---------- */

export default function devApiPlugin() {
  return {
    name: 'domowy-barek-dev-api',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/api', async (request, response, next) => {
        const url = new URL(request.url || '/', 'http://localhost')
        const route = url.pathname.replace(/^\/api/, '')

        try {
          if (route === '/data' && request.method === 'GET') {
            return send(response, 200, readData())
          }

          if (route === '/login' && request.method === 'POST') {
            const body = await readJson(request)
            if (body.password === ADMIN_PASSWORD) {
              return send(response, 200, authResponse({
                id: 'admin',
                name: ADMIN_NAME,
                email: ADMIN_EMAIL,
                role: 'admin',
              }))
            }
            return send(response, 401, { error: 'Nieprawidłowe hasło.' })
          }

          if (route === '/auth/login' && request.method === 'POST') {
            const body = await readJson(request)
            const email = normalizeEmail(body.email)
            const password = String(body.password ?? '')
            if (!password) return send(response, 400, { error: 'Podaj hasło.' })

            const adminAttempt = !email || (ADMIN_EMAIL && email === ADMIN_EMAIL)
            if (adminAttempt) {
              if (password === ADMIN_PASSWORD) {
                return send(response, 200, authResponse({
                  id: 'admin',
                  name: ADMIN_NAME,
                  email: ADMIN_EMAIL,
                  role: 'admin',
                }))
              }
              return send(response, 401, { error: 'Nieprawidłowe dane logowania.' })
            }

            const user = readStore().users.find((item) => item.email === email)
            if (!user || !verifyPasswordHash(password, user.password_salt, user.password_hash)) {
              return send(response, 401, { error: 'Nieprawidłowy e-mail lub hasło.' })
            }
            return send(response, 200, authResponse(user))
          }

          if (route === '/auth/register' && request.method === 'POST') {
            const body = await readJson(request)
            const name = String(body.name ?? '').trim().slice(0, 60)
            const email = normalizeEmail(body.email)
            const password = String(body.password ?? '')

            if (name.length < 2) {
              return send(response, 400, { error: 'Podaj imię lub nazwę (min. 2 znaki).' })
            }
            if (!isValidEmail(email)) {
              return send(response, 400, { error: 'Podaj prawidłowy adres e-mail.' })
            }
            if (password.length < 8) {
              return send(response, 400, { error: 'Hasło musi mieć co najmniej 8 znaków.' })
            }
            if (email === ADMIN_EMAIL) {
              return send(response, 409, {
                error: 'Ten adres e-mail jest zarezerwowany dla administratora.',
              })
            }

            const store = readStore()
            if (store.users.some((item) => item.email === email)) {
              return send(response, 409, { error: 'Konto z tym adresem e-mail już istnieje.' })
            }

            const { salt, hash } = hashPassword(password)
            const user = {
              id: `usr_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`,
              name,
              email,
              role: 'user',
              password_salt: salt,
              password_hash: hash,
              created_at: new Date().toISOString(),
            }
            store.users.push(user)
            writeStore(store)
            return send(response, 200, authResponse(user))
          }

          if (route === '/auth/me' && request.method === 'GET') {
            const auth = readAuth(request)
            if (!auth) return send(response, 401, { error: 'Brak autoryzacji.' })
            return send(response, 200, { user: auth })
          }

          if (route === '/data' && request.method === 'PUT') {
            const auth = readAuth(request)
            if (!auth || auth.role !== 'admin') {
              return send(response, 401, { error: 'Brak autoryzacji. Zaloguj się jako właściciel.' })
            }

            const body = await readJson(request)
            if (!Array.isArray(body?.recipes) || !Array.isArray(body?.drinks)) {
              return send(response, 400, { error: 'Oczekiwano tablic recipes i drinks.' })
            }

            const store = readStore()
            store.recipes = body.recipes
            store.drinks = body.drinks
            writeStore(store)
            return send(response, 200, { ok: true, updatedAt: new Date().toISOString() })
          }

          if (route === '/batches') {
            const auth = readAuth(request)
            if (!auth) {
              return send(response, 401, {
                error: 'Brak autoryzacji. Zaloguj się, aby zarządzać nastawami.',
              })
            }

            const store = readStore()

            if (request.method === 'GET') {
              const batches = store.batches
                .filter((item) => item.userId === auth.id)
                .sort((a, b) => `${b.startedAt}`.localeCompare(`${a.startedAt}`))
              return send(response, 200, { batches })
            }

            if (request.method === 'POST') {
              const body = await readJson(request)
              const recipeId = String(body.recipeId ?? '').trim()
              const recipe = store.recipes.find((item) => item.id === recipeId)
              if (!recipe) return send(response, 404, { error: 'Nie znaleziono przepisu.' })

              if (store.batches.filter((item) => item.userId === auth.id).length >= 250) {
                return send(response, 409, {
                  error: 'Masz już zbyt wiele nastawów. Usuń starsze, aby dodać nowy.',
                })
              }

              const now = new Date().toISOString()
              const batch = {
                id: `bat_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`,
                userId: auth.id,
                recipeId: recipe.id,
                name: recipe.name,
                emoji: recipe.emoji || '🍒',
                startedAt: safeDate(body.startedAt),
                macerationDays: safeInt(body.macerationDays, recipe.macerationDays),
                agingMonths: safeInt(body.agingMonths, recipe.agingMonths, 0, 120),
                note: safeNote(body.note),
                createdAt: now,
                updatedAt: now,
              }
              store.batches.push(batch)
              writeStore(store)
              const { userId: _userId, ...publicBatch } = batch
              return send(response, 200, { batch: publicBatch })
            }

            if (request.method === 'PUT') {
              const body = await readJson(request)
              const id = String(body.id ?? '').trim()
              const index = store.batches.findIndex(
                (item) => item.id === id && item.userId === auth.id,
              )
              if (index === -1) return send(response, 404, { error: 'Nie znaleziono nastawu.' })

              const current = store.batches[index]
              const next = {
                ...current,
                startedAt: safeDate(body.startedAt, current.startedAt),
                macerationDays: safeInt(body.macerationDays, current.macerationDays),
                agingMonths: safeInt(body.agingMonths, current.agingMonths, 0, 120),
                note: body.note === undefined ? current.note : safeNote(body.note),
                updatedAt: new Date().toISOString(),
              }
              store.batches[index] = next
              writeStore(store)
              const { userId: _userId, ...publicBatch } = next
              return send(response, 200, { batch: publicBatch })
            }

            if (request.method === 'DELETE') {
              const id = String(url.searchParams.get('id') ?? '').trim()
              const before = store.batches.length
              store.batches = store.batches.filter(
                (item) => !(item.id === id && item.userId === auth.id),
              )
              if (store.batches.length === before) {
                return send(response, 404, { error: 'Nie znaleziono nastawu.' })
              }
              writeStore(store)
              return send(response, 200, { ok: true, id })
            }
          }

          return next()
        } catch {
          return send(response, 400, { error: 'Nieprawidłowe dane.' })
        }
      })
    },
  }
}
