// Suggestion locale uniquement. Le processus principal revalide chaque touche à l’activation.
export function profileKeys(storage, slot) {
  try {
    const book = JSON.parse(storage.getItem('lira-deck-game-v1-layout2-' + slot + '-profiles'))
    if (book?.localActions !== 1) return []
    const keys = new Set()
    function add(item) {
      if (typeof item?.manualKey === 'string' && !item.gameAction && /^[A-Z0-9+]{1,32}$/.test(item.manualKey))
        keys.add(item.manualKey)
    }
    for (const page of book.entries[book.active].layout.pages) {
      for (const item of page) {
        if (item.mechanism === 'lamp') continue
        if (item.mechanism === 'selector') {
          const steps = [3, 5, 7].includes(item.steps) ? item.steps : 3
          for (let i = 0; i < steps; i++) add(item.positions?.[i])
        } else {
          add(item)
          if (item.mechanism === 'dial') add(item.minus)
        }
      }
    }
    return [...keys]
  } catch {
    return []
  }
}
