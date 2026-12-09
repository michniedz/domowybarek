import { useState } from 'react'
import CustomIcon from './CustomIcon'
import Icon from './Icon'
import Modal from './Modal'
import Stars from './Stars'
import { recipeLiquid } from '../lib/calc'
import { CATEGORIES, CUSTOM_ICONS, EMOJIS, UNITS, defaultEmoji } from '../lib/constants'
import { customIconValue, isCustomIcon } from '../lib/icons'
import { formatMl, formatPercent, plural, toNum, uid } from '../lib/utils'

function blankIngredient() {
  return { id: uid('ing'), name: '', amount: '', unit: 'ml', abv: '' }
}

function blankRecipe() {
  return {
    id: '',
    name: '',
    category: CATEGORIES[0],
    emoji: defaultEmoji(CATEGORIES[0]),
    ingredients: [blankIngredient()],
    steps: '',
    macerationDays: '30',
    agingMonths: '3',
    startedAt: new Date().toISOString().slice(0, 10),
    rating: 0,
    favorite: false,
    createdAt: '',
  }
}

function toDraft(recipe) {
  return {
    ...recipe,
    macerationDays: String(recipe.macerationDays ?? ''),
    agingMonths: String(recipe.agingMonths ?? ''),
    startedAt: new Date(recipe.startedAt || Date.now()).toISOString().slice(0, 10),
    ingredients: (recipe.ingredients?.length ? recipe.ingredients : [blankIngredient()]).map(
      (item) => ({
        ...item,
        amount: String(item.amount ?? ''),
        abv: item.abv ? String(item.abv) : '',
      }),
    ),
  }
}

