import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import './DeckStudio.css'

import { Preview, shoot } from './BoardImage.jsx'
import { RigControls } from './RigControls.jsx'
import { rigLibrary } from '../lib/rigs.js'
import { useT } from '../lib/i18n.js'
const slots = Array.from({ length: 8 }, (_, i) => i + 1)

function shownPage({ screen, preview }) {
  const entry = screen.book.entries[preview?.active] || screen.entry
  const layout = preview?.layout || entry.layout
  const index = preview?.page ?? screen.page
  return { entry, layout, index, detail: layout.details[index] }
}
// Aperçu affiché sous le numéro survolé.
function PostPreview({ screen, preview, monitor }) {
  const t = useT()
  const { entry, layout, index, detail } = shownPage({ screen, preview })
  return (
    <div className="studioPeek" aria-hidden="true">
      <b>
        {screen.slot} · {t.deckName(entry.name)}
      </b>
      <div className="studioPeekView">
        <Preview layout={layout} page={index} slot={screen.slot} image={monitor?.image} />
      </div>
      <small>{t.deckName(detail.name) || 'Page ' + (index + 1)}</small>
      <small className="studioStatus" data-state={monitor?.status || 'Déconnecté'}>
        {t.message(monitor?.status || 'Déconnecté')}
      </small>
    </div>
  )
}
export function DeckStudio({ request, onSlot, close, clients, data }) {
  const t = useT()
  const dialog = useRef(null),
    frame = useRef(null),
    deck = useRef(null)
  const [screens, setScreens] = useState([])
  const [slot, setSlot] = useState(request.slot)
  const [mode, setMode] = useState('edit')
  const [category, setCategory] = useState('personal')
  const [ships, setShips] = useState(false)
  const [panel, setPanel] = useState(false) // réglages de l’écran
  // Écran hors du vaisseau ouvert à la place du cockpit : « pied », « eva » ou rien.
  const [foot, setFoot] = useState(request.foot || null)
  const [peek, setPeek] = useState(0)
  const resume = useRef(null) // catégorie à rouvrir après un changement de poste
  const wanted = useRef(null) // profil à ouvrir en quittant l’écran à pied
  function closeShips() {
    dialog.current.querySelector('.rigControls').open = false
  }
  function openLibrary(tab) {
    closeShips()
    setPanel(false)
    if (foot)
      return leave(() => {
        resume.current = tab
        setFoot(null)
      })
    send('library', { tab })
  }
  function libraryButton(tab, label) {
    return (
      <button aria-pressed={category === tab} onClick={() => openLibrary(tab)}>
        {t(label)}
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
    actions: inGame ? data.controls?.actions?.map(({ name, group, holdable }) => ({ name, group, holdable })) : null
  })
  const loadContext = () => send('context', JSON.parse(context))
  useEffect(loadContext, [context])
  useEffect(() => {
    if (previousRequest.current === request) return
    previousRequest.current = request
    if (mode !== 'edit' || draft) {
      setNotice(t('Termine la modification en cours avant de changer de poste.'))
      return
    }
    setTarget(request)
    setFoot(request.foot || null)
    setSlot(request.slot)
    setVersion((n) => n + 1)
  }, [request])
  useEffect(() => onSlot(slot), [slot])
  useEffect(() => {
    if (request.configurations && screens.length && dialog.current)
      dialog.current.querySelector('.rigControls').open = true
  }, [request, screens.length])
  const [draft, setDraft] = useState(null)
  const [shown, setShown] = useState(-1) // tableau ouvert dans l’éditeur
  const [notice, setNotice] = useState('')
  const [monitors, setMonitors] = useState([])
  const [night, setNight] = useState(() => !!localStorage.getItem('lira-studio-night'))
  const liveModel = inGame ? data.model : ''
  const clipboard = useRef(null)
  const [version, setVersion] = useState(0)
  const current = screens[slot - 1]
  useEffect(() => setShown(-1), [slot, version])
  // L’écran à pied n’envoie rien au cockpit ouvert : ses commandes restent actives.
  const previewing = !foot && (!!draft || mode !== 'edit')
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
      .catch(() => setNotice(t('Bibliothèques indisponibles. Ferme et rouvre le Studio.')))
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
      // Images des cartes de la bibliothèque : la page intégrée n’a pas accès à l’application.
      if (data?.type === 'studio-picture') {
        const { id, layout, page, slot } = data
        shoot({ layout, page, slot }).then((image) => {
          if (alive) source.postMessage({ type: 'studio', command: 'picture', id, image }, '*')
        })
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
        setNotice(t('Copié. Choisis un autre cockpit, puis Coller.'))
        return
      }
      if (data?.type === 'studio-foot') {
        setFoot(data.view)
        setDraft(data.draft ? {} : null)
        setNotice(data.notice)
        return
      }
      if (data?.type !== 'studio-state') return
      setDraft(data.draft || null)
      setShown(data.shown)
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
  // Un clic à côté ferme les réglages de l’écran, y compris dans l’éditeur (iframe).
  useEffect(() => {
    if (!panel) return
    const outside = (e) => !e.target.closest?.('.studioScreen') && setPanel(false)
    const blurred = () => document.activeElement === frame.current && setPanel(false)
    document.addEventListener('pointerdown', outside)
    window.addEventListener('blur', blurred)
    return () => {
      document.removeEventListener('pointerdown', outside)
      window.removeEventListener('blur', blurred)
    }
  }, [panel])
  function send(command, payload = {}) {
    frame.current?.contentWindow.postMessage({ type: 'studio', command, ...payload }, '*')
  }
  function leave(next) {
    if (
      draft &&
      !window.confirm(
        foot
          ? t('Quitter sans enregistrer les changements de cet écran ?')
          : t('Quitter l’aperçu et conserver le brouillon local du cockpit {slot} ?', { slot })
      )
    )
      return
    send('discard')
    setTarget({})
    setMode('edit')
    setDraft(null)
    setNotice('')
    next()
  }
  function choose(value) {
    if (value === 'pied' || value === 'eva') {
      if (foot) send('view', { view: value })
      else leave(() => setFoot(value))
    } else if (foot)
      leave(() => {
        wanted.current = Number(value)
        setFoot(null)
      })
    else if (!draft || confirm(t('Remplacer le brouillon par ce profil ?'))) send('profile', { index: Number(value) })
  }
  function display(key, value) {
    try {
      localStorage.setItem(current.light + key, String(value))
      reload()
    } catch {
      setNotice(t('Réglage non enregistré.'))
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
      setNotice(t('Réglage de nuit impossible. Vérifie le stockage.'))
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
        ? t('Écran indisponible. Actualise la connexion.')
        : prop === 'slot'
          ? t('Poste attribué. Les actions de cet écran restent verrouillées.')
          : t('Écran mis à jour.')
    )
  }
  const editing = mode === 'edit' && !ships
  const libraryOpen = mode === 'profiles' && !ships
  const monitorOf = (n) =>
    monitors.find((m) => m.slot === n && m.image) || monitors.find((m) => m.slot === n)
  const status = (
    <output role="status">
      {t.message(notice) ||
        (ships
          ? t('Configurations multi-écrans')
          : mode === 'profiles'
            ? t('Cockpit {slot} · réglages enregistrés immédiatement', { slot })
            : mode === 'test'
              ? t('Test local · aucun envoi au jeu')
              : draft && foot
                ? t('Changements à enregistrer')
              : draft
                ? t('Aperçu en direct · commandes suspendues')
                : '')}
    </output>
  )
  return createPortal(
    <dialog
      className="studioShell"
      data-mode={mode}
      aria-label={t('Éditeur de cockpits · Lira Deck Studio')}
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault()
        if (panel) setPanel(false)
        else if (ships) closeShips()
        else if (mode !== 'edit') send('back')
        else leave(close)
      }}
    >
      <div className="studioTop">
        <strong>
          DECK <span>STUDIO</span>
        </strong>
        {mode !== 'test' && (
          <>
            <div className="studioPosts" role="group" aria-label={t('Postes')} onMouseLeave={() => setPeek(0)}>
              {screens.map((s) => {
                const name = t.deckName(shownPage({ screen: s, preview: s.slot === slot ? draft : null }).entry.name)
                return (
                  <button
                    key={s.slot}
                    aria-pressed={s.slot === slot}
                    aria-label={t('Cockpit {slot} · {name}', { slot: s.slot, name })}
                    data-state={monitorOf(s.slot)?.status}
                    onMouseEnter={() => setPeek(s.slot)}
                    onFocus={(e) => e.currentTarget.matches(':focus-visible') && setPeek(s.slot)}
                    onBlur={() => setPeek(0)}
                    onClick={() => {
                      setPeek(0)
                      if (slot === s.slot) return
                      const tab = libraryOpen ? category : null
                      leave(() => {
                        resume.current = tab
                        setSlot(s.slot)
                      })
                    }}
                  >
                    {s.slot}
                  </button>
                )
              })}
              {screens[peek - 1] && (
                <PostPreview
                  screen={screens[peek - 1]}
                  monitor={monitorOf(peek)}
                  preview={peek === slot ? draft : null}
                />
              )}
            </div>
            {current && (
              <select
                aria-label={t('Profil du cockpit')}
                disabled={!editing}
                value={foot ?? draft?.active ?? (current.book.entries[shown] ? shown : current.book.active)}
                onChange={(e) => choose(e.target.value)}
              >
                <optgroup label={t('Dans le vaisseau')}>
                  {current.book.entries.map((entry, i) => (
                    <option key={i} value={i}>
                      {t.deckName(entry.name)}
                    </option>
                  ))}
                </optgroup>
                <optgroup label={t('Hors du vaisseau')}>
                  <option value="pied">{t('À pied')}</option>
                  <option value="eva">{t('EVA')}</option>
                </optgroup>
              </select>
            )}
          </>
        )}
        <span className="studioSource" data-live={inGame && !foot && mode !== 'test'}>
          {inGame && !foot && mode !== 'test'
            ? t('Connecté au jeu') + (liveModel ? ' · ' + liveModel : '')
            : t('Démonstration')}
        </span>
        {mode === 'test' ? (
          <>
            {status}
            <button className="studioApply" onClick={() => send('back')}>
              {t('Retour à l’éditeur')}
            </button>
          </>
        ) : (
          <>
            <button disabled={!draft || !editing} onClick={() => send('cancel')}>
              {t('Annuler')}
            </button>
            <button className="studioApply" disabled={!draft || !editing} onClick={() => send('save')}>
              {t('Enregistrer')}
            </button>
            <button onClick={() => leave(close)}>{t('Fermer')}</button>
          </>
        )}
      </div>
      {current && (
        <>
          <div className="studioTools">
            <div className="studioTabs">
              <button
                aria-pressed={editing}
                onClick={() => {
                  closeShips()
                  if (mode === 'profiles') send('back')
                }}
              >
                {t('Éditer')}
              </button>
              <button
                aria-pressed={libraryOpen && category !== 'display'}
                onClick={() => openLibrary(category === 'display' ? 'personal' : category)}
              >
                {t('Bibliothèque')}
              </button>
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
            </div>
            {status}
            {editing && !foot && (
              <>
                <button onClick={() => send('compose')}>{t('Composer')}</button>
                <button onClick={() => send('test')}>{t('Tester')}</button>
              </>
            )}
            <div className="studioScreen" hidden={!!foot}>
              <button
                aria-expanded={panel}
                aria-pressed={libraryOpen && category === 'display'}
                onClick={() => setPanel(!panel)}
              >
                {t('Écran {slot}', { slot })} ▾
              </button>
              <div className="studioPanel" hidden={!panel}>
                <label>
                  <span>{t('Lumière')}</span>
                  <input
                    type="range"
                    min="20"
                    max="100"
                    value={current.brightness}
                    onChange={(e) => display('', e.target.value)}
                  />
                  <span>{current.brightness} %</span>
                </label>
                <label>
                  <span>{t('Nuit sur les huit postes')}</span>
                  <input type="checkbox" role="switch" checked={night} onChange={toggleNight} />
                </label>
                <label>
                  <span>{t('Cadence')}</span>
                  <select
                    aria-label={t('Cadence maximale du cockpit')}
                    value={current.hz}
                    onChange={(e) => display('-hz', e.target.value)}
                  >
                    <option value={0}>{t('Hz auto')}</option>
                    {[4, 8, 10, 16].map((hz) => (
                      <option key={hz} value={hz}>
                        {hz} Hz
                      </option>
                    ))}
                  </select>
                </label>
                <div className="studioLine">
                  <span>{t('Afficher son numéro en grand')}</span>
                  <button onClick={() => send('identify')}>{t('Identifier {slot}', { slot })}</button>
                </div>
                <div className="studioLine">
                  <span>{t('Sons, seuils et équipage')}</span>
                  <button onClick={() => openLibrary('display')}>{t('Régler')}</button>
                </div>
                <details className="viewSizes" name="screen-lists">
                  <summary>{t('Écrans · {count}', { count: station.length })}</summary>
                  <div>
                    <b>{t('Cockpit {slot} · aperçu à l’échelle', { slot })}</b>
                    {station.length === 0 && (
                      <p>{t('Ouvre un Deck ou associe un navigateur pour obtenir sa résolution.')}</p>
                    )}
                    {localMonitor && (
                      <button
                        className="toggleHud"
                        onClick={() => window.api.starCitizen.studioOverlay(slot, !localMonitor.overlay)}
                      >
                        {localMonitor.overlay ? t('Masquer le HUD transparent') : t('Afficher le HUD transparent')}
                      </button>
                    )}
                    {station.map((m, i) => (
                      <section key={i}>
                        {m.image && <img src={m.image} alt={t('Vue de {name}', { name: t.message(m.name) })} />}
                        <span>
                          {t.message(m.name)} · {t.message(m.status)}{' '}
                          {m.remote ? ' · ' + (m.latency ?? '—') + ' ms · ' + t('{rate} i/s', { rate: m.rate ?? '—' }) : ''}
                        </span>
                        <button
                          disabled={!m.viewport}
                          onClick={() => {
                            setPanel(false)
                            send('size', { viewport: m.viewport })
                          }}
                        >
                          {m.viewport?.replace('x', ' × ') || t('En attente')}
                        </button>
                      </section>
                    ))}
                    <button
                      onClick={() => {
                        setPanel(false)
                        send('size')
                      }}
                    >
                      {t('Formats courants')}
                    </button>
                  </div>
                </details>
                {connected.length > 0 && (
                  <details name="screen-lists" className="studioNetwork">
                    <summary>{t('Réseau · {count}', { count: connected.length })}</summary>
                    <div>
                      <b>{t('Écrans approuvés')}</b>
                      <p>
                        {t('Changer de cockpit retire les droits de commande de cet écran. Une page imposée remplace le libre choix du navigateur.')}
                      </p>
                      {connected.map((c, i) => (
                        <section key={c.id}>
                          <b>{c.name || t('Écran {n}', { n: i + 1 })}</b>
                          <small>
                            {c.page == null ? t('En pause') : c.page ? 'Page ' + c.page : t('Jauges')} ·{' '}
                            {c.latency ?? '—'} ms · {t('{rate} i/s', { rate: c.rate ?? '—' })} {c.limited ? '· ' + t('Éco') : ''}
                          </small>
                          <select
                            data-sc-slot={c.id}
                            aria-label={t('Poste réseau {n}', { n: i + 1 })}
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
                            aria-label={t('Page réseau {n}', { n: i + 1 })}
                            value={c.pin || 0}
                            onChange={(e) => assign(c, 'page', Number(e.target.value))}
                          >
                            <option value="0">{t('Page libre')}</option>
                            {screens[c.slot - 1].entry.layout.details.map((page, j) => (
                              <option key={j} value={j + 1}>
                                {j + 1} · {t.deckName(page.name)}
                              </option>
                            ))}
                          </select>
                          <select
                            aria-label={t('Cadence réseau {n}', { n: i + 1 })}
                            value={c.fps}
                            onChange={(e) => assign(c, 'fps', Number(e.target.value))}
                          >
                            {[8, 12, 16].map((n) => (
                              <option key={n} value={n}>
                                {t('{n} i/s max.', { n })}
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
                            (c.name || t('Réseau')) +
                            ' · ' +
                            (c.latency ?? '—') +
                            ' ms · ' +
                            t('{rate} i/s', { rate: c.rate ?? '—' }) +
                            (c.limited ? ' · ' + t('Éco') : '')
                        )
                        .join(' / ')
                    : t('Aucun écran réseau')}
                </small>
              </div>
            </div>
            <button
              className="launchDeck"
              aria-label={t('Ouvrir le cockpit {slot}', { slot })}
              onClick={() => window.api.starCitizen.openDeck(slot)}
            >
              {t('Ouvrir')} ↗
            </button>
          </div>
          {libraryOpen && category !== 'display' && (
            <div className="studioLibrary">
              {libraryButton('personal', 'Mes cockpits')}
              {libraryButton('brands', 'Constructeurs')}
              {libraryButton('models', 'Métiers')}
              {libraryButton('transfer', 'Transférer')}
            </div>
          )}
          <iframe
            ref={frame}
            onLoad={() => {
              loadContext()
              if (foot) return send('view', { view: foot })
              if (wanted.current !== null) send('profile', { index: wanted.current })
              wanted.current = null
              if (resume.current) send('library', { tab: resume.current })
              resume.current = null
              // Demandé depuis « Mes tableaux » : ouvrir ce tableau, même s’il n’est pas affiché.
              if (target?.board && target.slot === slot) send('board', { id: target.board, ...target.ground })
              if (target?.slot === slot && Number.isInteger(target.index)) send('select', target)
              if (clipboard.current) send('pasteReady', { value: clipboard.current })
            }}
            key={slot + '-' + version + (foot ? '-pied' : '')}
            title={foot ? t('Éditeur de l’écran à pied') : t('Éditeur du cockpit')}
            src={(foot ? './deck/foot.html?slot=' : './deck/index.html?studio=1&slot=') + slot}
          />
        </>
      )}
    </dialog>,
    document.body
  )
}
