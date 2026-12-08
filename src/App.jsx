import { useCallback, useEffect, useRef, useState } from 'react'
import DrinkDetail from './components/DrinkDetail'
import DrinkForm from './components/DrinkForm'
import DrinkiView from './components/DrinkiView'
import Icon from './components/Icon'
import InstallApp from './components/InstallApp'
import LoginModal from './components/LoginModal'
import Mixer from './components/Mixer'
import NalewkiView from './components/NalewkiView'
import RecipeDetail from './components/RecipeDetail'
import RecipeForm from './components/RecipeForm'
import {
  clearToken,
  fetchData,
  login as loginApi,
  pushData,
  readCache,
  readToken,
  storeToken,
  writeCache,
} from './lib/api'
import { sanitizeData } from './lib/storage'
import { mergeById, plural, toNum, uid, upsert } from './lib/utils'

const TABS = [
  { id: 'nalewki', label: 'Nalewki', icon: 'bottle' },
  { id: 'kalkulator', label: 'Kalkulator', icon: 'flask' },
  { id: 'drinki', label: 'Drinki', icon: 'glass' },
]

export default function App() {
  const [data, setData] = useState(() => readCache() || { recipes: [], drinks: [] })
  const [serverState, setServerState] = useState('loading')
  const [offlineReason, setOfflineReason] = useState('')
  const [token, setToken] = useState(readToken)
  const [tab, setTab] = useState('nalewki')
  const [editor, setEditor] = useState(null)
  const [detail, setDetail] = useState(null)
  const [loginOpen, setLoginOpen] = useState(false)
  const [toast, setToast] = useState(null)
  const [mix, setMix] = useState([{ id: uid('mix'), name: 'Wódka', ml: '50', abv: '40' }])
  const importRef = useRef(null)

  const isAdmin = Boolean(token)

  useEffect(() => {
    if (!toast) return undefined
    const timer = setTimeout(() => setToast(null), 3800)
    return () => clearTimeout(timer)
  }, [toast])

  const notify = (message, tone = 'success') => {
    setToast({ id: Date.now(), message, tone })
  }

  const loadRemote = useCallback(async () => {
    try {
      const remote = await fetchData()
      setData(remote)
      writeCache(remote)
      setOfflineReason('')
      setServerState('ready')
    } catch (error) {
      setOfflineReason(error?.message || '')
      setServerState('offline')
    }
  }, [])

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- jednorazowe pobranie danych z serwera
    loadRemote()
  }, [loadRemote])

  const detailRecipe =
    detail?.type === 'recipe' ? data.recipes.find((item) => item.id === detail.id) : null
  const detailDrink =
    detail?.type === 'drink' ? data.drinks.find((item) => item.id === detail.id) : null

  /** Zapisuje cały stan na serwerze. Zwraca true tylko po potwierdzeniu przez API. */
  const persist = async (next) => {
    if (!token) {
      notify('Zaloguj się jako właściciel, aby edytować przepisy', 'danger')
      return false
    }

    try {
      await pushData(next, token)
      setData(next)
      writeCache(next)
      setServerState('ready')
      return true
    } catch (error) {
      if (error?.status === 401) {
        clearToken()
        setToken(null)
        setEditor(null)
        setDetail(null)
        notify('Sesja wygasła — zaloguj się ponownie', 'danger')
      } else {
        notify(
          error?.message || 'Nie udało się zapisać zmian. Sprawdź połączenie i spróbuj ponownie.',
          'danger',
        )
      }
      return false
    }
  }

  const saveRecipe = async (recipe) => {
    const isEdit = Boolean(editor?.item?.id)
    const next = { ...data, recipes: upsert(data.recipes, recipe) }
    if (await persist(next)) {
      setEditor(null)
      notify(isEdit ? 'Przepis został zaktualizowany' : 'Dodano nowy przepis')
    }
  }

  const saveDrink = async (drink) => {
    const isEdit = Boolean(editor?.item?.id)
    const next = { ...data, drinks: upsert(data.drinks, drink) }
    if (await persist(next)) {
      setEditor(null)
      if (tab !== 'drinki') setTab('drinki')
      notify(isEdit ? 'Drink został zaktualizowany' : 'Dodano nowy drink')
    }
  }

  const deleteRecipe = async (recipe) => {
    if (!window.confirm(`Usunąć przepis „${recipe.name}”? Tej operacji nie można cofnąć.`)) {
      return
    }
    const next = { ...data, recipes: data.recipes.filter((item) => item.id !== recipe.id) }
    if (await persist(next)) {
      setDetail(null)
      notify('Przepis został usunięty', 'danger')
    }
  }

  const deleteDrink = async (drink) => {
    if (!window.confirm(`Usunąć drinka „${drink.name}”? Tej operacji nie można cofnąć.`)) {
      return
    }
    const next = { ...data, drinks: data.drinks.filter((item) => item.id !== drink.id) }
    if (await persist(next)) {
      setDetail(null)
      notify('Drink został usunięty', 'danger')
    }
  }

  const toggleRecipeFavorite = async (id) => {
    if (!isAdmin) return
    const next = {
      ...data,
      recipes: data.recipes.map((item) =>
        item.id === id ? { ...item, favorite: !item.favorite } : item,
      ),
    }
    await persist(next)
  }

  const toggleDrinkFavorite = async (id) => {
    if (!isAdmin) return
    const next = {
      ...data,
      drinks: data.drinks.map((item) =>
        item.id === id ? { ...item, favorite: !item.favorite } : item,
      ),
    }
    await persist(next)
  }

  const exportData = () => {
    const blob = new Blob(
      [
        JSON.stringify(
          {
            app: 'domowybarek',
            version: 1,
            exportedAt: new Date().toISOString(),
            recipes: data.recipes,
            drinks: data.drinks,
          },
          null,
          2,
        ),
      ],
      { type: 'application/json' },
    )
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `domowy-barek-${new Date().toISOString().slice(0, 10)}.json`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
    notify('Kopia zapasowa została pobrana')
  }

  const importData = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!isAdmin) {
      notify('Import jest dostępny tylko dla właściciela', 'danger')
      return
    }

    let incoming
    try {
      incoming = sanitizeData(JSON.parse(await file.text()))
    } catch {
      notify('Nie udało się odczytać pliku JSON', 'danger')
      return
    }

    if (!incoming.total) {
      notify('Plik nie zawiera poprawnych przepisów', 'danger')
      return
    }

    const next = {
      recipes: mergeById(data.recipes, incoming.recipes),
      drinks: mergeById(data.drinks, incoming.drinks),
    }

    if (await persist(next)) {
      notify(
        `Zaimportowano ${incoming.total} ${plural(incoming.total, 'pozycję', 'pozycje', 'pozycji')}`,
      )
    }
  }

  const saveMixAsDrink = () => {
    if (!isAdmin) {
      notify('Zapisywanie drinków jest dostępne tylko dla właściciela', 'danger')
      return
    }

    const ingredients = mix
      .filter((item) => toNum(item.ml) > 0)
      .map((item) => ({
        id: uid('ing'),
        name: item.name.trim() || 'Składnik',
        ml: toNum(item.ml),
        abv: toNum(item.abv),
      }))

    if (!ingredients.length) {
      notify('Dodaj składniki z objętością, aby zapisać drinka', 'danger')
      return
    }

    setEditor({
      type: 'drink',
      item: {
        name: 'Moja mieszanka',
        glass: 'Inne',
        ingredients,
        instructions: '',
        rating: 0,
        favorite: false,
      },
    })
  }

  const openNew = () => {
    if (!isAdmin) {
      setLoginOpen(true)
      return
    }
    if (tab === 'drinki') setEditor({ type: 'drink', item: null })
    else setEditor({ type: 'recipe', item: null })
  }

  const handleLogin = async (password) => {
    const newToken = await loginApi(password)
    storeToken(newToken)
    setToken(newToken)
    setLoginOpen(false)
    notify('Zalogowano — możesz edytować przepisy')
    if (serverState !== 'ready') loadRemote()
  }

  const handleLogout = () => {
    clearToken()
    setToken(null)
    setEditor(null)
    setDetail(null)
    notify('Wylogowano — tryb tylko do odczytu')
  }

  const showLoader =
    serverState === 'loading' && data.recipes.length === 0 && data.drinks.length === 0
  const hasData = data.recipes.length > 0 || data.drinks.length > 0

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-inner">
          <button type="button" className="brand" onClick={() => setTab('nalewki')}>
            <span className="brand-mark" aria-hidden="true">
              <Icon name="glass" size={23} />
            </span>
            <span className="brand-text">
              <strong>Domowy</strong> Barek
            </span>
          </button>

          <nav className="nav" aria-label="Sekcje aplikacji">
            {TABS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`nav-btn ${tab === item.id ? 'active' : ''}`}
                onClick={() => setTab(item.id)}
                aria-current={tab === item.id ? 'page' : undefined}
              >
                <Icon name={item.icon} size={17} />
                <span>{item.label}</span>
              </button>
            ))}
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className={`btn btn-icon ${isAdmin ? 'is-admin' : ''}`}
              onClick={isAdmin ? handleLogout : () => setLoginOpen(true)}
              title={isAdmin ? 'Wyloguj się z trybu właściciela' : 'Zaloguj się jako właściciel'}
              aria-label={isAdmin ? 'Wyloguj się z trybu właściciela' : 'Zaloguj się jako właściciel'}
            >
              <Icon name={isAdmin ? 'logout' : 'lock'} size={18} />
            </button>

            <button
              type="button"
              className="btn btn-icon"
              onClick={exportData}
              title="Pobierz kopię zapasową JSON"
              aria-label="Eksportuj dane do pliku JSON"
            >
              <Icon name="download" size={18} />
            </button>

            {isAdmin ? (
              <button
                type="button"
                className="btn btn-icon"
                onClick={() => importRef.current?.click()}
                title="Zaimportuj kopię zapasową JSON"
                aria-label="Importuj dane z pliku JSON"
              >
                <Icon name="upload" size={18} />
              </button>
            ) : null}

            {isAdmin && tab !== 'kalkulator' ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={openNew}
                aria-label={
                  tab === 'drinki' ? 'Dodaj nowy drink' : 'Dodaj nową nalewkę'
                }
              >
                <Icon name="plus" size={18} />
                <span>{tab === 'drinki' ? 'Nowy drink' : 'Nowa nalewka'}</span>
              </button>
            ) : null}

            {isAdmin ? (
              <input
                ref={importRef}
                type="file"
                accept="application/json,.json"
                onChange={importData}
                hidden
              />
            ) : null}
          </div>
        </div>
      </header>

      <main className="page">
        {serverState === 'offline' ? (
          <div className="notice" role="status">
            <Icon name="cloudOff" size={18} />
            <span>
              {hasData
                ? 'Brak połączenia z serwerem — widzisz ostatnio zapisane przepisy.'
                : offlineReason || 'Nie udało się połączyć z serwerem z przepisami.'}
            </span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setServerState('loading')
                loadRemote()
              }}
            >
              Spróbuj ponownie
            </button>
          </div>
        ) : null}

        {showLoader ? (
          <div className="loader">
            <span className="spinner" aria-hidden="true" />
            <span>Otwieram barek…</span>
          </div>
        ) : (
          <>
            {tab === 'nalewki' ? (
              <NalewkiView
                recipes={data.recipes}
                canEdit={isAdmin}
                onOpen={(recipe) => setDetail({ type: 'recipe', id: recipe.id })}
                onEdit={(recipe) => setEditor({ type: 'recipe', item: recipe })}
                onDelete={deleteRecipe}
                onToggleFavorite={toggleRecipeFavorite}
                onAdd={() => setEditor({ type: 'recipe', item: null })}
              />
            ) : null}

            {tab === 'kalkulator' ? (
              <Mixer
                components={mix}
                onChange={setMix}
                onSaveAsDrink={saveMixAsDrink}
                canEdit={isAdmin}
              />
            ) : null}

            {tab === 'drinki' ? (
              <DrinkiView
                drinks={data.drinks}
                canEdit={isAdmin}
                onOpen={(drink) => setDetail({ type: 'drink', id: drink.id })}
                onEdit={(drink) => setEditor({ type: 'drink', item: drink })}
                onDelete={deleteDrink}
                onToggleFavorite={toggleDrinkFavorite}
                onAdd={() => setEditor({ type: 'drink', item: null })}
              />
            ) : null}
          </>
        )}
      </main>

      <footer className="footer">
        <div className="footer-inner">
          <div className="footer-copy">
            <span className="footer-brand">
              <Icon name="glass" size={16} /> Domowy Barek
            </span>
            <span className="footer-note">
              Przepisy są przechowywane na serwerze. Dodawać, edytować i usuwać może tylko
              właściciel barku — pozostali widzą widok tylko do odczytu.
            </span>
          </div>
          <InstallApp />
        </div>
      </footer>

      {isAdmin && editor?.type === 'recipe' ? (
        <RecipeForm
          recipe={editor.item}
          onSave={saveRecipe}
          onClose={() => setEditor(null)}
        />
      ) : null}

      {isAdmin && editor?.type === 'drink' ? (
        <DrinkForm drink={editor.item} onSave={saveDrink} onClose={() => setEditor(null)} />
      ) : null}

      {detailRecipe ? (
        <RecipeDetail
          recipe={detailRecipe}
          canEdit={isAdmin}
          onClose={() => setDetail(null)}
          onEdit={(recipe) => {
            setDetail(null)
            setEditor({ type: 'recipe', item: recipe })
          }}
          onDelete={deleteRecipe}
          onToggleFavorite={toggleRecipeFavorite}
        />
      ) : null}

      {detailDrink ? (
        <DrinkDetail
          drink={detailDrink}
          canEdit={isAdmin}
          onClose={() => setDetail(null)}
          onEdit={(drink) => {
            setDetail(null)
            setEditor({ type: 'drink', item: drink })
          }}
          onDelete={deleteDrink}
          onToggleFavorite={toggleDrinkFavorite}
        />
      ) : null}

      {loginOpen ? (
        <LoginModal onClose={() => setLoginOpen(false)} onSubmit={handleLogin} />
      ) : null}

      {toast ? (
        <div className="toast-wrap" aria-live="polite" aria-atomic="true">
          <div key={toast.id} className={`toast ${toast.tone}`} role="status">
            <Icon name={toast.tone === 'danger' ? 'close' : 'check'} size={16} />
            <span>{toast.message}</span>
          </div>
        </div>
      ) : null}
    </div>
  )
}
