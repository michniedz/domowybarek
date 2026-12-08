import Icon from './Icon'
import Stars from './Stars'
import { mixStats } from '../lib/calc'
import { glassEmoji } from '../lib/constants'
import { formatDate, formatMl, formatPercent, plural } from '../lib/utils'

export default function DrinkCard({
  drink,
  canEdit,
  onOpen,
  onEdit,
  onDelete,
  onToggleFavorite,
}) {
  const stats = mixStats(drink.ingredients)
  const preview = drink.ingredients
    .map((item) => item.name)
    .filter(Boolean)
    .slice(0, 3)
    .join(' · ')

  const handleKeyDown = (event) => {
    if (event.target !== event.currentTarget) return
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onOpen()
    }
  }

  return (
    <article
      className="recipe-card drink-card"
      onClick={onOpen}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
      aria-label={`Otwórz drink: ${drink.name}`}
    >
      <div className="card-head">
        <span className="card-emoji" aria-hidden="true">
          {glassEmoji(drink.glass)}
        </span>
        {canEdit ? (
          <button
            type="button"
            className={`fav-btn ${drink.favorite ? 'active' : ''}`}
            onClick={(event) => {
              event.stopPropagation()
              onToggleFavorite(drink.id)
            }}
            aria-label={drink.favorite ? 'Usuń z ulubionych' : 'Dodaj do ulubionych'}
            aria-pressed={drink.favorite}
          >
            <Icon name="heart" size={18} />
          </button>
        ) : drink.favorite ? (
          <span className="fav-btn active static" title="Ulubione" aria-label="Ulubione">
            <Icon name="heart" size={18} />
          </span>
        ) : null}
      </div>

      <div className="card-main">
        <h3 className="card-title">{drink.name}</h3>
        <p className="card-cat">{drink.glass}</p>
        <div className="pill-row">
          <span className="pill amber">
            <Icon name="flask" size={13} />
            {formatPercent(stats.abv)}
          </span>
          <span className="pill">
            <Icon name="glass" size={13} />
            {formatMl(stats.volume)}
          </span>
          <span className="pill">
            {drink.ingredients.length}{' '}
            {plural(drink.ingredients.length, 'składnik', 'składniki', 'składników')}
          </span>
          {drink.rating > 0 ? <Stars value={drink.rating} readOnly size={13} /> : null}
        </div>
        {preview ? <p className="card-preview">{preview}</p> : null}
      </div>

      <div className="card-foot">
        <span className="card-date">
          <Icon name="clock" size={13} />
          {formatDate(drink.createdAt)}
        </span>
        {canEdit ? (
          <div className="mini-actions">
            <button
              type="button"
              className="mini-btn"
              onClick={(event) => {
                event.stopPropagation()
                onEdit(drink)
              }}
              aria-label={`Edytuj drink: ${drink.name}`}
            >
              <Icon name="edit" size={15} />
            </button>
            <button
              type="button"
              className="mini-btn danger"
              onClick={(event) => {
                event.stopPropagation()
                onDelete(drink)
              }}
              aria-label={`Usuń drink: ${drink.name}`}
            >
              <Icon name="trash" size={15} />
            </button>
          </div>
        ) : null}
      </div>
    </article>
  )
}
