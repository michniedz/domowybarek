export const CATEGORIES = [
  'Nalewka owocowa',
  'Nalewka ziołowa',
  'Nalewka korzenna',
  'Likier',
  'Miód pitny',
  'Cydr',
  'Wino',
  'Inne',
]

export const UNITS = ['ml', 'g', 'szt.', 'łyżka', 'łyżeczka', 'szklanka']

export const GLASSES = [
  'Old Fashioned',
  'Highball',
  'Martini',
  'Kufel',
  'Kieliszek',
  'Koktail',
  'Inne',
]

export const EMOJIS = [
  '🍒', '🍋', '🍯', '🌿', '🥜', '🍑',
  '🍏', '🍓', '🍊', '🌰', '🍇', '🫐',
  '☕', '🥃', '🍸', '🍷',
]

export const CUSTOM_ICONS = [
  { id: 'apple', label: 'Jabłko' },
  { id: 'pear', label: 'Gruszka' },
  { id: 'strawberry', label: 'Truskawka' },
  { id: 'quince', label: 'Pigwa' },
  { id: 'mirabelle', label: 'Mirabelka' },
  { id: 'yellow-plum', label: 'Śliwka żółta' },
  { id: 'elderflower', label: 'Kwiat bzu' },
  { id: 'circle-yellow', label: 'Żółte koło' },
  { id: 'circle-red', label: 'Czerwone koło' },
  { id: 'circle-purple', label: 'Fioletowe koło' },
]

export const TARGET_PRESETS = ['50', '45', '40', '35', '30', '25', '20', '15', '10']

export function glassEmoji(glass) {
  switch (glass) {
    case 'Martini':
      return '🍸'
    case 'Kufel':
      return '🍺'
    case 'Kieliszek':
      return '🥂'
    case 'Koktail':
      return '🍹'
    case 'Highball':
      return '🥤'
    case 'Old Fashioned':
      return '🥃'
    default:
      return '🍷'
  }
}

export function defaultEmoji(category) {
  switch (category) {
    case 'Nalewka owocowa':
      return '🍒'
    case 'Nalewka ziołowa':
      return '🌿'
    case 'Nalewka korzenna':
      return '🌰'
    case 'Likier':
      return '🍯'
    case 'Miód pitny':
      return '🍯'
    case 'Cydr':
      return '🍏'
    case 'Wino':
      return '🍇'
    default:
      return '🥃'
  }
}
