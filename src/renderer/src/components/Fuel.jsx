import { QRCodeSVG } from 'qrcode.react'
import { SharedStyles } from './settingsUI.jsx'
import { useEffect, useState } from 'react'

function Gauge({ label, value, color }) {
  const percent = value == null ? null : Math.round(value * 100)
  return (
    <div className="module">
      <div className="mb-3 flex items-center justify-between gap-3">
        <span>{label}</span>
        <strong className="text-2xl tabular-nums">{percent == null ? '—' : percent + ' %'}</strong>
      </div>
      {percent == null ? (
        <div className="h-3 border-y border-dashed border-lira-muted" aria-label="Indisponible" />
      ) : (
        <div
          role="meter"
          aria-label={label}
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
          className="h-3 overflow-hidden rounded bg-lira-border"
        >
          <div
            className={
              'h-full origin-left ' +
              color +
              (value > 0 ? ' motion-safe:transition-transform duration-200 ease-linear' : '')
            }
            style={{ transform: 'scaleX(' + value + ')' }}
          />
        </div>
      )}
    </div>
  )
}

const api = window.api.starCitizen
const btn = 'persona-btn disabled:opacity-40 aria-pressed:text-lira-accent'
const modes = ['En vol', 'Réservoirs vides', 'Sans réservoir quantique', 'À pied', 'Figer le flux']

