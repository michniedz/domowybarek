import { useMemo, useState } from 'react'
import DrinkCard from './DrinkCard'
import Icon from './Icon'
import PageIntro from './PageIntro'
import { mixStats } from '../lib/calc'
import { plural } from '../lib/utils'

export default function DrinkiView({
  drinks,
  canEdit,
  onOpen,
  onEdit,
  onDelete,
  onToggleFavorite,
  onAdd,
}) {
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('newest')
  const [favoritesOnly, setFavoritesOnly] = useState(false)

  const favoriteCount = useMemo(
    () => drinks.filter((drink) => drink.favorite).length,
    [drinks],
  )

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    let items = drinks.filter((drink) => {
      if (favoritesOnly && !drink.favorite) return false
      if (!needle) return true
      return (
        drink.name.toLowerCase().includes(needle) ||
        drink.glass.toLowerCase().includes(needle) ||
        drink.ingredients.some((item) => item.name.toLowerCase().includes(needle))
      )
    })

    items = [...items]
    switch (sort) {
      case 'name':
        items.sort((a, b) => a.name.localeCompare(b.name, 'pl'))
        break
      case 'rating':
        items.sort(
          (a, b) => (b.rating || 0) - (a.rating || 0) || a.name.localeCompare(b.name, 'pl'),
        )
        break
      case 'abv':
        items.sort((a, b) => mixStats(b.ingredients).abv - mixStats(a.ingredients).abv)
        break
      default:
        items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    }
    return items
  }, [drinks, query, sort, favoritesOnly])

  return (
    <div className="view">
      <PageIntro
        eyebrow="Twój repertuar"
        title="Drinki i mieszanki"
        lead="Zapisane przepisy na drinki z automatycznie policzoną mocą i objętością. Możesz też zapisać wynik z kalkulatora jednym kliknięciem."
      />

      {drinks.length === 0 ? (
        <div className="empty">
          <span className="empty-icon">
            <Icon name="glass" size={30} />
          </span>
          <h3>{canEdit ? 'Nie masz jeszcze żadnego drinka' : 'Baza drinków jest jeszcze pusta'}</h3>
          <p>
            {canEdit
              ? 'Dodaj pierwszy przepis albo zbuduj mieszankę w kalkulatorze i zapisz ją tutaj.'
              : 'Właściciel nie dodał jeszcze żadnych drinków. Zajrzyj tu później.'}
          </p>
          {canEdit ? (
            <button type="button" className="btn btn-primary" onClick={onAdd}>
              <Icon name="plus" size={17} />
              Dodaj pierwszy drink
            </button>
          ) : null}
        </div>
      ) : (
        <>
          <div className="list-head">
            <h2 className="list-title">Twoje drinki</h2>
            <span className="list-count">
              {drinks.length} {plural(drinks.length, 'przepis', 'przepisy', 'przepisów')}
              {favoriteCount > 0
                ? ` · ${favoriteCount} ${plural(favoriteCount, 'ulubiony', 'ulubione', 'ulubionych')}`
                : ''}
            </span>
          </div>

          <div className="toolbar">
            <label className="search">
              <Icon name="search" size={17} />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Szukaj drinka lub składnika…"
                aria-label="Szukaj drinków"
              />
            </label>

            <select
              className="select select-auto"
              value={sort}
              onChange={(event) => setSort(event.target.value)}
              aria-label="Sortowanie drinków"
            >
              <option value="newest">Najnowsze</option>
              <option value="name">Nazwa A–Z</option>
              <option value="rating">Najwyżej oceniane</option>
              <option value="abv">Najmocniejsze</option>
            </select>

            <button
              type="button"
              className={`chip ${favoritesOnly ? 'active' : ''}`}
              onClick={() => setFavoritesOnly((value) => !value)}
              aria-pressed={favoritesOnly}
            >
              <Icon name="heart" size={15} />
              Ulubione
            </button>
          </div>

          {filtered.length === 0 ? (
            <div className="empty">
              <span className="empty-icon">
                <Icon name="search" size={28} />
              </span>
              <h3>Nic nie znaleziono</h3>
              <p>Spróbuj innej frazy albo wyłącz filtr ulubionych.</p>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  setQuery('')
                  setFavoritesOnly(false)
                }}
              >
                Wyczyść filtry
              </button>
            </div>
          ) : (
            <div className="recipe-grid">
              {filtered.map((drink) => (
                <DrinkCard
                  key={drink.id}
                  drink={drink}
                  canEdit={canEdit}
                  onOpen={() => onOpen(drink)}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  onToggleFavorite={onToggleFavorite}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
