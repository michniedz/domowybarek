import { useState } from 'react'
import Icon from './Icon'
import PageIntro from './PageIntro'
import { dilution, mixStats } from '../lib/calc'
import { TARGET_PRESETS } from '../lib/constants'
import { clamp, formatMl, formatPercent, plural, toNum, uid } from '../lib/utils'

function DilutionResult({ stats, dil }) {
  if (stats.alcohol <= 0) {
    return (
      <div className="dilute-result">
        <Icon name="water" size={18} />
        <span>Dodaj składnik z alkoholem, aby obliczyć rozcieńczenie.</span>
      </div>
    )
  }

  if (!dil) {
    return (
      <div className="dilute-result warn">
        <Icon name="water" size={18} />
        <span>Podaj docelową moc z zakresu 1–99%.</span>
      </div>
    )
  }

  if (dil.addWater > 0.5) {
    return (
      <div className="dilute-result ok">
        <strong>Dodaj ok. {formatMl(dil.addWater)} wody lub soku</strong>
        <span>
          Otrzymasz {formatMl(dil.finalVolume)} mieszanki o mocy {formatPercent(dil.target)}.
        </span>
      </div>
    )
  }

  if (dil.addSpirit > 0.5) {
    return (
      <div className="dilute-result warn">
        <strong>Dodaj ok. {formatMl(dil.addSpirit)} spirytusu 95%</strong>
        <span>
          Otrzymasz {formatMl(dil.finalVolume)} mieszanki o mocy {formatPercent(dil.target)}.
        </span>
      </div>
    )
  }

  return (
    <div className="dilute-result ok">
      <strong>Mieszanka ma już ok. {formatPercent(dil.target)}</strong>
      <span>Nie trzeba nic dolewać.</span>
    </div>
  )
}

export default function Mixer({ components, onChange, onSaveAsDrink, canEdit }) {
  const [target, setTarget] = useState('40')
  const stats = mixStats(components)
  const dil = dilution(stats, target)

  const update = (id, patch) =>
    onChange(components.map((item) => (item.id === id ? { ...item, ...patch } : item)))

  const add = (patch = {}) =>
    onChange([...components, { id: uid('mix'), name: '', ml: '', abv: '', ...patch }])

  const remove = (id) => onChange(components.filter((item) => item.id !== id))

  const portions = Math.round((stats.standardDrinks || 0) * 10) / 10
  const canSave = stats.volume > 0

  return (
    <div className="view">
      <PageIntro
        eyebrow="Kalkulator"
        title="Mieszaj świadomie"
        lead="Dodaj alkohole i dodatki, a policzymy końcową moc, ilość czystego alkoholu oraz ile wody dolać, żeby trafić w wybrany procent."
      />

      <div className="mixer-layout">
        <section className="panel">
          <div className="panel-head">
            <h2 className="panel-title">Składniki mieszanki</h2>
            <span className="section-hint">
              {components.length} {plural(components.length, 'pozycja', 'pozycje', 'pozycji')}
            </span>
          </div>

          {components.length === 0 ? (
            <p className="mix-empty">Dodaj pierwszy składnik, np. wódkę, sok albo wodę.</p>
          ) : (
            <div className="mix-rows">
              <div className="mix-row mix-head" aria-hidden="true">
                <span>Składnik</span>
                <span>Objętość</span>
                <span>Moc</span>
                <span />
              </div>
              {components.map((item) => (
                <div className="mix-row" key={item.id}>
                  <input
                    className="input"
                    value={item.name}
                    onChange={(event) => update(item.id, { name: event.target.value })}
                    placeholder="np. Wódka"
                    aria-label="Nazwa składnika"
                  />
                  <input
                    className="input"
                    inputMode="decimal"
                    value={item.ml}
                    onChange={(event) => update(item.id, { ml: event.target.value })}
                    placeholder="ml"
                    aria-label={`Objętość: ${item.name || 'składnik'}`}
                  />
                  <input
                    className="input"
                    inputMode="decimal"
                    value={item.abv}
                    onChange={(event) => update(item.id, { abv: event.target.value })}
                    placeholder="%"
                    aria-label={`Moc: ${item.name || 'składnik'}`}
                  />
                  <button
                    type="button"
                    className="mini-btn danger"
                    onClick={() => remove(item.id)}
                    aria-label="Usuń składnik"
                  >
                    <Icon name="trash" size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="panel-actions">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => add()}>
              <Icon name="plus" size={16} />
              Dodaj składnik
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => add({ name: 'Woda / sok', abv: '0' })}
            >
              <Icon name="water" size={16} />
              Woda lub sok
            </button>
            {components.length > 0 ? (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onChange([])}
              >
                Wyczyść
              </button>
            ) : null}
          </div>

          <p className="hint mix-hint">
            Moc to stosunek czystego alkoholu do całej objętości. Składniki bez procentu (sok, woda,
            syrop) rozcieńczają mieszankę. Jedna porcja standardowa to 10 g czystego etanolu.
          </p>
        </section>

        <aside className="mix-result">
          <div className="result-card">
            <p className="eyebrow">Szacowana moc</p>
            <div className="result-abv">{formatPercent(stats.abv)}</div>
            <div className="result-bar" aria-hidden="true">
              <span style={{ width: `${clamp(stats.abv, 0, 100)}%` }} />
            </div>
            <div className="result-stats">
              <div>
                <span className="label">Objętość</span>
                <span className="value">{formatMl(stats.volume)}</span>
              </div>
              <div>
                <span className="label">Czysty alkohol</span>
                <span className="value">{formatMl(stats.alcohol)}</span>
              </div>
              <div>
                <span className="label">Porcje standardowe</span>
                <span className="value">
                  {portions.toLocaleString('pl-PL', { maximumFractionDigits: 1 })}
                </span>
              </div>
            </div>
          </div>

          <div className="dilute-card">
            <div className="dilute-head">
              <h3 className="panel-title">Rozcieńczenie</h3>
              <span className="section-hint">docelowa moc</span>
            </div>

            <div className="target-row">
              <label htmlFor="target-abv" className="hint">
                Chcę uzyskać
              </label>
              <div className="target-input">
                <input
                  id="target-abv"
                  inputMode="decimal"
                  value={target}
                  onChange={(event) => setTarget(event.target.value)}
                  aria-label="Docelowa moc w procentach"
                />
                <span>%</span>
              </div>
            </div>

            <div className="preset-row">
              {TARGET_PRESETS.map((value) => (
                <button
                  key={value}
                  type="button"
                  className={`preset ${toNum(target) === toNum(value) ? 'active' : ''}`}
                  onClick={() => setTarget(value)}
                >
                  {value}%
                </button>
              ))}
            </div>

            <DilutionResult stats={stats} dil={dil} />
          </div>

          {canEdit ? (
            <button
              type="button"
              className="btn btn-primary btn-block"
              onClick={onSaveAsDrink}
              disabled={!canSave}
            >
              <Icon name="plus" size={17} />
              Zapisz jako drink
            </button>
          ) : (
            <p className="hint lock-hint">
              <Icon name="lock" size={15} />
              Zapisywanie drinków jest dostępne tylko dla właściciela barku. Kalkulator możesz
              używać bez logowania.
            </p>
          )}
        </aside>
      </div>
    </div>
  )
}