export default function Fuel() {
  const [data, setData] = useState({ status: 'Déconnecté' })
  const [code, setCode] = useState(null)
  const [slot, setSlot] = useState(1)
  const [allowAPI, setAllowAPI] = useState(true)
  const [networks, setNetworks] = useState([])
  const [address, setAddress] = useState('')
  const [lanBusy, setLanBusy] = useState(false)
  const [lanError, setLanError] = useState(false)
  const [devices, setDevices] = useState([])
  const lan = data.lan
  async function refreshNetworks() {
    const list = await api.lanList()
    setNetworks(list)
    setAddress(list[0]?.address || '')
  }
  async function toggleLan() {
    setLanBusy(true)
    setDevices([])
    setLanError(false)
    try {
      if (lan) await api.lanStop()
      else setLanError(!(await api.lanStart(address)))
    } catch {
      setLanError(true)
    } finally {
      setLanBusy(false)
    }
  }
  useEffect(() => {
    setDevices([])
  }, [lan?.peer])
  const [allowUSB, setAllowUSB] = useState(false)
  const [shortcuts, setShortcuts] = useState('')
  const [notice, setNotice] = useState('')
  const [waiting, setWaiting] = useState(false)
  async function enable() {
    setWaiting(true)
    try {
      setNotice(
        await api.enable({
          api: allowAPI,
          devices,
          usb: !!code && allowUSB,
          keys: shortcuts
        })
      )
    } finally {
      setWaiting(false)
    }
  }
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let alive = true
    async function read() {
      const current = await api.snapshot()
      if (alive && current) setData(current)
    }
    refreshNetworks()
    api.usbCode().then(setCode)
    read()
    const timer = setInterval(read, 200)
    return () => {
      alive = false
      clearInterval(timer)
    }
  }, [])

  async function connect(event) {
    event.preventDefault()
    const input = event.currentTarget.elements.phrase
    const request = api.start(input.value)
    input.value = ''
    await request
  }

  async function toggleUsb() {
    if (code) {
      await api.usbStop()
      setAllowUSB(false)
      setCode(null)
    } else {
      const next = await api.usbStart()
      setFailed(!next)
      setCode(next)
    }
  }

  return (
    <section className="deck-console h-full overflow-auto px-6 py-6 text-lira-text">
      <SharedStyles />
      <div className="mx-auto max-w-5xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs uppercase tracking-widest text-lira-accent">
              Star Citizen &nbsp; / &nbsp; Instruments de vol
            </div>
            <h1 className="mt-1 text-3xl font-semibold">Cockpit</h1>
          </div>
        </div>
        <div className="deck-banner rounded-2xl p-6">
          <img src="./deck/altair.svg" alt="" />
          <div className="relative max-w-[62%]">
            <div className="font-mono text-xs uppercase tracking-widest text-amber-300">
              {data.controls ? 'Commandes autorisées' : 'Commandes verrouillées'}
            </div>
            <h2 className="my-2 text-3xl font-semibold tracking-tight">
              Lira <span className="font-light text-lira-accent">Deck</span>
            </h2>
            <p className="mb-4 text-sm text-slate-300">
              Personnalise tes HUD, tes boutons et tes pages. Choisis un numéro différent pour chaque fenêtre
              à afficher sur tes écrans.
            </p>
            <label className="persona-btn relative mr-2 inline-flex items-center gap-3 focus-within:ring-2 focus-within:ring-lira-accent">
              <span aria-hidden="true">Cockpit {slot} ▾</span>
              <select
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                aria-label="Fenêtre du Deck"
                value={slot}
                onChange={(event) => setSlot(Number(event.target.value))}
              >
                {Array.from({ length: 8 }, (_, i) => (
                  <option className="bg-slate-900" key={i} value={i + 1}>
                    Cockpit {i + 1}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="rounded-lg bg-lira-accent px-4 py-2 font-semibold text-lira-bg"
              onClick={() => api.openDeck(slot)}
            >
              Ouvrir Lira Deck {slot} ↗
            </button>
          </div>
        </div>
        <div className="module flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-60 flex-1">
            <h2 className="font-semibold">Instruments de vol · Lecture seule</h2>
            <p className="text-sm text-slate-400">
              Affiche les deux carburants, le boost, la vitesse, le cap et l’altitude sans boutons de
              commande.
            </p>
          </div>
          <button type="button" className="persona-btn" onClick={api.openPanel}>
            Ouvrir les jauges ↗
          </button>
        </div>
        <div className="module space-y-3 text-sm">
          <h2 className="font-semibold text-base">Connexion au jeu</h2>
          <p>
            Dans les options du jeu, sélectionne <b>Local Only</b> et active <b>Game Telemetry</b>. Pour les
            boutons API, active aussi <b>Game Telemetry Actions</b>.
          </p>
          <form onSubmit={connect} autoComplete="off" className="flex flex-wrap items-center gap-2">
            <input
              type="password"
              className="input min-w-48 flex-1"
              name="phrase"
              aria-label="Phrase de télémétrie"
              placeholder="Game Telemetry Passphrase"
              maxLength={128}
              required
              autoComplete="off"
            />
            <button className={btn} type="submit">
              Connecter au jeu
            </button>
            <button className={btn} type="button" disabled={!data.active} onClick={api.disconnect}>
              Déconnecter
            </button>
          </form>
          <p className="text-xs text-slate-400">
            Phrase en mémoire uniquement · 127.0.0.1:2942 · Le flux reste actif en changeant d’onglet.
          </p>
        </div>
        <div role="status" className="flex items-center gap-3 text-sm">
          <span className={data.simulation ? 'text-amber-400' : 'text-lira-accent'}>
            {data.simulation ? 'SIMULATION' : 'JEU LOCAL'}
          </span>
          {data.status}
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <Gauge
            key={data.model + String(data.simulation)}
            label="Hydrogène"
            value={data.hydrogen}
            color="bg-lira-accent"
          />
          <Gauge
            key={'qt' + data.model + String(data.simulation)}
            label="Carburant quantique"
            value={data.quantum}
            color="bg-lira-accent2"
          />
        </div>
        <p className="text-sm text-slate-400">Un tiret indique une valeur indisponible.</p>
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-2 text-sm">Simulation</span>
          {modes.map((name) => (
            <button
              key={name}
              className={btn}
              aria-pressed={data.mode === name}
              disabled={(!data.simulation && data.active) || (!data.simulation && name === 'Figer le flux')}
              onClick={() => api.simulate(name)}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="module space-y-3 text-sm">
          <h2 className="font-semibold text-base">Lira Deck · Second PC</h2>
          <p className="text-slate-400">
            Partage HTTPS sur ton réseau privé uniquement. Le second PC démarre en lecture seule. La fermeture
            du partage révoque son accès.
          </p>
          {!lan && (
            <div className="flex flex-wrap gap-2 items-center">
              <select
                aria-label="Interface réseau"
                className="persona-btn"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              >
                {networks.map((n) => (
                  <option className="bg-slate-900" key={n.address} value={n.address}>
                    {n.name} · {n.address}
                  </option>
                ))}
              </select>
              <button className={btn} onClick={refreshNetworks}>
                Actualiser
              </button>
              {!address && <span>Aucune adresse IPv4 privée disponible.</span>}
            </div>
          )}
          <button className={btn} disabled={lanBusy || (!lan && !address)} onClick={toggleLan}>
            {lanBusy ? 'Patiente…' : lan ? 'Arrêter le partage réseau' : 'Activer le partage réseau'}
          </button>
          {lanError && <p role="alert">Partage impossible. Vérifie l’interface et le port TCP 2944.</p>}
          {lan && (
            <>
              <p>
                Sur le second PC, ouvre <b className="select-text text-lira-accent">{lan.url}</b>
              </p>
              <details className="space-y-2">
                <summary className="cursor-pointer">Afficher le QR code du Deck</summary>
                <QRCodeSVG
                  value={lan.url}
                  size={188}
                  marginSize={4}
                  level="M"
                  title="Adresse HTTPS de Lira Deck"
                />
                <p>
                  Scanne avec la tablette sur le même réseau. Vérifie l’empreinte puis saisis le code à usage
                  unique. Le QR code contient uniquement l’adresse.
                </p>
              </details>
              <p>
                Certificat local auto-signé. Avant de saisir le code, compare son empreinte SHA-256 dans le
                navigateur. En cas de différence, ferme la page.
              </p>
              <code className="block select-text break-all text-xs">{lan.fingerprint}</code>
              {lan.clients.map((c) => (
                <div key={c.id} className="flex items-center justify-between gap-2">
                  <span>
                    {c.peer} · {c.id.slice(0, 6)} ·{' '}
                    {c.control && data.controls?.lan ? 'Commandes autorisées' : 'Lecture seule'}
                  </span>
                  <button className={btn} onClick={() => api.lanRevoke(c.id)}>
                    Déconnecter
                  </button>
                </div>
              ))}
              {lan.code ? (
                <p>
                  Code à usage unique · 5 minutes ·{' '}
                  <strong className="select-text tracking-widest">{lan.code}</strong>
                </p>
              ) : (
                lan.clients.length < 8 && (
                  <button className={btn} onClick={() => api.lanInvite()}>
                    Ajouter un appareil
                  </button>
                )
              )}
              <button
                className={btn}
                onClick={() => {
                  setDevices([])
                  api.lanReset()
                }}
              >
                {lan.peer ? 'Déconnecter et renouveler le code' : 'Renouveler le code'}
              </button>
              <p className="text-xs text-slate-400">
                Jusqu’à huit appareils. Chaque ajout utilise un code distinct. Renouveler pour tous coupe les
                sessions. Arrêt après 8 h maximum. Si Windows le demande, autorise uniquement les réseaux
                privés.
              </p>
            </>
          )}
        </div>
        <div className="module space-y-3 text-sm">
          <h2 className="font-semibold text-base">Commandes de Lira Deck</h2>
          {data.controls ? (
            <>
              <p>
                {data.controls.actions.length} actions API · {data.controls.keys.length} raccourcis · PC
                {data.controls.usb ? ' + USB' : ''}
                {data.controls.lan ? ' + réseau local' : ''}
              </p>
              <button type="button" className={btn} onClick={api.lock}>
                Verrouiller les commandes
              </button>
            </>
          ) : (
            <>
              <p className="text-slate-400">
                Connecte le jeu et prends les commandes du vaisseau. Autorise les méthodes souhaitées pour
                cette session, puis affecte tes boutons en mode Édition.
              </p>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={allowAPI} onChange={(e) => setAllowAPI(e.target.checked)} />{' '}
                Actions proposées par le jeu
              </label>
              <label className="block">
                Raccourcis Windows autorisés, séparés par des virgules
                <input
                  className="input mt-2"
                  placeholder="Ex. N, L, Ctrl+G, Tab (vide pour désactiver)"
                  value={shortcuts}
                  maxLength={400}
                  onChange={(e) => setShortcuts(e.target.value)}
                />
              </label>
              <p className="text-xs text-slate-400">
                Clavier expérimental sur Windows x64, hors API RSI. Compatibilité à confirmer. Star Citizen
                doit être au premier plan. Ferme le chat du jeu avant un appui. Aucun enchaînement
                automatique.
              </p>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  disabled={!code}
                  checked={!!code && allowUSB}
                  onChange={(e) => setAllowUSB(e.target.checked)}
                />{' '}
                Autoriser aussi la tablette avec son code USB {code ? '' : '(active le partage ci-dessous)'}
              </label>
              {lan?.clients.map((c) => (
                <label key={c.id} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={devices.includes(c.id)}
                    onChange={(e) =>
                      setDevices(e.target.checked ? [...devices, c.id] : devices.filter((id) => id !== c.id))
                    }
                  />
                  Autoriser les commandes du second PC ({c.peer} · {c.id.slice(0, 6)})
                </label>
              ))}
              <button
                className={btn}
                disabled={waiting || data.simulation || data.status !== 'Flux actif'}
                onClick={enable}
              >
                {waiting ? 'Connexion…' : 'Autoriser les commandes'}
              </button>
              {notice && (
                <p role="alert" className="text-amber-300">
                  {notice}
                </p>
              )}
            </>
          )}
        </div>
        <div className="module space-y-3 text-sm">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-semibold">Tablette Android · USB</h2>
            <button className={btn} onClick={toggleUsb}>
              {code ? 'Couper le partage' : 'Activer le partage USB'}
            </button>
          </div>
          <p className="text-slate-400">
            Partage local en lecture seule par défaut. Couper le partage verrouille aussi les commandes du PC.
          </p>
          {code && (
            <>
              <p>Redirige le port USB avec Android Platform Tools sur le PC.</p>
              <code className="block select-text text-lira-accent">adb reverse tcp:2943 tcp:2943</code>
              <p>
                Sur la tablette, ouvre <b>http://127.0.0.1:2943</b> et saisis le code temporaire{' '}
                <strong className="select-text font-mono tracking-widest text-lira-accent">{code}</strong>.
              </p>
              <p>
                Lira Deck · utilise le même code USB ·{' '}
                <b className="select-text">http://127.0.0.1:2943/deck/</b>
              </p>
            </>
          )}
          {failed && <p role="alert">Partage impossible. Vérifie que le port local 2943 est libre.</p>}
        </div>
      </div>
    </section>
  )
}
