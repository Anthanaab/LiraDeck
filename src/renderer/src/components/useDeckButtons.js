import { useEffect, useMemo, useState } from 'react'
import { useT } from '../lib/i18n.js'

const api = window.api.starCitizen

// Boutons simples du tableau actif, pour les relier depuis la liste des commandes.
// Les molettes, sélecteurs et capots gardent leur éditeur détaillé.
export default function useDeckButtons({ deck, slot, controls, locked, active }) {
  const t = useT()
  const store = useMemo(() => deck?.profileStore(slot), [deck, slot])
  const [version, setVersion] = useState(0)
  const [notice, setNotice] = useState('')
  const book = useMemo(() => {
    try {
      return active ? (store?.bookFor({ strict: true }) ?? null) : null
    } catch {
      return null
    }
  }, [store, version, active])
  useEffect(() => {
    if (!store) return
    const refresh = (e) => (e.key === store.bookKey || e.key === null) && setVersion((n) => n + 1)
    window.addEventListener('storage', refresh)
    return () => window.removeEventListener('storage', refresh)
  }, [store])
  const list = useMemo(() => {
    const layout = book?.entries[book.active].layout
    if (!layout) return []
    return layout.pages.flatMap((row, page) =>
      row.flatMap((button, index) => {
        const found = deck.targets(button)
        if (found.length !== 1 || !found[0][1] || layout.details[page].hidden?.includes(index)) return []
        return {
          id: page + ':' + index,
          index,
          label: button.label,
          page: layout.details[page].name,
          action: found[0][1].gameAction || ''
        }
      })
    )
  }, [book, deck])

  // `changes` : identifiant du bouton → action du jeu, ou vide pour le libérer.
  async function write(changes) {
    setNotice('')
    try {
      const latest = await api.voiceState()
      if (latest.editingSlots?.includes(slot))
        throw Error(t('Termine l’édition dans le Deck avant de sauvegarder.'))
      const next = store.bookFor({ strict: true })
      const layout = next.entries[next.active].layout
      for (const [id, action] of changes) {
        const [page, index] = id.split(':').map(Number)
        const target = deck.targets(layout.pages[page][index])[0][1]
        const shown = list.find((b) => b.id === id)
        // Le tableau a changé dans une autre fenêtre : ne rien écraser.
        if (!shown || (target.gameAction || '') !== shown.action || layout.pages[page][index].label !== shown.label)
          throw Error(t('Le cockpit vient de changer. Vérifie puis recommence.'))
        if (action && controls && !controls.actions.some((a) => a.name === action))
          throw Error(t('Cette action n’est pas proposée par le jeu en ce moment.'))
        if (action !== target.gameAction) delete target.hold
        if (action) target.gameAction = action
        else delete target.gameAction
      }
      localStorage.setItem(store.bookKey, JSON.stringify(next))
    } catch (error) {
      setNotice(error.message || t('Enregistrement impossible.'))
    }
    setVersion((n) => n + 1)
  }
  return {
    list,
    notice,
    locked,
    place: 'Cockpit ' + slot,
    assign: (action, id, previous) =>
      write([...(previous && previous !== id ? [[previous, '']] : []), ...(id ? [[id, action]] : [])]),
    fill: (empty) => write(empty.map((b) => [b.id, b.next]))
  }
}
