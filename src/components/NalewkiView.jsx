import { useMemo, useState } from 'react'
import Icon from './Icon'
import RecipeCard from './RecipeCard'
import { recipeLiquid, recipeTimeline } from '../lib/calc'
import { CATEGORIES } from '../lib/constants'
import { plural } from '../lib/utils'

function HeroArt() {
  return (
    <svg viewBox="0 0 360 360" role="img" aria-label="Ilustracja kieliszka z nalewką">
      <defs>
        <radialGradient id="hb-glow" cx="50%" cy="45%" r="50%">
          <stop offset="0%" stopColor="#f2b25c" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#f2b25c" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="hb-liquid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f9d79b" />
          <stop offset="100%" stopColor="#c26a22" />
        </linearGradient>
        <linearGradient id="hb-line" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffe3b0" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#dcae6c" stopOpacity="0.4" />
        </linearGradient>
      </defs>

      <circle cx="180" cy="172" r="150" fill="url(#hb-glow)" />
      <circle
        cx="180"
        cy="172"
        r="132"
        fill="none"
        stroke="#f2b25c"
        strokeOpacity="0.22"
        strokeWidth="1.5"
        strokeDasharray="3 10"
      />

      <circle cx="58" cy="112" r="5" fill="#f2b25c" opacity="0.5" />
      <circle cx="302" cy="86" r="8" fill="#d1596b" opacity="0.35" />
      <circle cx="320" cy="246" r="5" fill="#f2b25c" opacity="0.38" />
      <circle cx="44" cy="238" r="3.5" fill="#f2b25c" opacity="0.45" />

      <g stroke="url(#hb-line)" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M82 108H278L180 234Z" />
        <path d="M96 126H264L180 226Z" fill="url(#hb-liquid)" fillOpacity="0.95" stroke="none" />
        <ellipse cx="180" cy="126" rx="84" ry="7.5" fill="#ffe4b3" fillOpacity="0.75" stroke="none" />
        <path d="M180 234V292" stroke="#f2b25c" strokeOpacity="0.75" />
        <path d="M138 302c14 5 28 7 42 7s28-2 42-7" stroke="#f2b25c" strokeOpacity="0.75" />
        <path d="M104 117l32 34" stroke="#fff3d8" strokeOpacity="0.3" strokeWidth="4" />
      </g>

      <g>
        <path d="M268 84c4-15 14-24 27-27" stroke="#8d6a3e" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <circle cx="268" cy="96" r="13" fill="#c04a5a" />
        <circle cx="263" cy="91" r="4" fill="#e17d8b" opacity="0.7" />
      </g>
    </svg>
  )
}

