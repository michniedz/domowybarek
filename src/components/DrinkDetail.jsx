import Icon from './Icon'
import Modal from './Modal'
import Stars from './Stars'
import { glassEmoji } from '../lib/constants'
import { mixStats } from '../lib/calc'
import { formatDate, formatMl, formatPercent, toNum } from '../lib/utils'

export default function DrinkDetail({
  drink,
  canEdit,
  onClose,
  onEdit,
  onDelete,
  onToggleFavorite,
}) {
  const stats = mixStats(drink.ingredients)
  const portions = Math.round((stats.standardDrinks || 0) * 10) / 10

  return (
    <Modal
      title={drink.name}
      subtitle={`${drink.glass} · dodano ${formatDate(drink.createdAt)}`}
      size="lg"
      onClose={onClose}
      footer={
        <>
          {canEdit ? (
            <button
              type="button"
              className="btn btn-ghost btn-danger"
              onClick={() => onDelete(drink)}
            >
              <Icon name="trash" size={16} />
              Usuń
            </button>
          ) : null}
          <span className="foot-spacer" />
          <button type="button" className="btn btn-ghost" onClick={() => window.print()}>
            <Icon name="print" size={16} />
            Drukuj
          </button>
          {canEdit ? (
            <button
              type="button"
              className={`btn btn-ghost ${drink.favorite ? 'is-fav' : ''}`}
              onClick={() => onToggleFavorite(drink.id)}
              aria-pressed={drink.favorite}
            >
              <Icon name="heart" size={16} />
              {drink.favorite ? 'Ulubione' : 'Do ulubionych'}
            </button>
          ) : null}
          {canEdit ? (
            <button type="button" className="btn btn-primary" onClick={() => onEdit(drink)}>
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
          {glassEmoji(drink.glass)}
        </span>
        <div className="pill-row">
          <span className="pill amber">
            <Icon name="flask" size={14} />
            {formatPercent(stats.abv)} mocy
          </span>
          <span className="pill">
            <Icon name="glass" size={14} />
            {formatMl(stats.volume)}
          </span>
          <span className="pill">
            <Icon name="spark" size={14} />
            {portions.toLocaleString('pl-PL', { maximumFractionDigits: 1 })} porcji standardowych
          </span>
          {drink.rating > 0 ? <Stars value={drink.rating} readOnly size={15} /> : null}
        </div>
      </div>

      <h3 className="detail-section-title">Składniki</h3>
      <div className="table-wrap">
        <table className="ing-table">
          <thead>
            <tr>
              <th>Składnik</th>
              <th className="num">Objętość</th>
              <th className="num">Moc</th>
              <th className="num">Alkohol</th>
            </tr>
          </thead>
          <tbody>
            {drink.ingredients.map((item) => {
              const pure = (toNum(item.ml) * toNum(item.abv)) / 100
              return (
                <tr key={item.id}>
                  <td>{item.name}</td>
                  <td className="num">{formatMl(item.ml)}</td>
                  <td className="num">{toNum(item.abv) > 0 ? formatPercent(item.abv) : '—'}</td>
                  <td className="num">{pure > 0 ? formatMl(pure) : '—'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <h3 className="detail-section-title">Przygotowanie</h3>
      <p className="detail-steps">{drink.instructions || 'Brak opisu przygotowania.'}</p>
    </Modal>
  )
}
