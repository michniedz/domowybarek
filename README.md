# Domowy Barek

Publiczna kolekcja przepisów na nalewki i drinki z kalkulatorem mieszania. Odwiedzający mogą
tylko przeglądać, a **dodawać, edytować i usuwać może wyłącznie właściciel** po zalogowaniu hasłem.

React 19 + Vite + Cloudflare Pages Functions + Cloudflare D1.

## Jak to działa

- Przepisy są przechowywane w bazie **Cloudflare D1**, więc każdy odwiedzający widzi tę samą kolekcję.
- Publiczny odczyt: `GET /api/data` — bez logowania.
- Zapis: `PUT /api/data` — wymaga podpisanego tokenu właściciela. Sama blokada przycisków w UI nie
  wystarczy, dlatego API odrzuca zapis bez ważnego tokenu (HTTP 401).
- Logowanie: `POST /api/login` porównuje hasło z sekretem `ADMIN_PASSWORD` i zwraca token HMAC ważny
  30 dni. Token jest przechowywany w `localStorage` przeglądarki właściciela.
- Baza tworzy się i zapełnia przykładowymi przepisami automatycznie przy pierwszym żądaniu.

## Co potrafi

- **Nalewki** — składniki (ml / g / szt.), szacowana moc, ocena, ulubione, opis przygotowania.
- **Czas** — status maceracji / dojrzewania, pasek postępu i data gotowości.
- **Kalkulator** — objętość, czysty alkohol, końcowa moc, porcje standardowe oraz ile dolać wody/soku
  lub spirytusu, żeby uzyskać docelowy procent.
- **Drinki** — baza przepisów z automatycznie liczoną mocą; wynik z kalkulatora można zapisać jako drink.
- **Filtry** — wyszukiwanie po nazwie i składnikach, kategorie, sortowanie, ulubione.
- **Druk** — widok przepisu można wydrukować lub zapisać jako PDF.
- **Aplikacja (PWA)** — stronę można zainstalować na telefonie lub komputerze; interfejs działa
  pełnoekranowo, a ostatnio pobrane przepisy są dostępne także offline.

## Uprawnienia

| Akcja | Właściciel (zalogowany) | Odwiedzający |
| --- | --- | --- |
| Przeglądanie przepisów, kalkulator, druk | tak | tak |
| Dodawanie / edycja / usuwanie | tak | nie |
| Ulubione | tak | tylko podgląd |
| Zapis z kalkulatora jako drink | tak | nie |

Właściciel loguje się ikoną kłódki w nagłówku. Ta sama ikona (podświetlona) wylogowuje.

## Uruchomienie lokalne

Wymagany Node.js 20.19+ (najlepiej 22 lub 24).

```bash
npm install
npm run dev
```

`npm run dev` uruchamia Vite z **lokalnym mockiem API** (`vite-plugin-dev-api.js`):

- dane zapisują się w `.dev-data.json` (plik jest ignorowany przez git),
- hasło właściciela to domyślnie `admin` (możesz zmienić przez zmienną `ADMIN_PASSWORD`),
- po zalogowaniu możesz dodawać i edytować przepisy dokładnie jak na produkcji.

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
  (jeśli go nie ma, użyte zostanie `ADMIN_PASSWORD`).

Po zmianie sekretów zrób **Redeploy** (Deployments → Retry deployment).

### 5. Gotowe

Otwórz adres `*.pages.dev`. Tabela i przykładowe przepisy utworzą się automatycznie przy pierwszym
wejsciu. Kliknij kłódkę, zaloguj się hasłem i dodaj swoje przepisy.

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
- Kopia bazy jest po stronie Cloudflare — możesz jej użyć z panelu D1 (Time Travel) lub przez
  `npx wrangler d1 export domowy-barek-db --remote --output=backup.sql`.
- Stara wersja aplikacji trzymała dane w `localStorage` (`domowybarek.v1`). Nowa wersja ich nie używa.

## API

| Metoda | Ścieżka | Dostęp | Opis |
| --- | --- | --- | --- |
| `GET` | `/api/data` | publiczny | zwraca `{ recipes, drinks }` |
| `PUT` | `/api/data` | właściciel | zastępuje całą bazę `{ recipes, drinks }` |
| `POST` | `/api/login` | publiczny | `{ password }` → `{ token }` |

Token: `Authorization: Bearer <token>`, ważny 30 dni.

## Struktura

```
functions/api/
  data.js               # GET (publiczny) / PUT (właściciel)
  login.js              # logowanie hasłem, token HMAC
  _utils.js             # JSON, HMAC, weryfikacja tokenu, porównanie hasła
public/
  manifest.webmanifest  # manifest PWA
  icons/                # ikony aplikacji (PNG/SVG, maskowalna, Apple)
  _headers              # cache, MIME manifestu, no-cache dla sw.js
src/
  App.jsx               # nawigacja, sesja właściciela, synchronizacja z API, modale
  lib/api.js            # klient API, token, cache offline
  lib/storage.js        # walidacja i normalizacja danych
  lib/calc.js           # moc, rozcieńczanie, postęp maceracji
  components/           # widoki, formularze, kalkulator, logowanie, instalacja PWA
  data/seed.js          # przykładowe przepisy do pierwszego zasiewu bazy
vite-plugin-dev-api.js  # lokalny mock API dla `npm run dev`
vite-plugin-app-shell.js # generuje sw.js (offline) przy buildzie
schema.sql              # opcjonalna migracja D1
```

## Bezpieczeństwo

- Hasło nigdy nie jest wysyłane do przeglądarki — porównanie odbywa się w Cloudflare Functions.
- Token jest podpisany HMAC-SHA256; nie da się go podrobić bez `AUTH_SECRET` / `ADMIN_PASSWORD`.
- Publiczny jest tylko odczyt; zapis bez tokenu kończy się `401`.
- Ustaw **długie, unikalne hasło**; nie ma wbudowanego limitu prób logowania. W razie potrzeby możesz
  włączyć Cloudflare Rate Limiting / WAF dla `/api/login`.
- Aplikacja nie zawiera danych wrażliwych poza przepisami.

## Uwagi

- Moc jest szacowana objętościowo: składniki w gramach i sztukach nie zmieniają objętości.
- Cukier rozpuszczony w nalewce zwiększa objętość, więc realna moc może być minimalnie niższa.
- Aplikacja jest przeznaczona dla osób pełnoletnich — pij odpowiedzialnie.
