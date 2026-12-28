import { useEffect, useMemo, useRef, useState } from 'react'
import './BoardImage.css'

const api = window.api.starCitizen
const library = import(/* @vite-ignore */ new URL('deck/boards.js', document.baseURI).href)

// Le rendu n’est demandé que si Lira Deck est au premier plan, donc jamais pendant une partie.
function focused() {
  if (document.hasFocus()) return Promise.resolve()
  return new Promise((resolve) => {
    window.addEventListener('focus', function ready() {
      if (!document.hasFocus()) return
      window.removeEventListener('focus', ready)
      resolve()
    })
  })
}

// Images déjà faites, gardées tant que le tableau ne change pas.
const shots = new Map()
export const forgetShots = () => shots.clear()
const accentOf = (slot) => (slot && localStorage.getItem('lira-display-' + slot + '-accent')) || ''
export function shoot({ layout, page = 0, slot }) {
  const accent = accentOf(slot)
  const key = JSON.stringify([page, accent, layout])
  if (!shots.has(key)) {
    const shot = focused()
      .then(() => api.boardShot({ layout, page, accent }))
      .catch(() => null)
    shots.set(key, shot)
    shot.then((image) => !image && shots.delete(key))
    if (shots.size > 120) shots.delete(shots.keys().next().value)
  }
  return shots.get(key)
}

// Vraie image du tableau : sa fenêtre si elle est ouverte (`image`), sinon un rendu à part.
// Le dessin de la disposition ne sert que si l’image est impossible.
// `slot` donne la couleur choisie pour cet écran. Un modèle garde la sienne.
export function Preview({ layout, page = 0, slot, image, visible = true }) {
  const holder = useRef(null)
  const [shot, setShot] = useState()
  const accent = accentOf(slot)
  const key = useMemo(() => JSON.stringify([page, accent, layout]), [page, accent, layout])
  const wanted = visible && !image
  useEffect(() => {
    if (!wanted) return
    let alive = true
    shoot({ layout, page, slot }).then((next) => alive && setShot(next))
    return () => {
      alive = false
    }
  }, [key, wanted])
  const drawn = !image && shot === null
  useEffect(() => {
    if (!drawn) return
    library.then((lib) => holder.current?.replaceChildren(lib.catalogMap(layout, page))).catch(() => {})
  }, [key, drawn])
  if (drawn) return <div ref={holder} />
  const src = image || shot
  return src ? <img className="boardShot" alt="" src={src} /> : <div className="boardShot" data-waiting />
}
