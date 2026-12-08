import { useState } from 'react'
import Icon from './Icon'
import Modal from './Modal'

export default function LoginModal({ onClose, onSubmit }) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    if (!password) {
      setError('Podaj hasło właściciela.')
      return
    }

    setBusy(true)
    setError('')
    try {
      await onSubmit(password)
    } catch (err) {
      setError(
        err?.status === 401
          ? 'Nieprawidłowe hasło.'
          : err?.message || 'Nie udało się zalogować. Spróbuj ponownie.',
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      title="Tryb właściciela"
      subtitle="Tylko właściciel może dodawać i edytować przepisy."
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Anuluj
          </button>
          <button type="submit" form="login-form" className="btn btn-primary" disabled={busy}>
            <Icon name={busy ? 'clock' : 'unlock'} size={17} />
            {busy ? 'Logowanie…' : 'Zaloguj'}
          </button>
        </>
      }
    >
      <form id="login-form" onSubmit={submit} noValidate>
        <div className="form-section">
          <div className="field">
            <label htmlFor="admin-password">Hasło właściciela</label>
            <input
              id="admin-password"
              type="password"
              className="input"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              autoFocus
            />
            {error ? <span className="error-text">{error}</span> : null}
          </div>
          {import.meta.env.DEV ? (
            <p className="hint">
              Tryb lokalny: domyślne hasło to <code className="code">admin</code> (zmienna{' '}
              <code className="code">ADMIN_PASSWORD</code>).
            </p>
          ) : null}
        </div>
      </form>
    </Modal>
  )
}
