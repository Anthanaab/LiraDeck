import { profileKeys } from '../deckKeys.js'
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
              (value > 0 ? ' motion-safe:transition-transform duration-[300ms] ease-linear' : '')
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
  const [slot, setSlot] = useState(1)
  const [screens, setScreens] = useState([])
  const [display, setDisplay] = useState('')
  async function refreshScreens() {
    const list = await api.screens()
    setScreens(list)
    setDisplay((id) => (list.some((d) => String(d.id) === id) ? id : ''))
  }
  const [networks, setNetworks] = useState([])
  const [address, setAddress] = useState('')
  const [shareSlot, setShareSlot] = useState(0)
  const [lanBusy, setLanBusy] = useState(false)
  const [remoteMessage, setRemoteMessage] = useState('')
  async function toggleRemote(id) {
    setRemoteMessage('')
    setWaiting(true)
    try {
      const message = await api.lanActions(id)
      setRemoteMessage(message === false ? 'Confirmation locale requise.' : message)
    } catch {
      setRemoteMessage('Impossible de modifier les commandes de cet écran.')
    } finally {
      setWaiting(false)
    }
  }
  const [lanError, setLanError] = useState(false)
  const lan = data.lan
  async function refreshNetworks() {
    const list = await api.lanList()
    setNetworks(list)
    setAddress((previous) => (list.some((d) => d.address === previous) ? previous : list[0]?.address || ''))
  }
  async function toggleLan() {
    setLanBusy(true)
    setLanError(false)
    try {
      if (lan) await api.lanStop()
      else setLanError(!(await api.lanStart(address, shareSlot)))
    } catch {
      setLanError(true)
    } finally {
      setLanBusy(false)
    }
  }
  const [notice, setNotice] = useState('')
  const [waiting, setWaiting] = useState(false)
  const [allowAPI, setAllowAPI] = useState(true)
  const [manual, setManual] = useState(false)
  const [keys, setKeys] = useState('')
  const ready = !data.simulation && data.status === 'Flux actif'
  useEffect(() => {
    if (!ready) {
      setNotice('')
      setManual(false)
      setKeys('')
      setAllowAPI(true)
    }
  }, [ready])

  function loadProfileKeys() {
    const saved = profileKeys(localStorage, slot)
    if (!saved.length) return setNotice('Aucune touche enregistrée dans ce profil.')
    if (saved.length > 24)
      return setNotice('Le profil dépasse 24 touches. Saisis celles à autoriser pour cette session.')
    setNotice('')
    setKeys(saved.join(', '))
  }
  async function enable() {
    setWaiting(true)
    try {
      const error = await api.enable(allowAPI, manual ? keys : undefined)
      setNotice(error)
      if (!error) {
        setManual(false)
        setKeys('')
        setAllowAPI(true)
      }
    } catch {
      setNotice('Activation impossible. Vérifie la connexion au jeu.')
    } finally {
      setWaiting(false)
    }
  }
  useEffect(() => {
    let alive = true
    async function read() {
      const started = performance.now()
      const current = await api.snapshot()
      if (alive && current)
        setData({ ...current, roundTrip: Math.round((performance.now() - started) * 10) / 10 })
    }
    refreshScreens()
    refreshNetworks()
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
    const request = api.start(input.value, event.currentTarget.elements.remember?.checked === true)
    input.value = ''
    await request
  }

  return (
    <section className="deck-console h-full overflow-auto px-6 py-6 text-lira-text">
      <SharedStyles />
      <div className="mx-auto max-w-5xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs uppercase tracking-widest text-lira-accent">
              Lira Deck · Compatible avec Star Citizen · Non officiel
            </div>
            <h1 className="mt-1 text-3xl font-semibold">Cockpit</h1>
          </div>
        </div>
        <div className="deck-banner rounded-2xl">
          <div className="relative overflow-hidden p-6">
            <img src="./deck/altair.svg" alt="" />
            <div className="relative max-w-[62%]">
              <h2 className="my-2 text-3xl font-semibold tracking-tight">
                Lira <span className="font-light text-lira-accent">Deck</span>
              </h2>
              <p className="mb-4 text-sm text-slate-300">
                Personnalise tes HUD, tes boutons et tes pages. Choisis un numéro différent pour chaque
                fenêtre à afficher sur tes écrans.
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
          <div
            className="relative border-t border-cyan-900 bg-slate-950/60 px-6 py-4 text-sm space-y-3"
            aria-live="polite"
          >
            <button type="button" className={btn} onClick={() => api.configureKeys(slot)}>
              Configurer les touches
            </button>
            {!ready ? (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <strong className="text-slate-200">En attente du jeu</strong>
                <span className="text-slate-400">
                  {data.simulation
                    ? 'Simulation en lecture seule. Connecte le jeu pour activer les commandes.'
                    : 'Connecte le jeu et prends les commandes d’un vaisseau.'}
                </span>
              </div>
            ) : data.controls ? (
              <div className="flex flex-wrap items-center gap-3">
                <div className="min-w-0 flex-auto">
                  <strong className="block text-emerald-300">Commandes actives</strong>
                  <p className="text-slate-300">
                    Actions API · {data.controls.actions.length} · Clavier manuel{' '}
                    {data.controls.manualKeys.join(', ') || 'désactivé'}
                  </p>
                </div>
                <button type="button" className={btn} onClick={api.lock}>
                  Verrouiller les commandes
                </button>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    className="rounded-lg bg-amber-300 px-4 py-2 font-semibold text-slate-950 hover:bg-amber-200 disabled:opacity-50"
                    disabled={waiting || (!allowAPI && !manual) || (manual && !keys.trim())}
                    data-sc-enable=""
                    onClick={enable}
                  >
                    {waiting ? 'Activation…' : 'Activer les commandes'}
                  </button>
                  <span className="text-slate-300">
                    {!allowAPI && !manual
                      ? 'Choisis au moins une option.'
                      : manual && !keys.trim()
                        ? 'Indique les touches à autoriser.'
                        : 'Autorisation valable pour cette session sur ce PC.'}
                  </span>
                </div>
                <fieldset disabled={waiting} className="flex flex-wrap gap-x-5 gap-y-2">
                  <legend className="sr-only">Commandes de Lira Deck</legend>
                  <label className="block">
                    <input
                      type="checkbox"
                      checked={allowAPI}
                      onChange={(e) => setAllowAPI(e.target.checked)}
                    />{' '}
                    Actions hors combat proposées par le jeu (API)
                  </label>
                  <label className="block">
                    <input type="checkbox" checked={manual} onChange={(e) => setManual(e.target.checked)} />{' '}
                    Clavier manuel (Windows x64, hors API)
                  </label>
                </fieldset>
                {manual && (
                  <>
                    <p className="text-amber-300">
                      Autorisation de CIG non confirmée. Garde Star Citizen au premier plan et le chat fermé.
                      Lira ignore quelle action est liée à chaque touche dans le jeu.
                    </p>
                    <label className="block">
                      Touches autorisées
                      <input
                        className="block w-full bg-slate-900 rounded p-2"
                        value={keys}
                        maxLength={800}
                        onChange={(e) => setKeys(e.target.value)}
                        placeholder="N, L, Ctrl+G"
                      />
                    </label>
                    <button className={btn} type="button" onClick={loadProfileKeys}>
                      Reprendre les touches du cockpit {slot}
                    </button>
                    <p>
                      Jusqu’à 24 raccourcis séparés par des virgules. A–Z, 0–9, F1–F12, Tab ou Space, avec
                      Ctrl, Maj ou Alt.
                    </p>
                  </>
                )}

                {notice && (
                  <p role="alert" className="text-amber-300">
                    {notice}
                  </p>
                )}
              </>
            )}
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
          <div className="flex flex-wrap gap-2">
            <select
              className="persona-btn"
              aria-label="Écran des jauges"
              value={display}
              onChange={(e) => setDisplay(e.target.value)}
            >
              <option value="">Écran automatique</option>
              {screens.map((d, i) => (
                <option key={d.id} value={d.id}>
                  {d.label || 'Écran ' + (i + 1)} · {d.size.width} × {d.size.height}
                </option>
              ))}
            </select>
            <button className={btn} onClick={refreshScreens}>
              Actualiser les écrans
            </button>
            <button
              type="button"
              className="persona-btn"
              onClick={() => api.openPanel(display === '' ? undefined : Number(display))}
            >
              Ouvrir les jauges ↗
            </button>
          </div>
          <details className="w-full text-slate-300">
            <summary className="cursor-pointer">Autre option · écran sans fil Windows</summary>
            <p>
              Sur ton deuxième PC compatible Miracast, active « Projection sur ce PC » et ouvre Affichage sans
              fil. Sur le PC de jeu, fais Windows + K et choisis ton écran. Avec Windows + P, sélectionne
              Étendre. Actualise les écrans ici, choisis le deuxième écran et ouvre les jauges. Affiche-les
              uniquement sur ton propre périphérique.
            </p>
          </details>
        </div>
        <div className="module space-y-3 text-sm">
          <h2 className="font-semibold text-base">Connexion au jeu</h2>
          <p>
            LiraOS et Lira Deck sont gratuits, indépendants et non officiels. Ils ne sont affiliés ni à Cloud
            Imperium Games (CIG), ni à Roberts Space Industries (RSI), ni à l’équipe de Star Citizen. CIG et
            RSI ne les approuvent pas et n’en assurent pas le support.
          </p>
          <p>
            Connexion au jeu sur ce PC uniquement. Le partage facultatif par URL montre uniquement une image
            des jauges ou du cockpit sur tes écrans locaux confirmés. Dans les options du jeu, sélectionne{' '}
            <b>Local Only</b> et active <b>Game Telemetry</b>. Pour les boutons API, active aussi{' '}
            <b>Game Telemetry Actions</b>.
          </p>
          <form onSubmit={connect} autoComplete="off" className="flex flex-wrap items-center gap-2">
            <input
              type="password"
              className="input min-w-48 flex-1"
              name="phrase"
              spellCheck={false}
              aria-label="Phrase de télémétrie"
              placeholder={
                data.phraseState?.saved
                  ? 'Phrase mémorisée · laisser vide pour la réutiliser'
                  : 'Game Telemetry Passphrase'
              }
              maxLength={128}
              required={!data.phraseState?.saved}
              autoComplete="off"
            />
            <button className={btn} type="submit">
              Connecter au jeu
            </button>
            <button
              className={btn}
              type="button"
              disabled={!data.active && data.retryIn == null}
              onClick={api.disconnect}
            >
              Déconnecter
            </button>
            {data.phraseState?.available && (
              <label className="w-full">
                <input type="checkbox" name="remember" /> Mémoriser la nouvelle phrase avec mon compte Windows
                après connexion
              </label>
            )}
            {data.phraseState?.saved && (
              <>
                <span>Phrase mémorisée · laisse le champ vide pour la réutiliser.</span>
                <button type="button" className={btn} onClick={api.forgetPhrase}>
                  Oublier la phrase
                </button>
              </>
            )}
            {data.phraseState?.error && <span role="alert">{data.phraseState.error}</span>}
          </form>
          <p className="text-xs text-slate-400">
            Sans mémorisation, la phrase reste en mémoire uniquement · 127.0.0.1:2942 · En cas de coupure,
            Lira tente de se reconnecter cinq fois. Déconnecter annule les essais. Les commandes restent
            verrouillées après une coupure.
          </p>
        </div>
        <div role="status" className="flex items-center gap-3 text-sm">
          <span className={data.simulation ? 'text-amber-400' : 'text-lira-accent'}>
            {data.simulation ? 'SIMULATION' : 'JEU LOCAL'}
          </span>
          {data.status}
          {data.retryIn != null && <span>Nouvel essai dans {data.retryIn} s</span>}
        </div>
        {data.frameAge != null && (
          <div className="flex flex-wrap gap-4 text-xs tabular-nums text-slate-300">
            <span>Fréquence · {data.hz ?? '—'} Hz</span>
            <span>Dernière trame · {data.frameAge} ms</span>
            <span title="Aller-retour entre l’interface et le processus local de Lira">
              Latence locale Lira · {data.roundTrip} ms
            </span>
          </div>
        )}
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
          <h2 className="font-semibold text-base">Écran réseau · Jauges et cockpit par URL</h2>
          <p>
            Connecte le jeu ou choisis « En vol ». Sur ton réseau privé, associe uniquement tes propres écrans
            de simulateur. Chaque écran confirmé démarre en lecture seule. Pour commander, active Game
            Telemetry Actions dans le jeu puis autorise l’écran ici. Seuls les poussoirs et leviers associés à
            l’API sont utilisables. Réserve ce mode à tes appareils de confiance. Le changement de source
            coupe le partage. Cette utilisation sur PC autonome reste à confirmer auprès de RSI.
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
              <select
                aria-label="Contenu partagé"
                className="persona-btn"
                value={shareSlot}
                onChange={(e) => setShareSlot(Number(e.target.value))}
              >
                <option className="bg-slate-900" value="0">
                  Jauges seules
                </option>
                {Array.from({ length: 8 }, (_, i) => (
                  <option className="bg-slate-900" key={i} value={i + 1}>
                    Jauges + cockpit {i + 1}
                  </option>
                ))}
              </select>
              <button className={btn} onClick={refreshNetworks}>
                Actualiser
              </button>
              {!address && <span>Aucune adresse IPv4 privée disponible.</span>}
            </div>
          )}
          {!!(lan?.slot ?? shareSlot) && (
            <p>
              Cockpit {lan?.slot ?? shareSlot} · Les pages et libellés du profil Jeu local enregistré sont
              visibles sur chaque écran, sans images personnelles ni affectations de touches. Chaque écran
              choisit sa page.
            </p>
          )}
          <button
            className={btn}
            disabled={lanBusy || (!lan && (data.status !== 'Flux actif' || !address))}
            data-sc-share=""
            onClick={toggleLan}
          >
            {lanBusy ? 'Patiente…' : lan ? 'Arrêter le partage réseau' : 'Activer le partage réseau'}
          </button>
          {lanError && <p role="alert">Partage impossible. Vérifie l’interface et le port TCP 2944.</p>}
          {lan && (
            <>
              <p>
                Sur le second PC, ouvre <b className="select-text text-lira-accent">{lan.url}</b>
              </p>
              <details className="space-y-2">
                <summary className="cursor-pointer">Afficher le QR code de connexion</summary>
                <QRCodeSVG
                  value={lan.url}
                  size={188}
                  marginSize={4}
                  level="M"
                  title="Adresse HTTPS de l’écran"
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
              {remoteMessage && (
                <p role="alert" className="text-amber-300">
                  {remoteMessage}
                </p>
              )}
              {lan.slot > 0 && (
                <p>
                  {!ready
                    ? 'Simulation ou jeu indisponible · lecture seule.'
                    : data.controls && !data.controls.actions.length
                      ? 'Clavier seul · verrouille les commandes locales pour passer à l’API.'
                      : 'Dans le profil Jeu local du cockpit ' +
                        lan.slot +
                        ', associe une action du jeu à un poussoir ou un levier puis enregistre. Les touches PC restent locales.'}
                </p>
              )}
              {lan.clients.map((c) => (
                <div key={c.id} className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    {c.peer} · {c.id.slice(0, 8)} ·{' '}
                    {c.approved
                      ? c.actions
                        ? 'Actions API autorisées'
                        : 'Lecture seule'
                      : 'Compare cet identifiant sur les deux écrans'}
                  </span>
                  {c.approved && !!lan.slot && (
                    <button
                      className={btn}
                      disabled={
                        waiting ||
                        (!c.actions && (!ready || (!!data.controls && !data.controls.actions.length)))
                      }
                      data-activate={String(!data.controls)}

                      data-sc-remote={c.id}
                      data-enable={String(!c.actions)}
                      onClick={() => toggleRemote(c.id)}
                    >
                      {c.actions
                        ? 'Retirer les actions'
                        : !data.controls
                          ? 'Activer l’API et autoriser cet écran'
                          : 'Autoriser les actions sur cet écran'}
                    </button>
                  )}
                  {!c.approved && (
                    <button className={btn} data-sc-screen={c.id} onClick={() => api.lanApprove(c.id)}>
                      Confirmer cet écran
                    </button>
                  )}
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
              <button className={btn} onClick={api.lanReset}>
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
      </div>
    </section>
  )
}
