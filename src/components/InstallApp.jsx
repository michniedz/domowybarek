import { useEffect, useState } from 'react'
import Icon from './Icon'
import Modal from './Modal'

function isInstalled() {
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  )
}

export default function InstallApp() {
  const [installed, setInstalled] = useState(isInstalled)
  const [promptEvent, setPromptEvent] = useState(null)
  const [helpOpen, setHelpOpen] = useState(false)

  useEffect(() => {
    const handlePrompt = (event) => {
      event.preventDefault()
      setPromptEvent(event)
    }
    const handleInstalled = () => {
      setInstalled(true)
      setPromptEvent(null)
    }

    window.addEventListener('beforeinstallprompt', handlePrompt)
    window.addEventListener('appinstalled', handleInstalled)

    const media = window.matchMedia?.('(display-mode: standalone)')
    const handleMode = () => setInstalled(isInstalled())
    media?.addEventListener?.('change', handleMode)

    return () => {
      window.removeEventListener('beforeinstallprompt', handlePrompt)
      window.removeEventListener('appinstalled', handleInstalled)
      media?.removeEventListener?.('change', handleMode)
    }
  }, [])

  if (installed) return null

  const install = async () => {
    if (!promptEvent) {
      setHelpOpen(true)
      return
    }

    promptEvent.prompt()
    try {
      const choice = await promptEvent.userChoice
      if (choice?.outcome === 'accepted') setInstalled(true)
    } finally {
      setPromptEvent(null)
    }
  }

  return (
    <>
      <button type="button" className="install-btn" onClick={install}>
        <Icon name="install" size={16} />
        Zainstaluj aplikację
      </button>

      {helpOpen ? (
        <Modal
          title="Zainstaluj Domowy Barek"
          subtitle="Aplikacja otworzy się bez paska przeglądarki i będzie działać offline."
          onClose={() => setHelpOpen(false)}
          footer={
            <button type="button" className="btn btn-primary" onClick={() => setHelpOpen(false)}>
              Rozumiem
            </button>
          }
        >
          <div className="install-help">
            <p>Dodaj barek do ekranu głównego albo pulpitu:</p>

            <div className="install-step">
              <span className="install-num">1</span>
              <div>
                <strong>Android — Chrome</strong>
                <p>Menu ⋮ → „Zainstaluj aplikację” lub „Dodaj do ekranu głównego”.</p>
              </div>
            </div>

            <div className="install-step">
              <span className="install-num">2</span>
              <div>
                <strong>iPhone / iPad — Safari</strong>
                <p>Przycisk Udostępnij → „Dodaj do ekranu początkowego” → Dodaj.</p>
              </div>
            </div>

            <div className="install-step">
              <span className="install-num">3</span>
              <div>
                <strong>Komputer</strong>
                <p>Ikona instalacji w pasku adresu lub menu ⋮ → „Zainstaluj Domowy Barek”.</p>
              </div>
            </div>

            <p className="hint">
              Po instalacji aplikacja uruchomi się w osobnym oknie. Przepisy i tak pochodzą z
              serwera, więc zawsze widzisz aktualną kolekcję.
            </p>
          </div>
        </Modal>
      ) : null}
    </>
  )
}
