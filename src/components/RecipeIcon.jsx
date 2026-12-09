import CustomIcon from './CustomIcon'
import { customIconId, isKnownCustomIcon } from '../lib/icons'

/** Renderuje emoji albo własną ikonę SVG zapisaną jako "custom:<id>". */
export default function RecipeIcon({ value }) {
  const id = customIconId(value)

  if (id && isKnownCustomIcon(value)) {
    return <CustomIcon name={id} />
  }

  return <span className="recipe-emoji">{value || '🍒'}</span>
}
