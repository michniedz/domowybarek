import { CUSTOM_ICONS } from './constants'

export const CUSTOM_ICON_PREFIX = 'custom:'

const CUSTOM_ICON_IDS = new Set(CUSTOM_ICONS.map((icon) => icon.id))

export function isCustomIcon(value) {
  return typeof value === 'string' && value.startsWith(CUSTOM_ICON_PREFIX)
}

export function customIconId(value) {
  return isCustomIcon(value) ? value.slice(CUSTOM_ICON_PREFIX.length) : null
}

export function customIconValue(id) {
  return `${CUSTOM_ICON_PREFIX}${id}`
}

export function isKnownCustomIcon(value) {
  const id = customIconId(value)
  return Boolean(id && CUSTOM_ICON_IDS.has(id))
}

/** Tekstowa etykieta ikony — przydatna w <option> i powiadomieniach. */
export function iconLabel(value, fallback = '🍒') {
  const id = customIconId(value)
  if (id) {
    return CUSTOM_ICONS.find((icon) => icon.id === id)?.label || fallback
  }
  return value || fallback
}
