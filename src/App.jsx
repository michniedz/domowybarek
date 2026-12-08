import { useCallback, useEffect, useMemo, useState } from 'react'
import BatchesView from './components/BatchesView'
import BatchForm from './components/BatchForm'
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
  clearSession,
  createBatch,
  deleteBatch as deleteBatchApi,
  fetchBatches,
  fetchData,
  loginAccount,
  loginAdmin,
  pushData,
  readCache,
  readSession,
  registerAccount,
  storeSession,
  updateBatch,
  writeCache,
} from './lib/api'
import { collectReminders, showReminderNotifications } from './lib/reminders'
import { toNum, uid, upsert } from './lib/utils'

const BASE_TABS = [
  { id: 'nalewki', label: 'Nalewki', icon: 'bottle' },
  { id: 'kalkulator', label: 'Kalkulator', icon: 'flask' },
  { id: 'drinki', label: 'Drinki', icon: 'glass' },
]

const BATCHES_TAB = { id: 'nastawy', label: 'Nastawy', icon: 'clock' }

export default function App() {
  const [data, setData] = useState(() => readCache() || { recipes: [], drinks: [] })
  const [serverState, setServerState] = useState('loading')
  const [offlineReason, setOfflineReason] = useState('')
  const [session, setSession] = useState(readSession)
  const [batches, setBatches] = useState([])
  const [tab, setTab] = useState('nalewki')
  const [editor, setEditor] = useState(null)
  const [batchEditor, setBatchEditor] = useState(null)
  const [pendingTrack, setPendingTrack] = useState(null)
  const [detail, setDetail] = useState(null)
  const [loginOpen, setLoginOpen] = useState(false)
  const [toast, setToast] = useState(null)
  const [mix, setMix] = useState([{ id: uid('mix'), name: 'Wódka', ml: '50', abv: '40' }])

  const isAdmin = session?.user?.role === 'admin'
  const isLogged = Boolean(session)

  const notify = useCallback((message, tone = 'success') => {
    setToast({ id: Date.now(), message, tone })
  }, [])

  useEffect(() => {
    if (!toast) return undefined
    const timer = setTimeout(() => setToast(null), 3800)
    return () => clearTimeout(timer)
  }, [toast])

  const expireSession = useCallback(() => {
    clearSession()
    setSession(null)
    setBatches([])
    setEditor(null)
    setDetail(null)
    setBatchEditor(null)
    setPendingTrack(null)
    setTab((current) => (current === 'nastawy' ? 'nalewki' : current))
    notify('Sesja wygasła — zaloguj się ponownie', 'danger')
  }, [notify])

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

  const loadBatches = useCallback(async () => {
    const token = session?.token
    if (!token) {
      setBatches([])
      return
    }

    try {
      const list = await fetchBatches(token)
      setBatches(list)
    } catch (error) {
      if (error?.status === 401) expireSession()
      else notify(error?.message || 'Nie udało się pobrać nastawów.', 'danger')
    }
  }, [session?.token, expireSession, notify])

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- pobranie nastawów po zalogowaniu
    loadBatches()
  }, [loadBatches])

  const reminders = useMemo(() => collectReminders(batches), [batches])

  useEffect(() => {
    if (!session || batches.length === 0) return
    showReminderNotifications(collectReminders(batches))
  }, [session, batches])

  const detailRecipe =
    detail?.type === 'recipe' ? data.recipes.find((item) => item.id === detail.id) : null
  const detailDrink =
    detail?.type === 'drink' ? data.drinks.find((item) => item.id === detail.id) : null
  const detailRecipeBatches = detailRecipe
    ? batches.filter((batch) => batch.recipeId === detailRecipe.id)
    : []

  /** Zapisuje cały stan przepisów na serwerze (tylko administrator). */
  const persist = async (next) => {
    if (!isAdmin) {
      notify('Tylko administrator może edytować przepisy', 'danger')
      return false
    }

    try {
      await pushData(next, session.token)
      setData(next)
      writeCache(next)
      setServerState('ready')
      return true
    } catch (error) {
      if (error?.status === 401) {
        expireSession()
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

  const saveMixAsDrink = () => {
    if (!isAdmin) {
      notify('Zapisywanie drinków jest dostępne tylko dla administratora', 'danger')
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

  const finishLogin = (nextSession, message) => {
    storeSession(nextSession)
    setSession(nextSession)
    setLoginOpen(false)
    notify(message)
    if (pendingTrack) {
      setBatchEditor({ recipe: pendingTrack, item: null })
      setPendingTrack(null)
    }
  }

  const handleUserLogin = async ({ email, password }) => {
    const nextSession = await loginAccount({ email, password })
    finishLogin(nextSession, `Zalogowano — witaj, ${nextSession.user.name}!`)
  }

  const handleUserRegister = async ({ name, email, password }) => {
    const nextSession = await registerAccount({ name, email, password })
    finishLogin(nextSession, `Konto utworzone — witaj, ${nextSession.user.name}!`)
  }

  const handleAdminLogin = async (password) => {
    const nextSession = await loginAdmin(password)
    finishLogin(nextSession, 'Zalogowano jako administrator')
  }

  const handleLogout = () => {
    clearSession()
    setSession(null)
    setBatches([])
    setEditor(null)
    setBatchEditor(null)
    setPendingTrack(null)
    setDetail(null)
    setTab((current) => (current === 'nastawy' ? 'nalewki' : current))
    notify('Wylogowano — tryb tylko do odczytu')
  }

  const openTrack = (recipe) => {
    if (!session) {
      setPendingTrack(recipe)
      setLoginOpen(true)
      return
    }
    setBatchEditor({ recipe, item: null })
  }

  const openNewBatch = () => {
    if (!session) {
      setLoginOpen(true)
      return
    }
    setBatchEditor({ recipe: null, item: null })
  }

  const openBatchEditor = (batch) => {
    if (!session) return
    const recipe = data.recipes.find((item) => item.id === batch.recipeId) || null
    setBatchEditor({ recipe, item: batch })
  }

  const saveBatch = async (payload) => {
    if (!session) {
      setLoginOpen(true)
      return
    }

    try {
      const saved = payload.id
        ? await updateBatch(session.token, payload)
        : await createBatch(session.token, payload)

      setBatches((current) => {
        const index = current.findIndex((item) => item.id === saved.id)
        if (index === -1) return [saved, ...current]
        const next = [...current]
        next[index] = saved
        return next
      })
      setBatchEditor(null)
      notify(payload.id ? 'Nastaw został zaktualizowany' : 'Dodano nastaw i przypomnienia')
    } catch (error) {
      if (error?.status === 401) expireSession()
      throw error
    }
  }

  const removeBatch = async (batch) => {
    if (!session) return
    if (
      !window.confirm(
        `Usunąć nastaw „${batch.name}” z ${batch.startedAt}? Przypomnienia również zostaną usunięte.`,
      )
    ) {
      return
    }

    try {
      await deleteBatchApi(session.token, batch.id)
      setBatches((current) => current.filter((item) => item.id !== batch.id))
      setBatchEditor((current) => (current?.item?.id === batch.id ? null : current))
      notify('Nastaw został usunięty', 'danger')
    } catch (error) {
      if (error?.status === 401) expireSession()
      else notify(error?.message || 'Nie udało się usunąć nastawu.', 'danger')
    }
  }

  const openRecipeFromBatch = (recipeId) => {
    const recipe = data.recipes.find((item) => item.id === recipeId)
    if (recipe) setDetail({ type: 'recipe', id: recipe.id })
    else notify('Ten przepis został usunięty z barku.', 'danger')
  }

  const tabs = isLogged
    ? [BASE_TABS[0], BATCHES_TAB, ...BASE_TABS.slice(1)]
    : BASE_TABS

  const showLoader =
    serverState === 'loading' && data.recipes.length === 0 && data.drinks.length === 0
  const hasData = data.recipes.length > 0 || data.drinks.length > 0
  const userInitial = session?.user?.name?.trim().charAt(0).toUpperCase() || '?'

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
            {tabs.map((item) => (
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
            {isLogged ? (
              <>
                <button
                  type="button"
                  className="btn btn-icon bell-btn"
                  onClick={() => setTab('nastawy')}
                  title={
                    reminders.length
                      ? `${reminders.length} przypomnień o nastawach`
                      : 'Moje nastawy'
                  }
                  aria-label="Moje nastawy i przypomnienia"
                >
                  <Icon name="bell" size={18} />
                  {reminders.length > 0 ? (
                    <span className="badge">{reminders.length}</span>
                  ) : null}
                </button>

                <button
                  type="button"
                  className={`user-chip ${isAdmin ? 'admin' : ''}`}
                  onClick={() => setTab('nastawy')}
                  title={session.user.email || session.user.name}
                >
                  <span className="user-avatar">{isAdmin ? 'A' : userInitial}</span>
                  <span className="user-name">
                    {isAdmin ? 'Administrator' : session.user.name}
                  </span>
                </button>

                <button
                  type="button"
                  className="btn btn-icon"
                  onClick={handleLogout}
                  title="Wyloguj się"
                  aria-label="Wyloguj się"
                >
                  <Icon name="logout" size={18} />
                </button>
              </>
            ) : (
              <button type="button" className="btn btn-login" onClick={() => setLoginOpen(true)}>
                <Icon name="lock" size={17} />
                <span>Zaloguj się</span>
              </button>
            )}

            {isAdmin && tab !== 'kalkulator' && tab !== 'nastawy' ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={openNew}
                aria-label={tab === 'drinki' ? 'Dodaj nowy drink' : 'Dodaj nową nalewkę'}
              >
                <Icon name="plus" size={18} />
                <span>{tab === 'drinki' ? 'Nowy drink' : 'Nowa nalewka'}</span>
              </button>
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

        {isLogged && reminders.length > 0 && tab !== 'nastawy' ? (
          <div className="notice reminder-notice" role="status">
            <Icon name="bell" size={18} />
            <span>
              Masz {reminders.length}{' '}
              {reminders.length === 1 ? 'przypomnienie' : 'przypomnienia'} o nastawach —{' '}
              {reminders[0].batch.name}: {reminders[0].text}
            </span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setTab('nastawy')}>
              Zobacz nastawy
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
                session={session}
                myBatches={batches}
                onOpen={(recipe) => setDetail({ type: 'recipe', id: recipe.id })}
                onEdit={(recipe) => setEditor({ type: 'recipe', item: recipe })}
                onDelete={deleteRecipe}
                onToggleFavorite={toggleRecipeFavorite}
                onTrack={openTrack}
                onLogin={() => setLoginOpen(true)}
                onOpenBatches={() => setTab('nastawy')}
                onAdd={() => setEditor({ type: 'recipe', item: null })}
              />
            ) : null}

            {tab === 'nastawy' && isLogged ? (
              <BatchesView
                batches={batches}
                recipes={data.recipes}
                reminders={reminders}
                onAdd={openNewBatch}
                onEdit={openBatchEditor}
                onDelete={removeBatch}
                onOpenRecipe={openRecipeFromBatch}
                onNotify={notify}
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
              Przepisy przechowujemy na serwerze. Administrator zarządza kolekcją, a zalogowani
              użytkownicy prowadzą własne nastawy i otrzymują przypomnienia o terminach.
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

      {batchEditor && isLogged ? (
        <BatchForm
          batch={batchEditor.item}
          recipe={batchEditor.recipe}
          recipes={data.recipes}
          onSave={saveBatch}
          onClose={() => setBatchEditor(null)}
        />
      ) : null}

      {detailRecipe ? (
        <RecipeDetail
          recipe={detailRecipe}
          canEdit={isAdmin}
          userBatches={detailRecipeBatches}
          onClose={() => setDetail(null)}
          onEdit={(recipe) => {
            setDetail(null)
            setEditor({ type: 'recipe', item: recipe })
          }}
          onDelete={deleteRecipe}
          onToggleFavorite={toggleRecipeFavorite}
          onTrack={isLogged ? openTrack : undefined}
          onEditBatch={isLogged ? openBatchEditor : undefined}
          onLogin={!isLogged ? () => openTrack(detailRecipe) : undefined}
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
        <LoginModal
          onClose={() => {
            setLoginOpen(false)
            setPendingTrack(null)
          }}
          onUserLogin={handleUserLogin}
          onUserRegister={handleUserRegister}
          onAdminLogin={handleAdminLogin}
        />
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
