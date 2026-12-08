# Domowy Barek

Publiczna kolekcja przepisów na nalewki i drinki z kalkulatorem mieszania. Odwiedzający mogą
przeglądać, a **dodawać, edytować i usuwać może wyłącznie właściciel** po zalogowaniu. Każdy może
założyć darmowe konto, aby prowadzić własne nastawy i dostawać przypomnienia o terminach.

React 19 + Vite + Cloudflare Pages Functions + Cloudflare D1.

## Jak to działa

- Przepisy są przechowywane w bazie **Cloudflare D1**, więc każdy odwiedzający widzi tę samą kolekcję.
- Publiczny odczyt: `GET /api/data` — bez logowania.
- Zapis przepisów: `PUT /api/data` — wymaga podpisanego tokenu właściciela. Sama blokada przycisków
  w UI nie wystarczy, dlatego API odrzuca zapis bez ważnego tokenu (HTTP 401).
- Logowanie właściciela: `POST /api/auth/login` z samym hasłem (`ADMIN_PASSWORD`) albo e-mailem
  właściciela (`ADMIN_EMAIL`) i hasłem. Token HMAC jest ważny 30 dni.
- Konta użytkowników: `POST /api/auth/register` (imię, e-mail, hasło) i `POST /api/auth/login`.
  Hasła są hashowane algorytmem PBKDF2-SHA256 z indywidualną solą.
- Nastawy: `GET/POST/PUT/DELETE /api/batches` — każdy użytkownik widzi i zmienia wyłącznie swoje
  nastawy. Przypomnienia liczy przeglądarka na podstawie daty nastawu, czasu maceracji i dojrzewania.
- Baza tworzy się i zapełnia przykładowymi przepisami automatycznie przy pierwszym żądaniu.

## Co potrafi

- **Nalewki** — składniki (ml / g / szt.), szacowana moc, ocena, ulubione, opis przygotowania.
- **Czas** — status maceracji / dojrzewania, pasek postępu i data gotowości.
- **Kalkulator** — objętość, czysty alkohol, końcowa moc, porcje standardowe oraz ile dolać wody/soku
  lub spirytusu, żeby uzyskać docelowy procent.
- **Drinki** — baza przepisów z automatycznie liczoną mocą; wynik z kalkulatora można zapisać jako drink.
- **Moje nastawy** — własna data nastawu dla dowolnego przepisu, notatka, pasek postępu i terminy
  maceracji oraz dojrzewania.
- **Przypomnienia** — panel „Wymaga uwagi” w aplikacji oraz opcjonalne powiadomienia przeglądarki
  (Notification API) o końcu maceracji i dacie gotowości. Bez e-maili i zewnętrznych usług.
- **Filtry** — wyszukiwanie po nazwie i składnikach, kategorie, sortowanie, ulubione.
- **Druk** — widok przepisu można wydrukować lub zapisać jako PDF.
- **Aplikacja (PWA)** — stronę można zainstalować na telefonie lub komputerze; interfejs działa
  pełnoekranowo, a ostatnio pobrane przepisy są dostępne także offline.

## Uprawnienia

| Akcja | Właściciel | Konto użytkownika | Odwiedzający |
| --- | --- | --- | --- |
| Przeglądanie przepisów, kalkulator, druk | tak | tak | tak |
| Dodawanie / edycja / usuwanie przepisów i drinków | tak | nie | nie |
| Ulubione przepisów | tak | tylko podgląd | tylko podgląd |
| Własne nastawy i przypomnienia | tak | tak | nie |
| Zapis z kalkulatora jako drink | tak | nie | nie |

Właściciel loguje się przyciskiem „Zaloguj się” → zakładka **Administrator** (samo hasło lub e-mail
i hasło). Użytkownicy rejestrują się w tej samej modalce zakładką **Użytkownik**. Po zalogowaniu
w nagłówku pojawia się nazwa konta, dzwonek z liczbą przypomnień i przycisk wylogowania.

## Uruchomienie lokalne

Wymagany Node.js 20.19+ (najlepiej 22 lub 24).

```bash
npm install
npm run dev
```

`npm run dev` uruchamia Vite z **lokalnym mockiem API** (`vite-plugin-dev-api.js`):

