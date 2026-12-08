import { ensureSchema } from '../_db.js'
import {
  createToken,
  hashPassword,
  isValidEmail,
  json,
  makeId,
  normalizeEmail,
} from '../_utils.js'

export async function onRequestPost({ request, env }) {
  const secret = env.AUTH_SECRET || env.ADMIN_PASSWORD
  if (!secret) {
    return json(
      { error: 'Rejestracja nie jest skonfigurowana. Ustaw ADMIN_PASSWORD lub AUTH_SECRET.' },
      500,
    )
  }

  if (!env.DB) {
    return json(
      { error: 'Baza D1 nie jest podłączona. Dodaj binding DB w ustawieniach Cloudflare Pages.' },
      500,
    )
  }

  let body
  try {
    body = await request.json()
  } catch {
    return json({ error: 'Nieprawidłowe dane.' }, 400)
  }

  const name = String(body?.name ?? '').trim().slice(0, 60)
  const email = normalizeEmail(body?.email)
  const password = String(body?.password ?? '')

  if (name.length < 2) return json({ error: 'Podaj imię lub nazwę (min. 2 znaki).' }, 400)
  if (!isValidEmail(email)) return json({ error: 'Podaj prawidłowy adres e-mail.' }, 400)
  if (password.length < 8) {
    return json({ error: 'Hasło musi mieć co najmniej 8 znaków.' }, 400)
  }

  const adminEmail = normalizeEmail(env.ADMIN_EMAIL || '')
  if (adminEmail && email === adminEmail) {
    return json({ error: 'Ten adres e-mail jest zarezerwowany dla administratora.' }, 409)
  }

  try {
    await ensureSchema(env.DB)

    const existing = await env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first()
    if (existing) {
      return json({ error: 'Konto z tym adresem e-mail już istnieje.' }, 409)
    }

    const { salt, hash } = await hashPassword(password)
    const user = {
      id: makeId('usr'),
      name,
      email,
      role: 'user',
      createdAt: new Date().toISOString(),
    }

    await env.DB.prepare(
      `INSERT INTO users (id, name, email, password_hash, password_salt, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
      .bind(user.id, user.name, user.email, hash, salt, user.createdAt)
      .run()

    const token = await createToken(secret, {
      sub: user.id,
      role: user.role,
      name: user.name,
      email: user.email,
    })

    return json({ token, user, expiresInDays: 30 })
  } catch {
    return json({ error: 'Nie udało się utworzyć konta. Spróbuj ponownie.' }, 500)
  }
}