export default function NalewkiView({
  recipes,
  canEdit,
  session,
  myBatches = [],
  onOpen,
  onEdit,
  onDelete,
  onToggleFavorite,
  onTrack,
  onLogin,
  onOpenBatches,
  onAdd,
}) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const [sort, setSort] = useState('newest')
  const [favoritesOnly, setFavoritesOnly] = useState(false)

  const readyCount = useMemo(
    () => recipes.filter((recipe) => recipeTimeline(recipe).done).length,
    [recipes],
  )
  const favoriteCount = useMemo(
    () => recipes.filter((recipe) => recipe.favorite).length,
    [recipes],
  )
  const myBatchCounts = useMemo(() => {
    const map = new Map()
    for (const batch of myBatches) {
      map.set(batch.recipeId, (map.get(batch.recipeId) || 0) + 1)
    }
    return map
  }, [myBatches])

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    let items = recipes.filter((recipe) => {
      if (favoritesOnly && !recipe.favorite) return false
      if (category !== 'all' && recipe.category !== category) return false
      if (!needle) return true
      return (
        recipe.name.toLowerCase().includes(needle) ||
        recipe.category.toLowerCase().includes(needle) ||
        recipe.ingredients.some((item) => item.name.toLowerCase().includes(needle))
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
        items.sort(
          (a, b) => recipeLiquid(b.ingredients).abv - recipeLiquid(a.ingredients).abv,
        )
        break
      default:
        items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    }
    return items
  }, [recipes, query, category, sort, favoritesOnly])

  const resetFilters = () => {
    setQuery('')
    setCategory('all')
    setFavoritesOnly(false)
    setSort('newest')
  }

  return (
    <div className="view">
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">
            <Icon name="spark" size={14} />
            Kolekcja domowych nalewek
          </p>
          <h1 className="hero-title">
            Nalewki, które
            <br />
            <em>dojrzewają z czasem</em>
          </h1>
          <p className="hero-lead">
            {session
              ? `Cześć, ${session.user.name}. Przeglądaj kolekcję, zaznaczaj własne nastawy i pilnuj terminów maceracji oraz dojrzewania — przypomnimy Ci o wszystkim.`
              : 'Przepisy, czasy maceracji i kalkulator mocy w jednym miejscu. Załóż darmowe konto, aby zaznaczać własne nastawy i dostawać przypomnienia o terminach.'}
          </p>

          <div className="hero-stats">
            <div className="stat">
              <span className="stat-value">{recipes.length}</span>
              <span className="stat-label">
                {plural(recipes.length, 'przepis', 'przepisy', 'przepisów')}
              </span>
            </div>
            <div className="stat-divider" aria-hidden="true" />
            <div className="stat">
              <span className="stat-value">{readyCount}</span>
              <span className="stat-label">
                {plural(readyCount, 'gotowa', 'gotowe', 'gotowych')}
              </span>
            </div>
            <div className="stat-divider" aria-hidden="true" />
            <div className="stat">
              <span className="stat-value">{favoriteCount}</span>
              <span className="stat-label">
                {plural(favoriteCount, 'ulubiona', 'ulubione', 'ulubionych')}
              </span>
            </div>
            {session ? (
              <>
                <div className="stat-divider" aria-hidden="true" />
                <div className="stat">
                  <span className="stat-value">{myBatches.length}</span>
                  <span className="stat-label">
                    {plural(myBatches.length, 'nastaw', 'nastawy', 'nastawów')}
                  </span>
                </div>
              </>
            ) : null}
          </div>

          <div className="hero-actions">
            {session ? (
              <button type="button" className="btn btn-primary" onClick={onOpenBatches}>
                <Icon name="clock" size={17} />
                Moje nastawy
              </button>
            ) : (
              <button type="button" className="btn btn-primary" onClick={onLogin}>
                <Icon name="user" size={17} />
                Załóż konto / Zaloguj się
              </button>
            )}
            {canEdit ? (
              <button type="button" className="btn btn-ghost" onClick={onAdd}>
                <Icon name="plus" size={17} />
                Dodaj przepis
              </button>
            ) : null}
          </div>
        </div>

        <div className="hero-art">
          <HeroArt />
        </div>
      </section>

      {recipes.length === 0 ? (
        <div className="empty">
          <span className="empty-icon">
            <Icon name="bottle" size={30} />
          </span>
          <h3>{canEdit ? 'Twój barek jest jeszcze pusty' : 'Barek jest jeszcze pusty'}</h3>
          <p>
            {canEdit
              ? 'Dodaj pierwszą nalewkę albo zaimportuj kopię zapasową z pliku JSON.'
              : 'Właściciel nie dodał jeszcze żadnych przepisów. Zajrzyj tu później.'}
          </p>
          {canEdit ? (
            <button type="button" className="btn btn-primary" onClick={onAdd}>
              <Icon name="plus" size={17} />
              Dodaj pierwszy przepis
            </button>
          ) : null}
        </div>
      ) : (
        <>
          <div className="list-head">
            <h2 className="list-title">Twoje przepisy</h2>
            <span className="list-count">
              {filtered.length} z {recipes.length}
            </span>
          </div>

          <div className="toolbar">
            <label className="search">
              <Icon name="search" size={17} />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Szukaj po nazwie lub składniku…"
                aria-label="Szukaj przepisów"
              />
            </label>

            <select
              className="select select-auto"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              aria-label="Filtruj po kategorii"
            >
              <option value="all">Wszystkie kategorie</option>
              {CATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>

            <select
              className="select select-auto"
              value={sort}
              onChange={(event) => setSort(event.target.value)}
              aria-label="Sortowanie przepisów"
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
              <p>Spróbuj innej frazy albo wyczyść filtry.</p>
              <button type="button" className="btn btn-ghost" onClick={resetFilters}>
                Wyczyść filtry
              </button>
            </div>
          ) : (
            <div className="recipe-grid">
              {filtered.map((recipe) => (
                <RecipeCard
                  key={recipe.id}
                  recipe={recipe}
                  canEdit={canEdit}
                  trackCount={myBatchCounts.get(recipe.id) || 0}
                  onOpen={() => onOpen(recipe)}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  onToggleFavorite={onToggleFavorite}
                  onTrack={onTrack}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