- przepisy, konta i nastawy zapisują się w `.dev-data.json` (plik jest ignorowany przez git),
- hasło właściciela to domyślnie `admin` (możesz zmienić przez zmienną `ADMIN_PASSWORD`),
- e-mail właściciela to domyślnie `admin@domowybarek.local` (`ADMIN_EMAIL`),
- konta użytkowników możesz zakładać bezpośrednio w aplikacji; hasła są hashowane także lokalnie,
- na dysku sieciowym Vite devtools może nie mieć uprawnień do czyszczenia cache — uruchom wtedy
  `VITE_DEVTOOLS=0 npm run dev` (Windows: `set VITE_DEVTOOLS=0&& npm.cmd run dev`).

Jeśli chcesz przetestować prawdziwe Cloudflare Functions + lokalne D1:

```bash
Copy-Item .dev.vars.example .dev.vars    # PowerShell (na Linux/macOS: cp)
npm run dev:pages                        # build + wrangler pages dev na localhost:8788
```

Wymaga to pobrania `wrangler` (npx zrobi to automatycznie).

## Instalacja jako aplikacja (PWA)

Strona jest przygotowana do instalacji na telefonie i komputerze:

- **Android / Chrome** — menu ⋮ → „Zainstaluj aplikację” (albo przycisk „Zainstaluj aplikację”
  w stopce strony),
- **iPhone / iPad / Safari** — przycisk Udostępnij → „Dodaj do ekranu początkowego”,
- **Komputer** — ikona instalacji w pasku adresu lub menu ⋮ → „Zainstaluj Domowy Barek”.

Po instalacji aplikacja otwiera się w osobnym oknie, bez paska przeglądarki. Wymaga HTTPS —
Cloudflare Pages zapewnia je automatycznie (localhost też jest traktowany jako bezpieczny).

Co jest potrzebne i jak działa:

- `public/manifest.webmanifest` — nazwa, kolory, ikony 192/512 px oraz ikona maskowalna,
- `public/icons/*` — ikony aplikacji (iOS używa `apple-touch-icon.png`),
- service worker `sw.js` generowany przy buildzie (`vite-plugin-app-shell.js`) — cache'uje powłokę
  aplikacji i pliki statyczne, więc po pierwszym wejściu strona otwiera się także bez internetu,
- ostatnio pobrane przepisy są dodatkowo trzymane w `localStorage` i pokazywane offline z komunikatem
  „Brak połączenia z serwerem”,
- sam podgląd działa offline, ale **dodawanie i edycja wymagają połączenia** z API.

W trybie `npm run dev` service worker nie jest rejestrowany (żeby nie psuć HMR). Testuj instalację
na buildzie: `npm run build`, potem `npm run dev:pages` lub po wdrożeniu na Cloudflare.

## Indeksowanie w wyszukiwarkach

Strona jest przygotowana do indeksowania przez roboty:

- `index.html` zawiera `meta robots` (`index, follow`), adres kanoniczny, opis, dane Open Graph /
  Twitter Card oraz strukturę JSON-LD `WebSite`,
- `public/robots.txt` zezwala na indeksowanie całej strony poza `/api/` i wskazuje sitemapę,
- `public/sitemap.xml` zawiera adres strony głównej,
- strona ma statyczny opis w `<noscript>` dla robotów, które nie wykonują JavaScriptu.

Po wdrożeniu warto zgłosić stronę w **Google Search Console** i **Bing Webmaster Tools**:

1. Dodaj witrynę `https://domowy-barek.pages.dev/`.
2. Wklej `https://domowy-barek.pages.dev/sitemap.xml` w sekcji **Sitemaps**.
3. Użyj **URL Inspection** / **Sprawdź adres URL**, aby poprosić o ponowne zindeksowanie.

Indeksowanie nie jest natychmiastowe — może potrwać od kilku dni do kilku tygodni. Jeśli podłączysz
własną domenę, zmień adresy w `index.html` (canonical, Open Graph, JSON-LD), `robots.txt` i
`sitemap.xml`, a następnie ponownie zgłoś sitemapę.

> Uwaga: to aplikacja SPA — przepisy nie mają osobnych adresów URL. Google potrafi wykonać
> JavaScript, ale część robotów widzi tylko stronę główną. Indeksowanie pojedynczych przepisów
> wymagałoby osobnych tras i renderowania po stronie serwera (SSR/prerender).

