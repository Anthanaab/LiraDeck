import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import './DeckStudio.css'

import { RigControls } from './RigControls.jsx'
import { rigLibrary } from '../lib/rigs.js'
const slots = Array.from({ length: 8 }, (_, i) => i + 1)

function Mini({ screen, active, onClick, preview, monitor }) {
  const { slot, page } = screen
  const entry = screen.book.entries[preview?.active] || screen.entry
  const layout = preview?.layout || entry.layout
  const index = preview?.page ?? page
  const d = layout.details[index]
  return (
    <button aria-pressed={active} onClick={onClick} title={entry.name + ' · ' + d.name}>
      <span>0{slot}</span>
      <b>{entry.name}</b>
      <i aria-hidden="true">
        {monitor?.image ? (
          <img alt="" src={monitor.image} />
        ) : (
          <>
            {d.boxes.map(
              (box, i) =>
                !d.hidden?.includes(i) && (
                  <i
                    key={i}
                    style={{
                      left: box.x + '%',
                      top: box.y + '%',
                      width: box.w + '%',
                      height: box.h + '%',
                      zIndex: box.z || 0
                    }}
                    className={i < layout.pages[index].length ? 'key' : ''}
                  />
                )
            )}
          </>
        )}
      </i>
      <small>{d.name || 'Page ' + (index + 1)}</small>
      <small className="studioStatus" data-state={monitor?.status || 'Déconnecté'}>
        {monitor?.status || 'Déconnecté'}
      </small>
    </button>
  )
}
export function DeckStudio({ request, onSlot, close, clients, data }) {
  const dialog = useRef(null),
    frame = useRef(null),
    deck = useRef(null)
  const [screens, setScreens] = useState([])
  const [slot, setSlot] = useState(request.slot)
  const [mode, setMode] = useState('edit')
  const [category, setCategory] = useState('personal')
  const [ships, setShips] = useState(false)
  function closeShips() {
    dialog.current.querySelector('.rigControls').open = false
  }
  function libraryButton(tab, label) {
    return (
      <button
        aria-pressed={!ships && mode === 'profiles' && category === tab}
        onClick={() => {
          closeShips()
          send('library', { tab })
        }}
      >
        {label}
      </button>
    )
  }
  const [target, setTarget] = useState(request)
  const previousRequest = useRef(request)
  const shares = useRef(new Map())
  const inGame = data.status === 'Flux actif' && !data.simulation
  const context = JSON.stringify({
    connected: inGame,
    model: inGame ? data.model : null,
    manufacturer: inGame ? data.manufacturer : null,
    actions: inGame ? data.controls?.actions?.map(({ name, group }) => ({ name, group })) : null
  })
  const loadContext = () => send('context', JSON.parse(context))
  useEffect(loadContext, [context])
  useEffect(() => {
    if (previousRequest.current === request) return
    previousRequest.current = request
    if (mode !== 'edit' || draft) {
      setNotice('Termine la modification en cours avant de changer de poste.')
      return
    }
    setTarget(request)
    setSlot(request.slot)
    setVersion((n) => n + 1)
  }, [request])
  useEffect(() => onSlot(slot), [slot])
  useEffect(() => {
    if (request.configurations && screens.length && dialog.current)
      dialog.current.querySelector('.rigControls').open = true
  }, [request, screens.length])
  const [draft, setDraft] = useState(null)
  const [notice, setNotice] = useState('')
  const [monitors, setMonitors] = useState([])
  const [night, setNight] = useState(() => !!localStorage.getItem('lira-studio-night'))
  const liveModel = inGame ? data.model : ''
  const clipboard = useRef(null)
  const [version, setVersion] = useState(0)
  const current = screens[slot - 1]
  const previewing = !!draft || mode !== 'edit'
  useEffect(() => {
    if (!previewing) return
    const refresh = () => window.api.starCitizen.studioEdit(slot)
    refresh()
    const timer = setInterval(refresh, 1000)
    return () => {
      clearInterval(timer)
      window.api.starCitizen.studioEdit(0)
    }
  }, [previewing, slot])
  function reload() {
    if (deck.current) setScreens(slots.map(deck.current.snapshot))
  }
  useEffect(() => {
    dialog.current.showModal()
    let alive = true
    rigLibrary
      .then((module) => {
        if (!alive) return
        deck.current = module
        reload()
      })
      .catch(() => setNotice('Bibliothèques indisponibles. Ferme et rouvre le Studio.'))
    let timer
    async function update() {
      try {
        if (!document.hidden) {
          const list = await window.api.starCitizen.studioScreens()
          if (alive) setMonitors(list)
        }
      } catch {
        if (alive) setMonitors([])
      } finally {
        if (alive) timer = setTimeout(update, 1000)
      }
    }
    update()
    function restored({ detail }) {
      if (detail.ok) {
        setTarget({})
        setNight(false)
        reload()
        setVersion((n) => n + 1)
      }
      setNotice(detail.message || '')
    }
    window.addEventListener('lira-rig', restored)
    function receive({ source, data }) {
      if (!frame.current || source !== frame.current.contentWindow) return
      if (data?.type === 'studio-mode' && ['edit', 'profiles', 'test'].includes(data.mode)) {
        setMode(data.mode)
        setNotice(data.notice || '')
        reload()
        return
      }
      if (data?.type === 'studio-category') {
        setCategory(data.id)
        return
      }
      if (data?.type === 'studio-share') {
        if (data.value) shares.current.set(data.role, data.value)
        else send('shared', { value: shares.current.get(data.role) })
        return
      }
      if (data?.type === 'studio-copy') {
        clipboard.current = data.value
        setNotice('Copié. Choisis un autre cockpit, puis Coller.')
        return
      }
      if (data?.type !== 'studio-state') return
      setDraft(data.draft || null)
      setNotice(data.notice || '')
      if (!data.draft) reload()
    }
    function changed(e) {
      if (!e.key || e.key.startsWith('lira-display-') || e.key.endsWith('-profiles')) reload()
    }
    window.addEventListener('message', receive)
    window.addEventListener('storage', changed)
    return () => {
      alive = false
      clearTimeout(timer)
      window.removeEventListener('lira-rig', restored)
      window.removeEventListener('message', receive)
      window.removeEventListener('storage', changed)
    }
  }, [])
  function send(command, payload = {}) {
    frame.current?.contentWindow.postMessage({ type: 'studio', command, ...payload }, '*')
  }
  function leave(next) {
    if (
      draft &&
      !window.confirm('Quitter l’aperçu et conserver le brouillon local du cockpit ' + slot + ' ?')
    )
      return
    send('discard')
    setTarget({})
    setMode('edit')
    setDraft(null)
    setNotice('')
    next()
  }
  function display(key, value) {
    try {
      localStorage.setItem(current.light + key, String(value))
      reload()
    } catch {
      setNotice('Réglage non enregistré.')
    }
  }
  function toggleNight() {
    const key = 'lira-studio-night'
    try {
      const cached = night ? JSON.parse(localStorage.getItem(key)) : null
      const defaults = screens.map((s) => s.brightness)
      if (!night) localStorage.setItem(key, JSON.stringify(defaults))
      screens.forEach((s, i) =>
        localStorage.setItem(s.light, String(night ? cached?.[i] || 100 : Math.min(35, s.brightness)))
      )
      if (night) localStorage.removeItem(key)
      setNight(!night)
      reload()
    } catch {
      setNotice('Réglage de nuit impossible. Vérifie le stockage.')
    }
  }
  const station = monitors.filter((m) => m.slot === slot)
  const localMonitor = station.find((m) => !m.remote)
  const peers = clients.filter((c) => c.approved && c.slot === slot)
  const connected = clients.filter((c) => c.approved && c.slot)
  async function assign(client, prop, n) {
    const api = window.api.starCitizen
    const ok = await (
      prop === 'page' ? api.lanAssign(client.id, n) : api.lanConfigure(client.id, { [prop]: n })
    ).catch(() => false)
    setNotice(
      !ok
        ? 'Écran indisponible. Actualise la connexion.'
        : prop === 'slot'
          ? 'Poste attribué. Les actions de cet écran restent verrouillées.'
          : 'Écran mis à jour.'
    )
  }
  return createPortal(
    <dialog
      className="studioShell"
      data-mode={mode}
      aria-label="Éditeur de cockpits · Lira Deck Studio"
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault()
        if (ships) closeShips()
        else if (mode !== 'edit') send('back')
        else leave(close)
      }}
    >
      <div className="studioTop">
        <strong>
          DECK <span>STUDIO</span>
        </strong>
        <span className="studioSource" data-live={inGame && mode !== 'test'}>
          {mode === 'test'
            ? 'Démonstration'
            : inGame
              ? 'Connecté au jeu' + (liveModel ? ' · ' + liveModel : '')
              : 'Démonstration'}
        </span>
        <output role="status">
          {notice ||
            (ships && 'Configurations multi-écrans') ||
            (mode === 'profiles'
              ? 'Cockpit ' + slot + ' · réglages enregistrés immédiatement'
              : mode === 'test'
                ? 'Test local · aucun envoi au jeu'
                : draft
                  ? 'Aperçu en direct · commandes suspendues'
                  : 'Cockpit ' + slot + ' · valeurs d’exemple')}
        </output>
        {ships ? (
          <>
            <button className="studioApply" onClick={closeShips}>
              Retour à l’éditeur
            </button>
            <button onClick={() => leave(close)}>Fermer</button>
          </>
        ) : mode === 'edit' ? (
          <>
            <button onClick={() => send('compose')}>Composer</button>
            <button onClick={() => send('test')}>Tester</button>
            <button disabled={!draft} onClick={() => send('cancel')}>
              Annuler
            </button>
            <button className="studioApply" disabled={!draft} onClick={() => send('save')}>
              Enregistrer
            </button>
            <button onClick={() => leave(close)}>Fermer</button>
          </>
        ) : (
          <button className="studioApply" onClick={() => send('back')}>
            Retour à l’éditeur
          </button>
        )}
      </div>
      <div className="studioFleet">
        {screens.map((s) => (
          <Mini
            key={s.slot}
            screen={s}
            active={s.slot === slot}
            monitor={
              monitors.find((m) => m.slot === s.slot && m.image) || monitors.find((m) => m.slot === s.slot)
            }
            preview={s.slot === slot ? draft : null}
            onClick={() => {
              if (slot !== s.slot) leave(() => setSlot(s.slot))
            }}
          />
        ))}
      </div>
      {current && (
        <>
          <div className="studioTools">
            {libraryButton('personal', 'Mes cockpits')}
            {libraryButton('brands', 'Constructeurs')}
            {libraryButton('models', 'Métiers')}
            <RigControls
              model={liveModel}
              screens={screens}
              draft={draft || mode !== 'edit'}
              notice={setNotice}
              reload={reload}
              onToggle={(open) => {
                setShips(open)
                if (open && mode === 'profiles') send('back')
              }}
            />
            {libraryButton('display', 'Écran et rôle')}
            {libraryButton('transfer', 'Transférer')}
            <button className="launchDeck" onClick={() => window.api.starCitizen.openDeck(slot)}>
              Ouvrir le cockpit {slot} ↗
            </button>
          </div>
          <div className="studioControls">
            <select
              aria-label="Profil du cockpit"
              value={draft?.active ?? current.book.active}
              onChange={(e) => {
                if (!draft || confirm('Remplacer le brouillon par ce profil ?'))
                  send('profile', { index: Number(e.target.value) })
              }}
            >
              {current.book.entries.map((entry, i) => (
                <option key={i} value={i}>
                  {entry.name}
                </option>
              ))}
            </select>
            <button onClick={() => send('identify')}>Identifier {slot}</button>
            <label>
              Lumière{' '}
              <input
                type="range"
                min="20"
                max="100"
                value={current.brightness}
                onChange={(e) => display('', e.target.value)}
              />
              {current.brightness} %
            </label>
            <select
              aria-label="Cadence maximale du cockpit"
              value={current.hz}
              onChange={(e) => display('-hz', e.target.value)}
            >
              <option value={0}>Hz auto</option>
              {[4, 8, 10, 16].map((hz) => (
                <option key={hz} value={hz}>
                  {hz} Hz
                </option>
              ))}
            </select>
            <button aria-pressed={night} onClick={toggleNight} title="Synchroniser les huit cockpits">
              {night ? 'Rétablir le jour' : 'Nuit · tous'}
            </button>

            <details className="viewSizes" name="deck-options">
              <summary>Écrans · {station.length}</summary>
              <div>
                <b>Cockpit {slot} · aperçu à l’échelle</b>
                {station.length === 0 && (
                  <p>Ouvre un Deck ou associe un navigateur pour obtenir sa résolution.</p>
                )}
                {localMonitor && (
                  <button
                    className="toggleHud"
                    onClick={() => window.api.starCitizen.studioOverlay(slot, !localMonitor.overlay)}
                  >
                    {localMonitor.overlay ? 'Masquer' : 'Afficher'} le HUD transparent
                  </button>
                )}
                {station.map((m, i) => (
                  <section key={i}>
                    {m.image && <img src={m.image} alt={'Vue de ' + m.name} />}
                    <span>
                      {m.name} · {m.status}{' '}
                      {m.remote ? ' · ' + (m.latency ?? '—') + ' ms · ' + (m.rate ?? '—') + ' i/s' : ''}
                    </span>
                    <button
                      disabled={!m.viewport}
                      onClick={(e) => {
                        e.currentTarget.closest('details').open = false
                        send('size', { viewport: m.viewport })
                      }}
                    >
                      {m.viewport?.replace('x', ' × ') || 'En attente'}
                    </button>
                  </section>
                ))}
                <button
                  onClick={(e) => {
                    e.currentTarget.closest('details').open = false
                    send('size')
                  }}
                >
                  Formats courants
                </button>
              </div>
            </details>
            {connected.length > 0 && (
              <details name="deck-options" className="studioNetwork">
                <summary>Réseau · {connected.length}</summary>
                <div>
                  <b>Écrans approuvés</b>
                  <p>
                    Changer de cockpit retire les droits de commande de cet écran. Une page imposée remplace
                    le libre choix du navigateur.
                  </p>
                  {connected.map((c, i) => (
                    <section key={c.id}>
                      <b>{c.name || 'Écran ' + (i + 1)}</b>
                      <small>
                        {c.page == null ? 'En pause' : c.page ? 'Page ' + c.page : 'Jauges'} ·{' '}
                        {c.latency ?? '—'} ms · {c.rate ?? '—'} i/s {c.limited ? '· Éco' : ''}
                      </small>
                      <select
                        data-sc-slot={c.id}
                        aria-label={'Poste réseau ' + (i + 1)}
                        value={c.slot}
                        onChange={(e) => assign(c, 'slot', Number(e.target.value))}
                      >
                        {slots.map((n) => (
                          <option key={n} value={n}>
                            Cockpit {n}
                          </option>
                        ))}
                      </select>
                      <select
                        disabled={!!draft}
                        aria-label={'Page réseau ' + (i + 1)}
                        value={c.pin || 0}
                        onChange={(e) => assign(c, 'page', Number(e.target.value))}
                      >
                        <option value="0">Page libre</option>
                        {screens[c.slot - 1].entry.layout.details.map((page, j) => (
                          <option key={j} value={j + 1}>
                            {j + 1} · {page.name}
                          </option>
                        ))}
                      </select>
                      <select
                        aria-label={'Cadence réseau ' + (i + 1)}
                        value={c.fps}
                        onChange={(e) => assign(c, 'fps', Number(e.target.value))}
                      >
                        {[8, 12, 16].map((n) => (
                          <option key={n} value={n}>
                            {n} i/s max.
                          </option>
                        ))}
                      </select>
                    </section>
                  ))}
                </div>
              </details>
            )}
            <small>
              {peers.length
                ? peers
                    .map(
                      (c) =>
                        (c.name || 'Réseau') +
                        ' · ' +
                        (c.latency ?? '—') +
                        ' ms · ' +
                        (c.rate ?? '—') +
                        ' i/s' +
                        (c.limited ? ' · Éco' : '')
                    )
                    .join(' / ')
                : 'Aucun écran réseau'}
            </small>
          </div>
          <iframe
            ref={frame}
            onLoad={() => {
              loadContext()
              if (target?.slot === slot && Number.isInteger(target.index)) send('select', target)
              if (clipboard.current) send('pasteReady', { value: clipboard.current })
            }}
            key={slot + '-' + version}
            title="Éditeur du cockpit"
            src={'./deck/index.html?studio=1&slot=' + slot}
          />
        </>
      )}
    </dialog>,
    document.body
  )
}
