import { useState } from 'react'
import Icon from './Icon'
import Modal from './Modal'
import Stars from './Stars'
import { mixStats } from '../lib/calc'
import { GLASSES } from '../lib/constants'
import { formatMl, formatPercent, toNum, uid } from '../lib/utils'

function blankIngredient() {
  return { id: uid('ing'), name: '', ml: '', abv: '' }
}

function blankDrink() {
  return {
    id: '',
    name: '',
    glass: 'Old Fashioned',
    ingredients: [blankIngredient()],
    instructions: '',
    rating: 0,
    favorite: false,
    createdAt: '',
  }
}

function toDraft(drink) {
  return {
    ...drink,
    glass: GLASSES.includes(drink.glass) ? drink.glass : 'Inne',
    ingredients: (drink.ingredients?.length ? drink.ingredients : [blankIngredient()]).map(
      (item) => ({
        ...item,
        ml: String(item.ml ?? ''),
        abv: item.abv ? String(item.abv) : '',
      }),
    ),
  }
}

export default function DrinkForm({ drink, onSave, onClose }) {
  const [form, setForm] = useState(() => (drink ? toDraft(drink) : blankDrink()))
  const [errors, setErrors] = useState({})
  const live = mixStats(form.ingredients)

  const set = (patch) => setForm((current) => ({ ...current, ...patch }))

  const setIngredient = (id, patch) =>
    setForm((current) => ({
      ...current,
      ingredients: current.ingredients.map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      ),
    }))

  const addIngredient = () =>
    setForm((current) => ({
      ...current,
      ingredients: [...current.ingredients, blankIngredient()],
    }))

  const removeIngredient = (id) =>
    setForm((current) => ({
      ...current,
      ingredients: current.ingredients.filter((item) => item.id !== id),
    }))

  const submit = (event) => {
    event.preventDefault()
    const nextErrors = {}

    if (!form.name.trim()) nextErrors.name = 'Podaj nazwę drinka.'

    const ingredients = form.ingredients
      .map((item) => ({
        ...item,
        name: item.name.trim(),
        ml: toNum(item.ml),
        abv: toNum(item.abv),
      }))
      .filter((item) => item.name && item.ml > 0)

    if (!ingredients.length) {
      nextErrors.ingredients = 'Dodaj przynajmniej jeden składnik z objętością większą od zera.'
    }

    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors)
      return
    }

    const now = new Date().toISOString()
    onSave({
      ...form,
      id: form.id || uid('drk'),
      name: form.name.trim(),
      ingredients,
      createdAt: form.createdAt || now,
      updatedAt: now,
    })
  }

  return (
    <Modal
      title={drink?.id ? 'Edytuj drink' : 'Nowy drink'}
      subtitle="Przepis zapisze się lokalnie w tej przeglądarce."
      size="lg"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Anuluj
          </button>
          <button type="submit" form="drink-form" className="btn btn-primary">
            <Icon name="check" size={17} />
            Zapisz drink
          </button>
        </>
      }
    >
      <form id="drink-form" onSubmit={submit} noValidate>
        <section className="form-section">
          <div className="form-grid">
            <div className="field full">
              <label htmlFor="drink-name">Nazwa drinka</label>
              <input
                id="drink-name"
                className="input"
                value={form.name}
                onChange={(event) => set({ name: event.target.value })}
                placeholder="np. Old Fashioned"
                autoFocus
              />
              {errors.name ? <span className="error-text">{errors.name}</span> : null}
            </div>

            <div className="field">
              <label htmlFor="drink-glass">Szkło</label>
              <select
                id="drink-glass"
                className="select"
                value={form.glass}
                onChange={(event) => set({ glass: event.target.value })}
              >
                {GLASSES.map((glass) => (
                  <option key={glass} value={glass}>
                    {glass}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>Ocena</label>
              <div className="rating-field">
                <Stars value={form.rating} onChange={(rating) => set({ rating })} size={22} />
                <span className="hint">{form.rating ? `${form.rating}/5` : 'Brak oceny'}</span>
              </div>
            </div>

            <div className="field full">
              <label>Ulubione</label>
              <button
                type="button"
                className={`toggle ${form.favorite ? 'on' : ''}`}
                onClick={() => set({ favorite: !form.favorite })}
                aria-pressed={form.favorite}
              >
                <span className="toggle-track" aria-hidden="true">
                  <span className="toggle-dot" />
                </span>
                {form.favorite ? 'W ulubionych' : 'Dodaj do ulubionych'}
              </button>
            </div>
          </div>
        </section>

        <section className="form-section">
          <div className="section-head">
            <h3 className="section-title">Składniki</h3>
            <span className="section-hint">objętość w ml i moc w %</span>
          </div>

          <div className="ingredients">
            <div className="ing-row ing-head drink-head" aria-hidden="true">
              <span>Składnik</span>
              <span>Objętość</span>
              <span>Moc</span>
              <span />
            </div>

            {form.ingredients.map((item) => (
              <div className="ing-row drink-row" key={item.id}>
                <input
                  className="input ing-name"
                  value={item.name}
                  onChange={(event) => setIngredient(item.id, { name: event.target.value })}
                  placeholder="np. Whisky"
                  aria-label="Nazwa składnika"
                />
                <input
                  className="input"
                  inputMode="decimal"
                  value={item.ml}
                  onChange={(event) => setIngredient(item.id, { ml: event.target.value })}
                  placeholder="ml"
                  aria-label={`Objętość: ${item.name || 'składnik'}`}
                />
                <input
                  className="input"
                  inputMode="decimal"
                  value={item.abv}
                  onChange={(event) => setIngredient(item.id, { abv: event.target.value })}
                  placeholder="%"
                  aria-label={`Moc: ${item.name || 'składnik'}`}
                />
                <button
                  type="button"
                  className="mini-btn danger"
                  onClick={() => removeIngredient(item.id)}
                  aria-label="Usuń składnik"
                  disabled={form.ingredients.length === 1}
                >
                  <Icon name="trash" size={16} />
                </button>
              </div>
            ))}
          </div>

          {errors.ingredients ? <span className="error-text">{errors.ingredients}</span> : null}

          <div className="ing-add-row">
            <button type="button" className="btn btn-ghost btn-sm" onClick={addIngredient}>
              <Icon name="plus" size={16} />
              Dodaj składnik
            </button>
            <span className="live-summary">
              Moc: <strong>{formatPercent(live.abv)}</strong>
              <span className="dot-sep">·</span>
              objętość <strong>{formatMl(live.volume)}</strong>
            </span>
          </div>
        </section>

        <section className="form-section">
          <div className="field">
            <label htmlFor="drink-instructions">Przygotowanie</label>
            <textarea
              id="drink-instructions"
              className="textarea"
              rows={5}
              value={form.instructions}
              onChange={(event) => set({ instructions: event.target.value })}
              placeholder="Opisz kolejność mieszania, lód, garnitur…"
            />
          </div>
        </section>
      </form>
    </Modal>
  )
}
