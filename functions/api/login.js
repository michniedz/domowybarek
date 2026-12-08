import { createToken, json, verifyPassword } from './_utils.js'

export async function onRequestPost({ request, env }) {
  if (!env.ADMIN_PASSWORD) {
    return json({ error: 'Hasło właściciela nie jest skonfigurowane (ADMIN_PASSWORD).' }, 500)
  }

  let body
  try {
    body = await request.json()
  } catch {
    return json({ error: 'Nieprawidłowe dane.' }, 400)
  }

  const ok = await verifyPassword(String(body?.password ?? ''), env.ADMIN_PASSWORD)
  if (!ok) {
    return json({ error: 'Nieprawidłowe hasło.' }, 401)
  }

  const secret = env.AUTH_SECRET || env.ADMIN_PASSWORD
  const token = await createToken(secret)
  return json({ token, expiresInDays: 30 })
}
