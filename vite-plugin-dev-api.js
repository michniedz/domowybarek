import fs from 'node:fs'
import path from 'node:path'
import { makeSeed } from './src/data/seed.js'

const DATA_FILE = path.resolve(process.cwd(), '.dev-data.json')
const DEV_TOKEN = 'dev-owner-token'
const DEV_PASSWORD = process.env.ADMIN_PASSWORD || 'admin'
const MAX_BODY = 2_000_000

function writeData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2))
}

function readData() {
  try {
    const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'))
    if (Array.isArray(parsed?.recipes) && Array.isArray(parsed?.drinks)) {
      return { recipes: parsed.recipes, drinks: parsed.drinks }
    }
  } catch {
    // brak pliku — utworzymy go z przykładowymi danymi
  }

  const seed = makeSeed()
  const data = { recipes: seed.recipes, drinks: seed.drinks }
  writeData(data)
  return data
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

/**
 * Lokalny odpowiednik Cloudflare Pages Functions dla `npm run dev`.
 * Dane trzyma w .dev-data.json, hasło pochodzi z ADMIN_PASSWORD (domyślnie "admin").
 */
export default function devApiPlugin() {
  return {
    name: 'domowy-barek-dev-api',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/api', async (request, response, next) => {
        const route = (request.url || '/').split('?')[0].replace(/^\/api/, '')

        try {
          if (route === '/data' && request.method === 'GET') {
            return send(response, 200, readData())
          }

          if (route === '/login' && request.method === 'POST') {
            const body = JSON.parse((await readBody(request)) || '{}')
            if (body.password === DEV_PASSWORD) {
              return send(response, 200, { token: DEV_TOKEN, expiresInDays: 30 })
            }
            return send(response, 401, { error: 'Nieprawidłowe hasło.' })
          }

          if (route === '/data' && request.method === 'PUT') {
            if (request.headers.authorization !== `Bearer ${DEV_TOKEN}`) {
              return send(response, 401, { error: 'Brak autoryzacji. Zaloguj się jako właściciel.' })
            }

            const body = JSON.parse(await readBody(request))
            if (!Array.isArray(body?.recipes) || !Array.isArray(body?.drinks)) {
              return send(response, 400, { error: 'Oczekiwano tablic recipes i drinks.' })
            }

            writeData({ recipes: body.recipes, drinks: body.drinks })
            return send(response, 200, { ok: true, updatedAt: new Date().toISOString() })
          }

          return next()
        } catch {
          return send(response, 400, { error: 'Nieprawidłowe dane.' })
        }
      })
    },
  }
}
