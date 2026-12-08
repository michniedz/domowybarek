import { useState } from 'react'
import Icon from './Icon'
import Modal from './Modal'

function initialForm() {
  return { name: '', email: '', password: '', password2: '' }
}

export default function LoginModal({ onClose, onUserLogin, onUserRegister, onAdminLogin }) {
  const [mode, setMode] = useState('user')
  const [view, setView] = useState('login')
  const [form, setForm] = useState(initialForm)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const isAdmin = mode === 'admin'
  const isRegister = mode === 'user' && view === 'register'

  const set = (patch) => setForm((current) => ({ ...current, ...patch }))

  const switchMode = (next) => {
    setMode(next)
    setError('')
  }

  const switchView = (next) => {
    setView(next)
    setError('')
  }

  const submit = async (event) => {
    event.preventDefault()
    setError('')

    if (isAdmin) {
      if (!form.password) {
        setError('Podaj hasło administratora.')
        return
      }
    } else {
      if (!form.email.trim()) {
        setError('Podaj adres e-mail.')
        return
      }
      if (!form.password) {
        setError('Podaj hasło.')
        return
      }
      if (isRegister) {
        if (form.name.trim().length < 2) {
          setError('Podaj imię lub nazwę (min. 2 znaki).')
          return
        }
        if (form.password.length < 8) {
          setError('Hasło musi mieć co najmniej 8 znaków.')
          return
        }
        if (form.password !== form.password2) {
          setError('Hasła nie są takie same.')
          return
        }
      }
    }

    setBusy(true)
    try {
      if (isAdmin) {
        await onAdminLogin(form.password)
      } else if (isRegister) {
        await onUserRegister({
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
        })
      } else {
        await onUserLogin({ email: form.email.trim(), password: form.password })
      }
    } catch (err) {
      setError(
        err?.status === 401
          ? isAdmin
            ? 'Nieprawidłowe hasło administratora.'
            : 'Nieprawidłowy e-mail lub hasło.'
          : err?.message || 'Nie udało się zalogować. Spróbuj ponownie.',
      )
    } finally {
      setBusy(false)
    }
  }

  const title = isAdmin ? 'Tryb administratora' : isRegister ? 'Nowe konto' : 'Zaloguj się'
  const subtitle = isAdmin
    ? 'Dostęp do dodawania, edycji i usuwania przepisów.'
    : isRegister
      ? 'Konto pozwoli Ci zapisywać własne nastawy i otrzymywać przypomnienia.'
      : 'Zaloguj się, aby prowadzić swoje nastawy i przypomnienia.'

  return (
    <Modal
      title={title}
      subtitle={subtitle}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Anuluj
          </button>
          <button type="submit" form="login-form" className="btn btn-primary" disabled={busy}>
            <Icon name={busy ? 'clock' : isAdmin ? 'unlock' : 'user'} size={17} />
            {busy ? 'Przetwarzam…' : isAdmin ? 'Zaloguj jako administrator' : isRegister ? 'Utwórz konto' : 'Zaloguj'}
          </button>
        </>
      }
    >
      <form id="login-form" onSubmit={submit} noValidate>
        <div className="auth-tabs" role="tablist" aria-label="Rodzaj logowania">
          <button
            type="button"
            role="tab"
            aria-selected={!isAdmin}
            className={`auth-tab ${!isAdmin ? 'active' : ''}`}
            onClick={() => switchMode('user')}
          >
            <Icon name="user" size={16} />
            Użytkownik
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isAdmin}
            className={`auth-tab ${isAdmin ? 'active' : ''}`}
            onClick={() => switchMode('admin')}
          >
            <Icon name="lock" size={16} />
            Administrator
          </button>
        </div>

        <div className="form-section">
          {isAdmin ? (
            <div className="field">
              <label htmlFor="admin-password">Hasło administratora</label>
              <input
                id="admin-password"
                type="password"
                className="input"
                value={form.password}
                onChange={(event) => set({ password: event.target.value })}
                autoComplete="current-password"
                autoFocus
              />
              {import.meta.env.DEV ? (
                <p className="hint">
                  Tryb lokalny: domyślne hasło to <code className="code">admin</code>.
                </p>
              ) : null}
            </div>
          ) : (
            <>
              {isRegister ? (
                <div className="field">
                  <label htmlFor="account-name">Imię lub nazwa</label>
                  <input
                    id="account-name"
                    className="input"
                    value={form.name}
                    onChange={(event) => set({ name: event.target.value })}
                    autoComplete="name"
                    placeholder="np. Ania"
                    autoFocus
                  />
                </div>
              ) : null}

              <div className="field">
                <label htmlFor="account-email">Adres e-mail</label>
                <input
                  id="account-email"
                  type="email"
                  className="input"
                  value={form.email}
                  onChange={(event) => set({ email: event.target.value })}
                  autoComplete="email"
                  placeholder="ty@example.com"
                  autoFocus={!isRegister}
                />
              </div>

              <div className="field">
                <label htmlFor="account-password">Hasło</label>
                <input
                  id="account-password"
                  type="password"
                  className="input"
                  value={form.password}
                  onChange={(event) => set({ password: event.target.value })}
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                  placeholder={isRegister ? 'min. 8 znaków' : ''}
                />
              </div>

              {isRegister ? (
                <div className="field">
                  <label htmlFor="account-password2">Powtórz hasło</label>
                  <input
                    id="account-password2"
                    type="password"
                    className="input"
                    value={form.password2}
                    onChange={(event) => set({ password2: event.target.value })}
                    autoComplete="new-password"
                  />
                </div>
              ) : null}
            </>
          )}

          {error ? <span className="error-text">{error}</span> : null}

          {!isAdmin ? (
            <p className="auth-switch">
              {isRegister ? 'Masz już konto?' : 'Nie masz jeszcze konta?'}{' '}
              <button
                type="button"
                className="link-btn"
                onClick={() => switchView(isRegister ? 'login' : 'register')}
              >
                {isRegister ? 'Zaloguj się' : 'Załóż darmowe konto'}
              </button>
            </p>
          ) : null}
        </div>
      </form>
    </Modal>
  )
}
