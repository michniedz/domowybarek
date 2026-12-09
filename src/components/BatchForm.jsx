import { useState } from 'react'
import Icon from './Icon'
import Modal from './Modal'
import { iconLabel } from '../lib/icons'
import { batchTimeline } from '../lib/reminders'
import { formatDate, plural, toNum } from '../lib/utils'

function today() {
  return new Date().toISOString().slice(0, 10)
}

function toDraft(batch, recipe, recipes) {
  const fallback = recipe || recipes.find((item) => item.id === batch?.recipeId) || recipes[0]
  return {
    id: batch?.id || '',
    recipeId: batch?.recipeId || fallback?.id || '',
    startedAt: batch?.startedAt || today(),
    macerationDays: String(batch?.macerationDays ?? fallback?.macerationDays ?? 30),
    agingMonths: String(batch?.agingMonths ?? fallback?.agingMonths ?? 3),
    note: batch?.note || '',
  }
}

export default function BatchForm({ batch, recipe, recipes = [], onSave, onClose }) {
  const [form, setForm] = useState(() => toDraft(batch, recipe, recipes))
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const isEdit = Boolean(batch?.id)
  const selectedRecipe = recipes.find((item) => item.id === form.recipeId)
  const preview = batchTimeline({
    ...form,
    macerationDays: toNum(form.macerationDays),
    agingMonths: toNum(form.agingMonths),
  })

  const set = (patch) => setForm((current) => ({ ...current, ...patch }))

  const changeRecipe = (recipeId) => {
    const nextRecipe = recipes.find((item) => item.id === recipeId)
    setForm((current) => ({
      ...current,
      recipeId,
      macerationDays: String(nextRecipe?.macerationDays ?? current.macerationDays),
      agingMonths: String(nextRecipe?.agingMonths ?? current.agingMonths),
    }))
  }

  const submit = async (event) => {
    event.preventDefault()
    setError('')

    if (!form.recipeId) {
      setError('Wybierz przepis, na podstawie którego robisz nastaw.')
      return
    }
    if (!form.startedAt) {
      setError('Podaj datę nastawu.')
      return
    }

    setBusy(true)
    try {
      await onSave({
        ...(form.id ? { id: form.id } : {}),
        recipeId: form.recipeId,
        startedAt: form.startedAt,
        macerationDays: Math.max(0, Math.round(toNum(form.macerationDays))),
        agingMonths: Math.max(0, Math.round(toNum(form.agingMonths))),
        note: form.note.trim(),
      })
    } catch (err) {
      setError(err?.message || 'Nie udało się zapisać nastawu. Spróbuj ponownie.')
    } finally {
      setBusy(false)
    }
  }

  const displayName = selectedRecipe?.name || batch?.name || 'Nowy nastaw'

  return (
    <Modal
      title={isEdit ? 'Edytuj nastaw' : 'Nowy nastaw'}
      subtitle={`${displayName} · pilnujemy maceracji i dojrzewania za Ciebie.`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Anuluj
          </button>
          <button type="submit" form="batch-form" className="btn btn-primary" disabled={busy}>
            <Icon name={busy ? 'clock' : 'check'} size={17} />
            {busy ? 'Zapisuję…' : isEdit ? 'Zapisz zmiany' : 'Dodaj nastaw'}
          </button>
        </>
      }
    >
      <form id="batch-form" onSubmit={submit} noValidate>
        <div className="form-section">
          <div className="field">
            <label htmlFor="batch-recipe">Przepis</label>
            <select
              id="batch-recipe"
              className="select"
              value={form.recipeId}
              onChange={(event) => changeRecipe(event.target.value)}
              disabled={isEdit || recipes.length === 0}
            >
              {recipes.length === 0 ? <option value="">Brak przepisów</option> : null}
              {recipes.map((item) => (
                <option key={item.id} value={item.id}>
                  {iconLabel(item.emoji)} {item.name}
                </option>
              ))}
            </select>
            {isEdit ? <p className="hint">Przepisu nie można zmienić po dodaniu nastawu.</p> : null}
          </div>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="batch-started">Data nastawu</label>
              <input
                id="batch-started"
                type="date"
                className="input"
                value={form.startedAt}
                max={today()}
                onChange={(event) => set({ startedAt: event.target.value })}
                autoFocus
              />
            </div>

            <div className="field">
              <label htmlFor="batch-maceration">Maceracja (dni)</label>
              <input
                id="batch-maceration"
                type="number"
                min="0"
                className="input"
                value={form.macerationDays}
                onChange={(event) => set({ macerationDays: event.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="batch-aging">Dojrzewanie (miesiące)</label>
              <input
                id="batch-aging"
                type="number"
                min="0"
                className="input"
                value={form.agingMonths}
                onChange={(event) => set({ agingMonths: event.target.value })}
              />
            </div>

            <div className="field">
              <label>Planowana gotowość</label>
              <div className="batch-preview">
                <Icon name="calendar" size={16} />
                <strong>{formatDate(preview.readyAt)}</strong>
              </div>
            </div>
          </div>

          <p className="hint">
            Łącznie {toNum(form.macerationDays) + toNum(form.agingMonths) * 30}{' '}
            {plural(
              toNum(form.macerationDays) + toNum(form.agingMonths) * 30,
              'dzień',
              'dni',
              'dni',
            )}{' '}
            od daty nastawu. Przypomnienie pojawi się przed końcem maceracji i przed datą
            gotowości.
          </p>

          <div className="field">
            <label htmlFor="batch-note">Notatka (opcjonalnie)</label>
            <textarea
              id="batch-note"
              className="textarea"
              rows={3}
              maxLength={600}
              value={form.note}
              onChange={(event) => set({ note: event.target.value })}
              placeholder="np. słoik 5 l, stoi w piwnicy za regałem…"
            />
          </div>

          {error ? <span className="error-text">{error}</span> : null}
        </div>
      </form>
    </Modal>
  )
}
