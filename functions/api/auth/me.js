import { readAuth } from '../_auth.js'
import { json } from '../_utils.js'

export async function onRequestGet({ request, env }) {
  const user = await readAuth(request, env)
  if (!user) return json({ error: 'Brak autoryzacji.' }, 401)
  return json({ user })
}
