import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import './DeckStudio.css'

const slots = Array.from({ length: 8 }, (_, i) => i + 1)
const rigsKey = 'lira-studio-rigs-v1'
function readRigs() {
  try {
    const value = JSON.parse(localStorage.getItem(rigsKey))
    if (Array.isArray(value)) return value.filter((r) => typeof r?.name === 'string' && r.views?.length === 8)
  } catch {}
  return []
}
function snapshot(deck, slot) {
  const { bookFor, bookKey } = deck.profileStore(slot)
  const book = bookFor(),
    entry = book.entries[book.active]
  const page = deck.lastProfilePage(entry)
  const light = 'lira-display-' + slot
  const brightness = Math.max(20, Math.min(100, Number(localStorage.getItem(light)) || 100))
  const rate = Number(localStorage.getItem(light + '-hz'))
  return { bookKey, book, entry, page, slot, light, brightness, hz: [4, 8, 10, 16].includes(rate) ? rate : 0 }
}
function Mini({ screen, active, onClick, preview }) {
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
      </i>
      <small>{d.name || 'Page ' + (index + 1)}</small>
    </button>
  )
}
export function DeckStudio({ initial, close, clients }) {
  const dialog = useRef(null),
    frame = useRef(null),
    deck = useRef(null)
  const [screens, setScreens] = useState([])
  const [slot, setSlot] = useState(initial)
  const [draft, setDraft] = useState(null)
  const [notice, setNotice] = useState('')
  const [rigs, setRigs] = useState(readRigs)
  const [rig, setRig] = useState('')
  const [version, setVersion] = useState(0)
  const current = screens[slot - 1]
  const previewing = !!draft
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
    if (deck.current) setScreens(slots.map((i) => snapshot(deck.current, i)))
  }
  useEffect(() => {
    dialog.current.showModal()
    let alive = true
    import(/* @vite-ignore */ new URL('deck/profiles.js', document.baseURI).href)
      .then((module) => {
        if (!alive) return
        deck.current = module
        reload()
      })
      .catch(() => setNotice('Bibliothèques indisponibles. Ferme et rouvre le Studio.'))
    function receive({ source, data }) {
      if (!frame.current || source !== frame.current.contentWindow || data?.type !== 'studio-state') return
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
      window.removeEventListener('message', receive)
      window.removeEventListener('storage', changed)
    }
  }, [])
  function send(command, payload = {}) {
    frame.current?.contentWindow.postMessage({ type: 'studio', command, ...payload }, '*')
  }
  function leave(next) {
    if (draft && !window.confirm('Abandonner les changements en direct du cockpit ' + slot + ' ?')) return
    send('discard')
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
  function memorize() {
    const name = rig.trim()
    if (!name || draft) return
    if (screens.some((s) => s.book.readOnly))
      return setNotice('Une bibliothèque est illisible. Sauvegarde annulée.')
    if (rigs.some((r) => r.name === name) && !confirm('Remplacer cette configuration ?')) return
    const views = screens.map(({ entry, page, brightness, hz }) => ({
      profile: entry.localId,
      page: entry.layout.details[page].localId,
      brightness,
      hz
    }))
    try {
      const next = [{ name, views }, ...rigs.filter((r) => r.name !== name)]
      localStorage.setItem(rigsKey, JSON.stringify(next))
      setRigs(next)
      setNotice('Les huit postes sont mémorisés.')
    } catch {
      setNotice('Espace insuffisant pour enregistrer la configuration.')
    }
  }
  function restore() {
    const config = rigs.find((r) => r.name === rig)
    if (!config || draft) return
    const writes = []
    const previous = new Map()
    try {
      slots.forEach((i) => {
        const { book, bookKey, light } = snapshot(deck.current, i)
        const v = config.views[i - 1]
        const index = book.entries.findIndex((e) => e.localId === v.profile)
        const entry = book.entries[index]
        const page = entry?.layout.details.findIndex((d) => d.localId === v.page)
        if (
          book.readOnly ||
          !entry ||
          page < 0 ||
          ![0, 4, 8, 10, 16].includes(v.hz) ||
          !(v.brightness >= 20 && v.brightness <= 100)
        )
          throw Error()
        book.active = index
        entry.last = page
        writes.push(
          [bookKey, JSON.stringify(book)],
          [light, String(v.brightness)],
          [light + '-hz', String(v.hz)]
        )
      })
      for (const [key, value] of writes) {
        previous.set(key, localStorage.getItem(key))
        localStorage.setItem(key, value)
      }
      const bus = new BroadcastChannel('lira-atelier-v1')
      for (const id of slots) bus.postMessage({ slot: id, type: 'saved' })
      bus.close()
      reload()
      setVersion((n) => n + 1)
      setNotice('Configuration rappelée sur les huit postes.')
    } catch {
      for (const [key, value] of previous)
        if (value == null) localStorage.removeItem(key)
        else localStorage.setItem(key, value)
      setNotice('Rappel impossible. Vérifie les profils, les pages et le stockage.')
    }
  }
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
      aria-label="Lira Deck Studio"
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault()
        leave(close)
      }}
    >
      <div className="studioTop">
        <strong>
          LIRA <span>DECK STUDIO</span>
        </strong>
        <output>
          {notice ||
            (draft
              ? 'Aperçu en direct · commandes suspendues sur cet écran'
              : 'Modifie une carte pour lancer l’aperçu en direct')}
        </output>
        <button disabled={!draft} onClick={() => send('cancel')}>
          Annuler
        </button>
        <button className="studioApply" disabled={!draft} onClick={() => send('save')}>
          Enregistrer
        </button>
        <button onClick={() => leave(close)}>Fermer</button>
      </div>
      <div className="studioFleet">
        {screens.map((s) => (
          <Mini
            key={s.slot}
            screen={s}
            active={s.slot === slot}
            preview={s.slot === slot ? draft : null}
            onClick={() => {
              if (slot !== s.slot) leave(() => setSlot(s.slot))
            }}
          />
        ))}
      </div>
      {current && (
        <>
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
            <details name="deck-options">
              <summary>Simulateur</summary>
              <div>
                <b>Configuration des 8 cockpits</b>
                <p>
                  Profils, pages, lumière et cadence. Les dispositions Windows et les autorisations réseau
                  restent indépendantes.
                </p>
                <input
                  aria-label="Nom de la configuration"
                  placeholder="Nom de la configuration"
                  maxLength={40}
                  value={rig}
                  onChange={(e) => setRig(e.target.value)}
                />
                <button disabled={!rig.trim() || !!draft} onClick={memorize}>
                  Mémoriser
                </button>
                <select
                  aria-label="Configurations enregistrées"
                  value={rigs.some((r) => r.name === rig) ? rig : ''}
                  onChange={(e) => setRig(e.target.value)}
                >
                  <option value="">Configurations</option>
                  {rigs.map((r) => (
                    <option key={r.name}>{r.name}</option>
                  ))}
                </select>
                <button disabled={!!draft || !rigs.some((r) => r.name === rig)} onClick={restore}>
                  Rappeler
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