## Publikacja na Cloudflare Pages

### 1. Utwórz bazę D1

W panelu Cloudflare: **Workers & Pages → D1 SQL Database → Create database**, nazwa np.
`domowy-barek-db`. Skopiuj jej nazwę — będzie potrzebna przy bindingu.

### 2. Połącz repozytorium z Cloudflare Pages

Wypchnij projekt na GitHub/GitLab, następnie **Workers & Pages → Create → Pages → Connect to Git**:

- **Framework preset:** `Vite`
- **Build command:** `npm run build`
- **Build output directory:** `dist`
- **Node version:** `22` (zmienna `NODE_VERSION=22`, jeśli Cloudflare wybierze starszą)

### 3. Podłącz bazę do projektu

W projekcie Pages: **Settings → Bindings → Add → D1 database**:

- **Variable name:** `DB` (dokładnie tak),
- **D1 database:** wybierz `domowy-barek-db`.

Bez tego kroku API zwróci błąd „Baza D1 nie jest podłączona”.

### 4. Dodaj sekrety

W **Settings → Variables and Secrets** dodaj (jako encrypted/secret):

- `ADMIN_PASSWORD` — **wymagane**, długie i unikalne hasło właściciela,
- `AUTH_SECRET` — zalecane, losowy ciąg min. 32 znaków do podpisywania tokenów
  (jeśli go nie ma, użyte zostanie `ADMIN_PASSWORD`),
- `ADMIN_EMAIL` — opcjonalny e-mail właściciela (rezerwowany przy rejestracji, pozwala logować się
  e-mailem zamiast samym hasłem),
- `ADMIN_NAME` — opcjonalna nazwa wyświetlana właściciela (domyślnie „Właściciel”).

Po zmianie sekretów zrób **Redeploy** (Deployments → Retry deployment).

### 5. Gotowe

Otwórz adres `*.pages.dev`. Tabele i przykładowe przepisy utworzą się automatycznie przy pierwszym
wejściu. Kliknij „Zaloguj się” → **Administrator**, podaj hasło i dodaj swoje przepisy. Użytkownicy
mogą zakładać konta i zapisywać własne nastawy.

Opcjonalnie możesz utworzyć tabelę ręcznie:

```bash
npx wrangler login
npm run db:schema
```

### Wariant CLI

```bash
npx wrangler login
npm run deploy
```

Skrypt buduje projekt i wysyła `dist` jako **produkcyjne** wdrożenie projektu Pages `domowy-barek`
(gałąź `main` jest ustawiona jako produkcyjna). Adres produkcyjny: **https://domowy-barek.pages.dev/**.

Projekt działa w trybie **Direct Upload** — push na GitHub sam nie uruchamia wdrożenia; po zmianach
uruchom `npm run deploy`. Jeśli kiedykolwiek zmienisz gałąź produkcyjną w ustawieniach Cloudflare,
zaktualizuj flagę `--branch` w skrypcie `deploy` w `package.json`, inaczej wdrożenie trafi jako podgląd
(np. `main.domowy-barek.pages.dev`) zamiast na produkcję.

> Uwaga: na Windowsie, jeśli PowerShell blokuje `npm.ps1`, używaj `npm.cmd` (np. `npm.cmd run build`).

## Dane i tryb offline

- Przepisy są przechowywane w bazie D1 i pobierane przez API przy każdym wejściu.
- Ostatnio pobrane dane są cache'owane w przeglądarce (`domowybarek.serverCache`), więc przy chwilowym
  braku połączenia zobaczysz podgląd z komunikatem offline.
- Sesja i informacja o wysłanych powiadomieniach są trzymane w `localStorage`
  (`domowybarek.session`, `domowybarek.notified`).
- Kopia bazy jest po stronie Cloudflare — możesz jej użyć z panelu D1 (Time Travel) lub przez
  `npx wrangler d1 export domowy-barek-db --remote --output=backup.sql`.
- Stara wersja aplikacji trzymała dane w `localStorage` (`domowybarek.v1`). Nowa wersja ich nie używa.

## API

