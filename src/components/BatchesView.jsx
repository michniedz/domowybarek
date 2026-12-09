import { useMemo, useState } from 'react'
import Icon from './Icon'
import PageIntro from './PageIntro'
import RecipeIcon from './RecipeIcon'
import { PHASE_LABELS } from '../lib/calc'
import {
  batchTimeline,
  notificationPermission,
  notificationsSupported,
  requestNotificationPermission,
} from '../lib/reminders'
import { formatDate, plural } from '../lib/utils'

function BatchCard({ batch, recipeExists, onEdit, onDelete, onOpenRecipe }) {
  const time = batchTimeline(batch)
  const readyText = time.done
    ? time.daysSinceReady > 0
      ? `Gotowe od ${time.daysSinceReady} ${plural(time.daysSinceReady, 'dnia', 'dni', 'dni')}`
      : 'Gotowe do degustacji'
    : `Gotowe za ${time.daysLeft} ${plural(time.daysLeft, 'dzień', 'dni', 'dni')}`

  return (
    <article className="batch-card">
      <div className="batch-card-head">
        <span className="card-emoji" aria-hidden="true">
          <RecipeIcon value={batch.emoji} />
        </span>
        <div className="batch-card-title">
          <h3>{batch.name}</h3>
          <span className="batch-start">
            <Icon name="calendar" size={13} />
            Nastaw: {formatDate(batch.startedAt)}
          </span>
        </div>
        <span className={`status-label ${time.done ? 'done' : ''}`}>
          <span className="status-dot" />
          {PHASE_LABELS[time.phase]}
        </span>
      </div>

      <div className="status-block">
        <div className="status-line">
          <span>{readyText}</span>
          <span>{formatDate(time.readyAt)}</span>
        </div>
        <div className={`progress ${time.done ? 'done' : ''}`}>
          <span style={{ width: `${time.progress}%` }} />
        </div>
      </div>

      {batch.note ? <p className="batch-note">{batch.note}</p> : null}

      <div className="batch-card-foot">
        <span className="section-hint">
          {time.done
            ? 'Termin minął — czas na degustację'
            : `Maceracja: ${batch.macerationDays} dni · dojrzewanie: ${batch.agingMonths} mies.`}
        </span>
        <div className="mini-actions">
          {recipeExists ? (
            <button
              type="button"
              className="mini-btn"
              onClick={() => onOpenRecipe(batch.recipeId)}
              aria-label={`Otwórz przepis: ${batch.name}`}
              title="Otwórz przepis"
            >
              <Icon name="bottle" size={15} />
            </button>
          ) : null}
          <button
            type="button"
            className="mini-btn"
            onClick={() => onEdit(batch)}
            aria-label={`Edytuj nastaw: ${batch.name}`}
            title="Edytuj nastaw"
          >
            <Icon name="edit" size={15} />
          </button>
          <button
            type="button"
            className="mini-btn danger"
            onClick={() => onDelete(batch)}
            aria-label={`Usuń nastaw: ${batch.name}`}
            title="Usuń nastaw"
          >
            <Icon name="trash" size={15} />
          </button>
        </div>
      </div>
    </article>
  )
}

