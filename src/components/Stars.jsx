import Icon from './Icon'

export default function Stars({
  value = 0,
  onChange,
  size = 16,
  readOnly = false,
  label,
}) {
  const stars = [1, 2, 3, 4, 5]
  const accessibleLabel = label || `Ocena ${value} z 5`

  if (readOnly) {
    return (
      <span className="stars readonly" role="img" aria-label={accessibleLabel}>
        {stars.map((star) => (
          <Icon
            key={star}
            name="star"
            size={size}
            className={star <= value ? 'icon-fill' : 'star-off'}
          />
        ))}
      </span>
    )
  }

  return (
    <span className="stars" role="group" aria-label="Oceń przepis">
      {stars.map((star) => (
        <button
          key={star}
          type="button"
          className={`star-btn ${star <= value ? 'active' : ''}`}
          onClick={() => onChange?.(star === value ? 0 : star)}
          aria-label={`Oceń na ${star} z 5`}
          aria-pressed={star <= value}
        >
          <Icon name="star" size={size} />
        </button>
      ))}
    </span>
  )
}
