import { ensureSchema } from '../_db.js'
import { createToken, json, normalizeEmail, verifyPassword, verifyPasswordHash } from '../_utils.js'

function adminIdentity(env) {
  return {
    id: 'admin',
    name: env.ADMIN_NAME || 'Właściciel',
    email: normalizeEmail(env.ADMIN_EMAIL || ''),
    role: 'admin',
  }
}

async function adminLogin(env, password, secret) {
  if (!env.ADMIN_PASSWORD) return null
  if (!(await verifyPassword(String(password ?? ''), env.ADMIN_PASSWORD))) return null
  const user = adminIdentity(env)
  const token = await createToken(secret, {
    sub: user.id,
    role: user.role,
    name: user.name,
    email: user.email,
  })
  return { token, user, expiresInDays: 30 }
}

export async function onRequestPost({ request, env }) {
  const secret = env.AUTH_SECRET || env.ADMIN_PASSWORD
  if (!secret) {
    return json(
      { error: 'Logowanie nie jest skonfigurowane. Ustaw ADMIN_PASSWORD lub AUTH_SECRET.' },
      500,
    )
  }

  let body
  try {
    body = await request.json()
  } catch {
    return json({ error: 'Nieprawidłowe dane.' }, 400)
  }

  const email = normalizeEmail(body?.email)
  const password = String(body?.password ?? '')
  if (!password) return json({ error: 'Podaj hasło.' }, 400)

  // Logowanie administratora: e-mailem albo samym hasłem (tryb zgodny wstecz).
  const adminEmail = normalizeEmail(env.ADMIN_EMAIL || '')
  const isAdminAttempt = !email || (adminEmail && email === adminEmail)
  if (isAdminAttempt) {
    const result = await adminLogin(env, password, secret)
    if (result) return json(result)
    return json({ error: 'Nieprawidłowe dane logowania.' }, 401)
  }

  if (!env.DB) {
    return json(
      { error: 'Baza D1 nie jest podłączona. Dodaj binding DB w ustawieniach Cloudflare Pages.' },
      500,
    )
  }

  try {
    await ensureSchema(env.DB)
    const row = await env.DB.prepare(
      'SELECT id, name, email, password_hash, password_salt FROM users WHERE email = ?',
    )
      .bind(email)
      .first()

    if (!row) return json({ error: 'Nieprawidłowy e-mail lub hasło.' }, 401)

    const ok = await verifyPasswordHash(password, row.password_salt, row.password_hash)
    if (!ok) return json({ error: 'Nieprawidłowy e-mail lub hasło.' }, 401)

    const user = { id: row.id, name: row.name, email: row.email, role: 'user' }
    const token = await createToken(secret, {
      sub: user.id,
      role: user.role,
      name: user.name,
      email: user.email,
    })
    return json({ token, user, expiresInDays: 30 })
  } catch {
    return json({ error: 'Nie udało się zalogować. Spróbuj ponownie.' }, 500)
  }
}
