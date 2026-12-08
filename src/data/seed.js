import { uid } from '../lib/utils.js'

const DAY = 86_400_000
const now = Date.now()

const daysAgo = (days) => new Date(now - days * DAY).toISOString()
const dateDaysAgo = (days) => daysAgo(days).slice(0, 10)

function ingredient(name, amount, unit = 'ml', abv = 0) {
  return { id: uid('ing'), name, amount, unit, abv }
}

function drinkIngredient(name, ml, abv = 0) {
  return { id: uid('ing'), name, ml, abv }
}

/** Przykładowe dane przy pierwszym uruchomieniu. */
export function makeSeed() {
  return {
    recipes: [
      {
        id: uid('rec'),
        name: 'Wiśniówka klasyczna',
        category: 'Nalewka owocowa',
        emoji: '🍒',
        ingredients: [
          ingredient('Spirytus 95%', 500, 'ml', 95),
          ingredient('Woda', 600, 'ml', 0),
          ingredient('Wiśnie', 1000, 'g'),
          ingredient('Cukier', 300, 'g'),
          ingredient('Laska cynamonu', 1, 'szt.'),
        ],
        steps:
          'Wiśnie umyć, osuszyć i nakłuć szpilką, aby puściły sok. Przełożyć do dużego słoja i zasypać cukrem.\n' +
          'Po dwóch dniach zalać spirytusem wymieszanym z wodą, dorzucić cynamon i odstawić w ciemne miejsce.\n' +
          'Po 4 tygodniach zlać nalewkę znad owoców, przefiltrować przez gazę i przelać do butelek.\n' +
          'Odstawić na minimum pół roku, żeby smaki się przegryzły.',
        macerationDays: 28,
        agingMonths: 6,
        startedAt: dateDaysAgo(200),
        rating: 5,
        favorite: true,
        createdAt: daysAgo(200),
        updatedAt: daysAgo(199),
      },
      {
        id: uid('rec'),
        name: 'Cytrynówka „Słońce w butelce”',
        category: 'Nalewka owocowa',
        emoji: '🍋',
        ingredients: [
          ingredient('Spirytus 95%', 500, 'ml', 95),
          ingredient('Woda', 700, 'ml', 0),
          ingredient('Cytryny', 6, 'szt.'),
          ingredient('Cukier', 250, 'g'),
          ingredient('Miód', 100, 'g'),
        ],
        steps:
          'Cytryny sparzyć i obrać ze skórki, uważając, by nie trafiła do nalewki biała część.\n' +
          'Skórki zalać spirytusem i odstawić na 3 dni. Następnie odcisnąć cytryny, dodać sok, wodę, cukier i miód.\n' +
          'Mieszać, aż cukier się rozpuści, przelać do słoja i trzymać 3 tygodnie w ciemnym miejscu.\n' +
          'Przefiltrować i odstawić na 2 miesiące.',
        macerationDays: 21,
        agingMonths: 2,
        startedAt: dateDaysAgo(10),
        rating: 4,
        favorite: false,
        createdAt: daysAgo(10),
        updatedAt: daysAgo(10),
      },
      {
        id: uid('rec'),
        name: 'Orzechówka babci Zosi',
        category: 'Nalewka korzenna',
        emoji: '🌰',
        ingredients: [
          ingredient('Spirytus 95%', 500, 'ml', 95),
          ingredient('Woda', 600, 'ml', 0),
          ingredient('Zielone orzechy włoskie', 20, 'szt.'),
          ingredient('Cukier', 200, 'g'),
          ingredient('Miód', 100, 'g'),
          ingredient('Goździki', 5, 'szt.'),
        ],
        steps:
          'Młode, zielone orzechy pokroić na ćwiartki i włożyć do słoja.\n' +
          'Zalać spirytusem rozrobionym z wodą, dodać goździki. Szczelnie zamknąć i trzymać 6 tygodni w ciemności.\n' +
          'Zlać płyn, dodać cukier i miód, wymieszać do rozpuszczenia.\n' +
          'Przefiltrować przez filtr do kawy i odstawić na rok — im dłużej, tym lepsza.',
        macerationDays: 42,
        agingMonths: 12,
        startedAt: dateDaysAgo(45),
        rating: 5,
        favorite: true,
        createdAt: daysAgo(45),
        updatedAt: daysAgo(40),
      },
      {
        id: uid('rec'),
        name: 'Krupnik staropolski',
        category: 'Likier',
        emoji: '🍯',
        ingredients: [
          ingredient('Spirytus 95%', 500, 'ml', 95),
          ingredient('Woda', 800, 'ml', 0),
          ingredient('Miód', 400, 'g'),
          ingredient('Cynamon', 2, 'szt.'),
          ingredient('Goździki', 6, 'szt.'),
          ingredient('Skórka pomarańczy', 1, 'szt.'),
        ],
        steps:
          'Miód rozpuścić w gorącej wodzie i przestudzić do letniej temperatury.\n' +
          'Dodać spirytus, cynamon, goździki i skórkę pomarańczy. Przełać do słoja.\n' +
          'Macerować 2 tygodnie, codziennie delikatnie wstrząsając.\n' +
          'Przefiltrować, przelać do butelek i odstawić na 3 miesiące.',
        macerationDays: 14,
        agingMonths: 3,
        startedAt: dateDaysAgo(140),
        rating: 4,
        favorite: false,
        createdAt: daysAgo(140),
        updatedAt: daysAgo(120),
      },
    ],
    drinks: [
      {
        id: uid('drk'),
        name: 'Old Fashioned',
        glass: 'Old Fashioned',
        ingredients: [
          drinkIngredient('Whisky bourbon', 60, 40),
          drinkIngredient('Syrop cukrowy', 10, 0),
          drinkIngredient('Angostura bitters', 3, 44),
        ],
        instructions:
          'Do szklanki włożyć dużą kostkę lodu. Wlać whisky, syrop i bitters.\n' +
          'Mieszać 20–30 sekund łyżką barmańską, aż szkło lekko się schłodzi.\n' +
          'Udekorować skórką pomarańczy — najpierw wycisnąć olejki nad drinkiem.',
        rating: 5,
        favorite: true,
        createdAt: daysAgo(30),
        updatedAt: daysAgo(30),
      },
      {
        id: uid('drk'),
        name: 'Mojito',
        glass: 'Highball',
        ingredients: [
          drinkIngredient('Biały rum', 50, 40),
          drinkIngredient('Sok z limonki', 25, 0),
          drinkIngredient('Syrop cukrowy', 15, 0),
          drinkIngredient('Woda gazowana', 100, 0),
        ],
        instructions:
          'W szklance highball rozgnieść delikatnie kilka listków mięty z sokiem z limonki i syropem.\n' +
          'Dodać rum, wypełnić szklankę kruszonym lodem i zamieszać.\n' +
          'Dopełnić wodą gazowaną, udekorować gałązką mięty.',
        rating: 4,
        favorite: false,
        createdAt: daysAgo(24),
        updatedAt: daysAgo(24),
      },
      {
        id: uid('drk'),
        name: 'Aperol Spritz',
        glass: 'Kieliszek',
        ingredients: [
          drinkIngredient('Prosecco', 90, 11),
          drinkIngredient('Aperol', 60, 11),
          drinkIngredient('Woda gazowana', 30, 0),
        ],
        instructions:
          'Wypełnić kieliszek do wina lodem. Wlać prosecco, następnie Aperol.\n' +
          'Dodać wodę gazowaną i delikatnie zamieszać. Udekorować połówką pomarańczy.',
        rating: 4,
        favorite: true,
        createdAt: daysAgo(18),
        updatedAt: daysAgo(18),
      },
      {
        id: uid('drk'),
        name: 'Whisky Sour',
        glass: 'Old Fashioned',
        ingredients: [
          drinkIngredient('Bourbon', 50, 40),
          drinkIngredient('Sok z cytryny', 25, 0),
          drinkIngredient('Syrop cukrowy', 15, 0),
          drinkIngredient('Białko jajka', 15, 0),
        ],
        instructions:
          'Wszystkie składniki wrzucić do shakera bez lodu i energicznie wstrząsnąć (dry shake).\n' +
          'Dodać lód i wstrząsnąć ponownie. Przecedzić do schłodzonej szklanki.\n' +
          'Udekorować kroplami bitters na pianie.',
        rating: 5,
        favorite: false,
        createdAt: daysAgo(12),
        updatedAt: daysAgo(12),
      },
    ],
  }
}
