import Icon from './Icon'
import Modal from './Modal'
import RecipeIcon from './RecipeIcon'
import Stars from './Stars'
import { PHASE_LABELS, recipeLiquid, recipeTimeline } from '../lib/calc'
import { batchTimeline } from '../lib/reminders'
import {
  formatAmount,
  formatDate,
  formatMl,
  formatPercent,
  plural,
  toNum,
} from '../lib/utils'

export default function RecipeDetail({
  recipe,
  canEdit,
  userBatches = [],
  onClose,
  onEdit,
  onDelete,
  onToggleFavorite,
  onTrack,
  onEditBatch,
  onLogin,
}) {
  const stats = recipeLiquid(recipe.ingredients)
  const time = recipeTimeline(recipe)

  const readyText = time.done
    ? time.daysSinceReady > 0
      ? `Gotowe od ${time.daysSinceReady} ${plural(time.daysSinceReady, 'dnia', 'dni', 'dni')}`
      : 'Gotowe do degustacji'
    : `Gotowe za ${time.daysLeft} ${plural(time.daysLeft, 'dzień', 'dni', 'dni')}`

  return (
    <Modal
      title={recipe.name}
      subtitle={`${recipe.category} · dodano ${formatDate(recipe.createdAt)}`}
      size="lg"
      onClose={onClose}
      footer={
        <>
          {canEdit ? (
            <button
              type="button"
              className="btn btn-ghost btn-danger"
              onClick={() => onDelete(recipe)}
            >
              <Icon name="trash" size={16} />
              Usuń
            </button>
          ) : null}
          <span className="foot-spacer" />
          {onTrack ? (
            <button type="button" className="btn btn-ghost" onClick={() => onTrack(recipe)}>
              <Icon name="clock" size={16} />
              {userBatches.length > 0 ? 'Dodaj kolejny nastaw' : 'Dodaj nastaw'}
            </button>
          ) : null}
          {onLogin ? (
            <button type="button" className="btn btn-ghost" onClick={onLogin}>
              <Icon name="user" size={16} />
              Zaloguj się, aby śledzić
            </button>
          ) : null}
          <button type="button" className="btn btn-ghost" onClick={() => window.print()}>
            <Icon name="print" size={16} />
            Drukuj
          </button>
          {canEdit ? (
            <button
              type="button"
              className={`btn btn-ghost ${recipe.favorite ? 'is-fav' : ''}`}
              onClick={() => onToggleFavorite(recipe.id)}
              aria-pressed={recipe.favorite}
            >
              <Icon name="heart" size={16} />
              {recipe.favorite ? 'Ulubione' : 'Do ulubionych'}
            </button>
          ) : null}
          {canEdit ? (
            <button type="button" className="btn btn-primary" onClick={() => onEdit(recipe)}>
              <Icon name="edit" size={16} />
              Edytuj
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={onClose}>
              Zamknij
            </button>
          )}
        </>
      }
    >
      <div className="detail-hero">
        <span className="detail-emoji" aria-hidden="true">
          <RecipeIcon value={recipe.emoji} />
        </span>
        <div className="pill-row">
          <span className="pill amber">
            <Icon name="flask" size={14} />
            {formatPercent(stats.abv)} mocy
          </span>
          <span className="pill">
            <Icon name="glass" size={14} />
            {formatMl(stats.liquid)}
          </span>
          <span className="pill">
            <Icon name="bottle" size={14} />
            {recipe.ingredients.length}{' '}
            {plural(recipe.ingredients.length, 'składnik', 'składniki', 'składników')}
          </span>
          {recipe.rating > 0 ? <Stars value={recipe.rating} readOnly size={15} /> : null}
        </div>
      </div>

      <div className={`timeline-panel ${time.done ? 'done' : ''}`}>
        <div className="timeline-top">
          <span className={`status-label ${time.done ? 'done' : ''}`}>
            <span className="status-dot" />
            {PHASE_LABELS[time.phase]}
          </span>
          <span className="timeline-ready">{readyText}</span>
        </div>
        <div className={`progress ${time.done ? 'done' : ''}`}>
          <span style={{ width: `${time.progress}%` }} />
        </div>
        <div className="timeline-dates">
          <span>Start: {formatDate(recipe.startedAt)}</span>
          <span>Koniec: {formatDate(time.readyAt)}</span>
        </div>
      </div>

      {userBatches.length > 0 ? (
        <section className="my-batches-panel">
          <div className="my-batches-head">
            <h3 className="detail-section-title">Twoje nastawy</h3>
            {onTrack ? (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onTrack(recipe)}
              >
                <Icon name="plus" size={15} />
                Dodaj kolejny
              </button>
            ) : null}
          </div>
          <ul className="my-batches-list">
            {userBatches.map((batch) => {
              const batchTime = batchTimeline(batch)
              return (
                <li key={batch.id}>
                  <span className="reminder-emoji" aria-hidden="true">
                    <RecipeIcon value={batch.emoji || recipe.emoji} />
                  </span>
                  <div className="my-batch-copy">
                    <strong>
                      Nastaw {formatDate(batch.startedAt)}
                      <span className={`status-label ${batchTime.done ? 'done' : ''}`}>
                        <span className="status-dot" />
                        {PHASE_LABELS[batchTime.phase]}
                      </span>
                    </strong>
                    <span className="hint">
                      {batchTime.done
                        ? 'Gotowe do degustacji'
                        : `Gotowe za ${batchTime.daysLeft} ${plural(batchTime.daysLeft, 'dzień', 'dni', 'dni')} · ${formatDate(batchTime.readyAt)}`}
                      {batch.note ? ` · ${batch.note}` : ''}
                    </span>
                  </div>
                  {onEditBatch ? (
                    <button
                      type="button"
                      className="mini-btn"
                      onClick={() => onEditBatch(batch)}
                      aria-label="Edytuj ten nastaw"
                    >
                      <Icon name="edit" size={15} />
                    </button>
                  ) : null}
                </li>
              )
            })}
          </ul>
        </section>
      ) : null}

      {onLogin ? (
        <div className="lock-hint track-hint">
          <Icon name="lock" size={16} />
          <span>
            Chcesz pilnować terminu tej nalewki? Załóż darmowe konto i zaznacz własną datę
            nastawu — przypomnimy Ci o maceracji i dojrzewaniu.
          </span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onLogin}>
            Zaloguj się
          </button>
        </div>
      ) : null}

      <h3 className="detail-section-title">Składniki</h3>
      <div className="table-wrap">
        <table className="ing-table">
          <thead>
            <tr>
              <th>Składnik</th>
              <th className="num">Ilość</th>
              <th className="num">Moc</th>
              <th className="num">Alkohol</th>
            </tr>
          </thead>
          <tbody>
            {recipe.ingredients.map((item) => {
              const pure = item.unit === 'ml' ? (toNum(item.amount) * toNum(item.abv)) / 100 : 0
              return (
                <tr key={item.id}>
                  <td>{item.name}</td>
                  <td className="num">{formatAmount(item.amount, item.unit)}</td>
                  <td className="num">
                    {item.unit === 'ml' && toNum(item.abv) > 0 ? formatPercent(item.abv) : '—'}
                  </td>
                  <td className="num">{pure > 0 ? formatMl(pure) : '—'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <h3 className="detail-section-title">Przygotowanie</h3>
      <p className="detail-steps">{recipe.steps || 'Brak opisu przygotowania.'}</p>

      <p className="detail-note">
        Moc jest szacowana na podstawie składników podanych w mililitrach — składniki w gramach i
        sztukach nie zmieniają objętości.
      </p>
    </Modal>
  )
}
