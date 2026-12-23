import { useEffect, useState } from 'react'
import { useT } from '../lib/i18n.js'
import { Preview, shotOf } from './Boards.jsx'
import useDeckButtons from './useDeckButtons.js'
import './Home.css'

const api = window.api.starCitizen
const library = import(/* @vite-ignore */ new URL('deck/boards.js', document.baseURI).href)
const profiles = import(/* @vite-ignore */ new URL('deck/profiles.js', document.baseURI).href)

// Tableau affiché sur chaque écran, suivi quand il change dans une autre fenêtre.
export function useBoards(visible) {
  const [lib, setLib] = useState(null)
  const [boards, setBoards] = useState([])
  const [deck, setDeck] = useState(null)
  useEffect(() => {
    library.then(setLib).catch(() => {})
    profiles.then(setDeck).catch(() => {})
  }, [])
  useEffect(() => {
    if (!lib || !visible) return
    const refresh = () => setBoards(lib.listBoards([]).filter((board) => board.active))
    refresh()
    window.addEventListener('storage', refresh)
    return () => window.removeEventListener('storage', refresh)
  }, [lib, visible])
  return { lib, boards, deck }
}

// Image du tableau, prise dans sa fenêtre s’il est ouvert. Lira Deck ne la
// demande que si sa fenêtre est au premier plan, donc jamais pendant une partie.
export function BoardPreview({ lib, board, visible }) {
  const [image, setImage] = useState(null)
  const slot = board?.slot
  useEffect(() => {
    setImage(null)
    if (!visible || !slot) return
    let alive = true,
      timer
    async function update() {
      const next = document.hasFocus() ? await api.deckShot(slot).catch(() => null) : undefined
      if (!alive) return
      if (next !== undefined) setImage(next)
      timer = setTimeout(update, 2000)
    }
    update()
    return () => {
      alive = false
      clearTimeout(timer)
    }
  }, [slot, visible])
  if (!lib || !board) return <div className="homeShot" />
  return (
    <div className="homeShot">
      <Preview lib={lib} layout={board.layout} page={board.page} image={image} request={shotOf(board)} visible={visible} />
    </div>
  )
}

export function HomeCards({ boards, deck, slot, controls, visible, onSlot, onScreens, onButtons, onPhrases, onFlights }) {
  const t = useT()
  const buttons = useDeckButtons({ deck, slot, controls, active: visible })
  const missing = buttons.list.filter((b) => !b.action)
  const [log, setLog] = useState(null)
  const flight = log?.flights?.[0]
  useEffect(() => {
    if (!visible) return
    let alive = true
    api
      .flightLog()
      .then((next) => alive && setLog(next))
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [visible])
  const points = (n) => (Number.isFinite(n) ? t('{percent} %', { percent: Math.round(n * 100) }) : '—')
  return (
    <aside className="homeCards">
      <section className="module">
        <h2>{t('Mes écrans')}</h2>
        {boards.map((board) => (
          <button
            key={board.slot}
            type="button"
            className="homeRow"
            aria-pressed={board.slot === slot}
            onClick={() => onSlot(board.slot)}
          >
            <b>{t('Écran {slot}', { slot: board.slot })}</b>
            <span>{t.deckName(board.name)}</span>
          </button>
        ))}
        <button type="button" className="phrase-link" onClick={onScreens}>
          {t('Écrans et réseau')}
        </button>
      </section>
      <section className="module">
        <h2>{t('Boutons')}</h2>
        <p className="homeRow">
          <span>{t('Associés')}</span>
          <b>{t('{count} sur {total}', { count: buttons.list.length - missing.length, total: buttons.list.length })}</b>
        </p>
        {missing[0] && (
          <p className="homeRow">
            <span>{t.deckName(missing[0].label)}</span>
            <b className="todo">{t('À choisir')}</b>
          </p>
        )}
        <div className="homeLinks">
          <button type="button" className="phrase-link" onClick={onButtons}>
            {t('Choisir les actions')}
          </button>
          <button type="button" className="phrase-link" onClick={onPhrases}>
            {t('Phrases vocales')}
          </button>
        </div>
      </section>
      <section className="module">
        <h2>{t('Dernier vol')}</h2>
        {flight ? (
          [
            ['Durée', t('{n} min', { n: Math.round(flight.duration / 60000) })],
            ['Hydrogène utilisé', points(flight.hydrogen)],
            ['Dégâts', points(flight.damage)]
          ].map(([label, value]) => (
            <p key={label} className="homeRow">
              <span>{t(label)}</span>
              <b>{value}</b>
            </p>
          ))
        ) : (
          <p className="homeRow">
            <span>
              {log && !log.enabled
                ? t('Garde un bilan de tes 20 derniers vols, uniquement sur ce PC.')
                : t('Aucun vol enregistré')}
            </span>
          </p>
        )}
        <div className="homeLinks">
          {log && !log.enabled && (
            <button
              type="button"
              className="persona-btn"
              onClick={async () => setLog(await api.flightLog({ enabled: true }).catch(() => log))}
            >
              {t('Garder mes vols')}
            </button>
          )}
          <button type="button" className="phrase-link" onClick={onFlights}>
            {t('Voir mes vols')}
          </button>
        </div>
      </section>
    </aside>
  )
}