export default function RecipeForm({ recipe, onSave, onClose }) {
  const [form, setForm] = useState(() => (recipe ? toDraft(recipe) : blankRecipe()))
  const [errors, setErrors] = useState({})
  const live = recipeLiquid(form.ingredients)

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

  const changeCategory = (category) =>
    setForm((current) => ({
      ...current,
      category,
      emoji:
        current.emoji === defaultEmoji(current.category) ? defaultEmoji(category) : current.emoji,
    }))

  const submit = (event) => {
    event.preventDefault()
    const nextErrors = {}

    if (!form.name.trim()) nextErrors.name = 'Podaj nazwę przepisu.'

    const ingredients = form.ingredients
      .map((item) => ({
        ...item,
        name: item.name.trim(),
        amount: toNum(item.amount),
        abv: item.unit === 'ml' ? toNum(item.abv) : 0,
      }))
      .filter((item) => item.name && item.amount > 0)

    if (!ingredients.length) {
      nextErrors.ingredients = 'Dodaj przynajmniej jeden składnik z ilością większą od zera.'
    }

    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors)
      return
    }

    const now = new Date().toISOString()
    onSave({
      ...form,
      id: form.id || uid('rec'),
      name: form.name.trim(),
      ingredients,
      macerationDays: Math.max(0, Math.round(toNum(form.macerationDays))),
      agingMonths: Math.max(0, Math.round(toNum(form.agingMonths))),
      startedAt: form.startedAt || now.slice(0, 10),
      createdAt: form.createdAt || now,
      updatedAt: now,
    })
  }

  return (
    <Modal
      title={recipe?.id ? 'Edytuj przepis' : 'Nowy przepis'}
      subtitle="Przepis zapisze się lokalnie w tej przeglądarce."
      size="lg"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Anuluj
          </button>
          <button type="submit" form="recipe-form" className="btn btn-primary">
            <Icon name="check" size={17} />
            Zapisz przepis
          </button>
        </>
      }
    >
      <form id="recipe-form" onSubmit={submit} noValidate>
        <section className="form-section">
          <div className="form-grid">
            <div className="field full">
              <label htmlFor="recipe-name">Nazwa przepisu</label>
              <input
                id="recipe-name"
                className="input"
                value={form.name}
                onChange={(event) => set({ name: event.target.value })}
                placeholder="np. Wiśniówka klasyczna"
                autoFocus
              />
              {errors.name ? <span className="error-text">{errors.name}</span> : null}
            </div>

            <div className="field">
              <label htmlFor="recipe-category">Kategoria</label>
              <select
                id="recipe-category"
                className="select"
                value={form.category}
                onChange={(event) => changeCategory(event.target.value)}
              >
                {CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="recipe-started">Data rozpoczęcia</label>
              <input
                id="recipe-started"
                type="date"
                className="input"
                value={form.startedAt}
                onChange={(event) => set({ startedAt: event.target.value })}
              />
            </div>

            <div className="field full">
              <label>Ikona przepisu</label>
              <div className="icon-picker">
                <div className="icon-picker-group">
                  <span className="icon-picker-label">Owoce i kolory</span>
                  <div className="emoji-row">
                    {CUSTOM_ICONS.map((icon) => {
                      const value = customIconValue(icon.id)
                      return (
                        <button
                          key={icon.id}
                          type="button"
                          className={`emoji-btn ${form.emoji === value ? 'active' : ''}`}
                          onClick={() => set({ emoji: value })}
                          title={icon.label}
                          aria-label={`Wybierz ikonę: ${icon.label}`}
                        >
                          <CustomIcon name={icon.id} />
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="icon-picker-group">
                  <span className="icon-picker-label">Emoji</span>
                  <div className="emoji-row">
                    {EMOJIS.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        className={`emoji-btn ${form.emoji === emoji ? 'active' : ''}`}
                        onClick={() => set({ emoji })}
                        aria-label={`Wybierz ikonę ${emoji}`}
                      >
                        {emoji}
                      </button>
                    ))}
                    <input
                      className="input emoji-custom"
                      value={isCustomIcon(form.emoji) ? '' : form.emoji}
                      onChange={(event) => set({ emoji: event.target.value.slice(0, 4) })}
                      aria-label="Własne emoji"
                      placeholder="Inne"
                      maxLength={4}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="field">
              <label>Ocena</label>
              <div className="rating-field">
                <Stars value={form.rating} onChange={(rating) => set({ rating })} size={22} />
                <span className="hint">{form.rating ? `${form.rating}/5` : 'Brak oceny'}</span>
              </div>
            </div>

            <div className="field">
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
            <span className="section-hint">moc liczymy tylko ze składników w ml</span>
          </div>

          <div className="ingredients">
            <div className="ing-row ing-head" aria-hidden="true">
              <span>Składnik</span>
              <span>Ilość</span>
              <span>Jednostka</span>
              <span>Moc</span>
              <span />
            </div>

            {form.ingredients.map((item) => (
              <div className="ing-row" key={item.id}>
                <input
                  className="input ing-name"
                  value={item.name}
                  onChange={(event) => setIngredient(item.id, { name: event.target.value })}
                  placeholder="np. Spirytus 95%"
                  aria-label="Nazwa składnika"
                />
                <input
                  className="input"
                  inputMode="decimal"
                  value={item.amount}
                  onChange={(event) => setIngredient(item.id, { amount: event.target.value })}
                  placeholder="500"
                  aria-label={`Ilość: ${item.name || 'składnik'}`}
                />
                <select
                  className="select"
                  value={item.unit}
                  onChange={(event) =>
                    setIngredient(item.id, {
                      unit: event.target.value,
                      ...(event.target.value === 'ml' ? {} : { abv: '' }),
                    })
                  }
                  aria-label={`Jednostka: ${item.name || 'składnik'}`}
                >
                  {UNITS.map((unit) => (
                    <option key={unit} value={unit}>
                      {unit}
                    </option>
                  ))}
                </select>
                <input
                  className="input"
                  inputMode="decimal"
                  value={item.abv}
                  onChange={(event) => setIngredient(item.id, { abv: event.target.value })}
                  placeholder="0"
                  aria-label={`Moc procentowa: ${item.name || 'składnik'}`}
                  disabled={item.unit !== 'ml'}
                  title={item.unit === 'ml' ? 'Moc składnika w procentach' : 'Moc liczymy tylko dla ml'}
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
              Szacowana moc: <strong>{formatPercent(live.abv)}</strong>
              <span className="dot-sep">·</span>
              objętość <strong>{formatMl(live.liquid)}</strong>
            </span>
          </div>
        </section>

        <section className="form-section">
          <div className="section-head">
            <h3 className="section-title">Czas</h3>
            <span className="section-hint">
              {toNum(form.macerationDays) + toNum(form.agingMonths) * 30}{' '}
              {plural(
                toNum(form.macerationDays) + toNum(form.agingMonths) * 30,
                'dzień',
                'dni',
                'dni',
              )}{' '}
              łącznie
            </span>
          </div>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="recipe-maceration">Maceracja (dni)</label>
              <input
                id="recipe-maceration"
                type="number"
                min="0"
                className="input"
                value={form.macerationDays}
                onChange={(event) => set({ macerationDays: event.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="recipe-aging">Dojrzewanie (miesiące)</label>
              <input
                id="recipe-aging"
                type="number"
                min="0"
                className="input"
                value={form.agingMonths}
                onChange={(event) => set({ agingMonths: event.target.value })}
              />
            </div>
          </div>
          <p className="hint">
            Na podstawie daty rozpoczęcia policzymy, kiedy nalewka będzie gotowa do degustacji.
          </p>
        </section>

        <section className="form-section">
          <div className="field">
            <label htmlFor="recipe-steps">Sposób przygotowania</label>
            <textarea
              id="recipe-steps"
              className="textarea"
              rows={6}
              value={form.steps}
              onChange={(event) => set({ steps: event.target.value })}
              placeholder="Opisz kolejne kroki, proporcje i własne uwagi…"
            />
          </div>
        </section>
      </form>
    </Modal>
  )
}