| Metoda | Ścieżka | Dostęp | Opis |
| --- | --- | --- | --- |
| `GET` | `/api/data` | publiczny | zwraca `{ recipes, drinks }` |
| `PUT` | `/api/data` | właściciel | zastępuje całą bazę `{ recipes, drinks }` |
| `POST` | `/api/auth/login` | publiczny | `{ email, password }` lub `{ password }` → `{ token, user }` |
| `POST` | `/api/auth/register` | publiczny | `{ name, email, password }` → `{ token, user }` |
| `GET` | `/api/auth/me` | zalogowany | zwraca `{ user }` dla ważnego tokenu |
| `GET` | `/api/batches` | zalogowany | lista nastawów bieżącego użytkownika |
| `POST` | `/api/batches` | zalogowany | `{ recipeId, startedAt, macerationDays, agingMonths, note }` |
| `PUT` | `/api/batches` | zalogowany | `{ id, startedAt, macerationDays, agingMonths, note }` |
| `DELETE` | `/api/batches?id=…` | zalogowany | usuwa własny nastaw |

Token: `Authorization: Bearer <token>`, ważny 30 dni. `POST /api/login` działa jako alias
`/api/auth/login` dla zgodności wstecz.

## Struktura

```
functions/api/
  data.js               # GET (publiczny) / PUT (właściciel)
  auth/login.js         # logowanie właściciela i użytkowników, token HMAC
  auth/register.js      # rejestracja konta (PBKDF2-SHA256)
  auth/me.js            # dane zalogowanego użytkownika
  batches.js            # nastawy: GET/POST/PUT/DELETE (tylko własne)
  login.js              # alias zgodności wstecz
  _auth.js              # odczyt roli użytkownika z tokenu
  _db.js                # schemat D1, stan przepisów, mapowanie nastawów
  _utils.js             # JSON, HMAC, hasła, walidacja e-maila, identyfikatory
public/
  manifest.webmanifest  # manifest PWA
  icons/                # ikony aplikacji (PNG/SVG, maskowalna, Apple)
  robots.txt            # zasady indeksowania i wskazanie sitemapy
  sitemap.xml           # mapa strony dla wyszukiwarek
  _headers              # cache, MIME manifestu, no-cache dla sw.js
src/
  App.jsx               # nawigacja, sesja, nastawy, synchronizacja z API, modale
  lib/api.js            # klient API, sesja, cache offline
  lib/reminders.js      # terminy nastawów i powiadomienia przeglądarki
  lib/storage.js        # walidacja i normalizacja danych
  lib/calc.js           # moc, rozcieńczanie, postęp maceracji
  components/           # widoki, formularze, kalkulator, logowanie, instalacja PWA
  data/seed.js          # przykładowe przepisy do pierwszego zasiewu bazy
vite-plugin-dev-api.js  # lokalny mock API dla `npm run dev`
vite-plugin-app-shell.js # generuje sw.js (offline) przy buildzie
schema.sql              # opcjonalna migracja D1
```

## Bezpieczeństwo

- Hasło właściciela nigdy nie jest wysyłane do przeglądarki — porównanie odbywa się w Cloudflare
  Functions. Hasła użytkowników są hashowane PBKDF2-SHA256 (60 000 iteracji, indywidualna sól).
- Token jest podpisany HMAC-SHA256; nie da się go podrobić bez `AUTH_SECRET` / `ADMIN_PASSWORD`.
- Publiczny jest tylko odczyt przepisów; zapis przepisów i dostęp do nastaw wymagają tokenu.
- Każdy użytkownik może czytać i modyfikować wyłącznie swoje nastawy (filtrowanie po `user_id`).
- Ustaw **długie, unikalne hasło**; nie ma wbudowanego limitu prób logowania. W razie potrzeby możesz
  włączyć Cloudflare Rate Limiting / WAF dla `/api/auth/login`.
- Aplikacja nie zawiera danych wrażliwych poza przepisami i nastawami użytkowników.

## Uwagi

- Moc jest szacowana objętościowo: składniki w gramach i sztukach nie zmieniają objętości.
- Cukier rozpuszczony w nalewce zwiększa objętość, więc realna moc może być minimalnie niższa.
- Aplikacja jest przeznaczona dla osób pełnoletnich — pij odpowiedzialnie.
