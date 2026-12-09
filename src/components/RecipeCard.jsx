import Icon from './Icon'
import RecipeIcon from './RecipeIcon'
import Stars from './Stars'
import { PHASE_LABELS, recipeLiquid, recipeTimeline } from '../lib/calc'
import { formatDate, formatMl, formatPercent, plural } from '../lib/utils'

export default function RecipeCard({
  recipe,
  canEdit,
  trackCount = 0,
  onOpen,
  onEdit,
  onDelete,
  onToggleFavorite,
  onTrack,
}) {
  const stats = recipeLiquid(recipe.ingredients)
  const time = recipeTimeline(recipe)

  const statusLabel = time.done ? 'Gotowe' : PHASE_LABELS[time.phase]
  const statusMeta = time.done
    ? time.daysSinceReady > 0
      ? `${time.daysSinceReady} ${plural(time.daysSinceReady, 'dzień', 'dni', 'dni')} temu`
      : 'do degustacji'
    : `jeszcze ${time.daysLeft} ${plural(time.daysLeft, 'dzień', 'dni', 'dni')}`

  const handleKeyDown = (event) => {
    if (event.target !== event.currentTarget) return
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onOpen()
    }
  }

  return (
    <article
      className="recipe-card"
      onClick={onOpen}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
      aria-label={`Otwórz przepis: ${recipe.name}`}
    >
      <div className="card-head">
        <span className="card-emoji" aria-hidden="true">
          <RecipeIcon value={recipe.emoji} />
        </span>
        {canEdit ? (
          <button
            type="button"
            className={`fav-btn ${recipe.favorite ? 'active' : ''}`}
            onClick={(event) => {
              event.stopPropagation()
              onToggleFavorite(recipe.id)
            }}
            aria-label={recipe.favorite ? 'Usuń z ulubionych' : 'Dodaj do ulubionych'}
            aria-pressed={recipe.favorite}
          >
            <Icon name="heart" size={18} />
          </button>
        ) : recipe.favorite ? (
          <span className="fav-btn active static" title="Ulubione" aria-label="Ulubione">
            <Icon name="heart" size={18} />
          </span>
        ) : null}
      </div>

      <div className="card-main">
        <h3 className="card-title">{recipe.name}</h3>
        <p className="card-cat">{recipe.category}</p>
        <div className="pill-row">
          <span className="pill amber">
            <Icon name="flask" size={13} />
            {formatPercent(stats.abv)}
          </span>
          <span className="pill">
            <Icon name="glass" size={13} />
            {formatMl(stats.liquid)}
          </span>
          {trackCount > 0 ? (
            <span className="pill amber">
              <Icon name="clock" size={13} />
              {trackCount} {plural(trackCount, 'nastaw', 'nastawy', 'nastawów')}
            </span>
          ) : null}
          {recipe.rating > 0 ? <Stars value={recipe.rating} readOnly size={13} /> : null}
        </div>
      </div>

      <div className="status-block">
        <div className="status-line">
          <span className={`status-label ${time.done ? 'done' : ''}`}>
            <span className="status-dot" />
            {statusLabel}
          </span>
          <span>{statusMeta}</span>
        </div>
        <div className={`progress ${time.done ? 'done' : ''}`}>
          <span style={{ width: `${time.progress}%` }} />
        </div>
      </div>

      <div className="card-foot">
        <span className="card-date">
          <Icon name="clock" size={13} />
          {formatDate(recipe.startedAt)}
        </span>
        {canEdit || onTrack ? (
          <div className="mini-actions">
            {onTrack ? (
              <button
                type="button"
                className="mini-btn"
                onClick={(event) => {
                  event.stopPropagation()
                  onTrack(recipe)
                }}
                aria-label={`Zaznacz mój nastaw: ${recipe.name}`}
                title="Zaznacz mój nastaw"
              >
                <Icon name="clock" size={15} />
              </button>
            ) : null}
            {canEdit ? (
              <button
                type="button"
                className="mini-btn"
                onClick={(event) => {
                  event.stopPropagation()
                  onEdit(recipe)
                }}
                aria-label={`Edytuj przepis: ${recipe.name}`}
              >
                <Icon name="edit" size={15} />
              </button>
            ) : null}
            {canEdit ? (
              <button
                type="button"
                className="mini-btn danger"
                onClick={(event) => {
                  event.stopPropagation()
                  onDelete(recipe)
                }}
                aria-label={`Usuń przepis: ${recipe.name}`}
              >
                <Icon name="trash" size={15} />
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </article>
  )
}