export default function BatchesView({
  batches,
  recipes,
  reminders,
  onAdd,
  onEdit,
  onDelete,
  onOpenRecipe,
  onNotify,
}) {
  const [permission, setPermission] = useState(() => notificationPermission())

  const counts = useMemo(() => {
    const result = { maceracja: 0, dojrzewanie: 0, gotowe: 0 }
    for (const batch of batches) {
      const time = batchTimeline(batch)
      if (time.phase === 'maceracja') result.maceracja += 1
      else if (time.phase === 'dojrzewanie') result.dojrzewanie += 1
      else result.gotowe += 1
    }
    return result
  }, [batches])

  const recipeIds = useMemo(() => new Set(recipes.map((item) => item.id)), [recipes])

  const enableNotifications = async () => {
    const next = await requestNotificationPermission()
    setPermission(next)
    if (next === 'granted') {
      onNotify('Powiadomienia są włączone — przypomnimy o terminach', 'success')
    } else if (next === 'denied') {
      onNotify('Powiadomienia zostały zablokowane w przeglądarce', 'danger')
    }
  }

  const supported = notificationsSupported()

  return (
    <div className="view">
      <PageIntro
        eyebrow="Twój piwniczny dziennik"
        title="Moje nastawy"
        lead="Zaznacz, kiedy nastawiłeś nalewkę, a aplikacja przypomni Ci o końcu maceracji i dacie dojrzewania. Możesz prowadzić kilka nastawów jednocześnie."
      />

      <div className="batch-toolbar">
        <div className="batch-stats">
          <span className="pill amber">
            <Icon name="clock" size={14} />
            Maceracja: {counts.maceracja}
          </span>
          <span className="pill">
            <Icon name="bottle" size={14} />
            Dojrzewanie: {counts.dojrzewanie}
          </span>
          <span className="pill">
            <Icon name="check" size={14} />
            Gotowe: {counts.gotowe}
          </span>
        </div>
        <button type="button" className="btn btn-primary" onClick={onAdd}>
          <Icon name="plus" size={17} />
          Nowy nastaw
        </button>
      </div>

      {reminders.length > 0 ? (
        <section className="reminder-panel" aria-label="Przypomnienia o nastawach">
          <div className="reminder-panel-head">
            <Icon name="bell" size={18} />
            <strong>Wymaga uwagi</strong>
            <span>
              {reminders.length} {plural(reminders.length, 'przypomnienie', 'przypomnienia', 'przypomnień')}
            </span>
          </div>
          <ul>
            {reminders.map((reminder) => (
              <li key={`${reminder.batch.id}-${reminder.kind}`} className={reminder.urgent ? 'urgent' : ''}>
                <span className="reminder-emoji" aria-hidden="true">
                  <RecipeIcon value={reminder.batch.emoji} />
                </span>
                <div>
                  <strong>{reminder.batch.name}</strong>
                  <p>{reminder.text}</p>
                </div>
                <button
                  type="button"
                  className="mini-btn"
                  onClick={() => onEdit(reminder.batch)}
                  aria-label={`Edytuj nastaw: ${reminder.batch.name}`}
                >
                  <Icon name="edit" size={15} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {supported && permission !== 'granted' ? (
        <div className="notify-card">
          <div className="notify-card-copy">
            <span className="notify-card-icon">
              <Icon name="bell" size={19} />
            </span>
            <div>
              <strong>Włącz powiadomienia w przeglądarce</strong>
              <p>
                Gdy aplikacja będzie otwarta w tle, pokażemy systemowe przypomnienie o zbliżającym
                się terminie. Na telefonie najlepiej zainstalować aplikację (PWA).
              </p>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={enableNotifications}
            disabled={permission === 'denied'}
          >
            <Icon name={permission === 'denied' ? 'lock' : 'bell'} size={16} />
            {permission === 'denied' ? 'Zablokowane w przeglądarce' : 'Włącz powiadomienia'}
          </button>
        </div>
      ) : null}

      {batches.length === 0 ? (
        <div className="empty">
          <span className="empty-icon">
            <Icon name="clock" size={30} />
          </span>
          <h3>Nie masz jeszcze żadnego nastawu</h3>
          <p>
            Wybierz przepis z kolekcji albo dodaj nastaw tutaj i podaj datę rozpoczęcia. Resztą
            terminów zajmiemy się my.
          </p>
          <button type="button" className="btn btn-primary" onClick={onAdd}>
            <Icon name="plus" size={17} />
            Dodaj pierwszy nastaw
          </button>
        </div>
      ) : (
        <div className="batch-grid">
          {batches.map((batch) => (
            <BatchCard
              key={batch.id}
              batch={batch}
              recipeExists={recipeIds.has(batch.recipeId)}
              onEdit={onEdit}
              onDelete={onDelete}
              onOpenRecipe={onOpenRecipe}
            />
          ))}
        </div>
      )}
    </div>
  )
}
