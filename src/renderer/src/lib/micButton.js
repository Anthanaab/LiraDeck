// Un seul geste par prise. Un relâchement d'une autre source ne valide rien.
export function micButton(hold, edge) {
  if (!hold) return { onClick: () => edge('toggle') }
  const key = (e) => e.key === ' ' || e.key === 'Enter'
  return {
    'data-hold': 'true',
    style: { touchAction: 'none', userSelect: 'none' },
    onPointerDown(e) {
      if (!e.isPrimary || e.button !== 0) return
      e.currentTarget.setPointerCapture(e.pointerId)
      edge('down', e.pointerId)
    },
    onPointerUp: (e) => edge('up', e.pointerId),
    onPointerCancel: (e) => edge('cancel', e.pointerId),
    onLostPointerCapture: (e) => edge('cancel', e.pointerId),
    onKeyDown(e) {
      if (!key(e)) return
      e.preventDefault()
      if (!e.repeat) edge('down', e.key)
    },
    onKeyUp(e) {
      if (key(e)) {
        e.preventDefault()
        edge('up', e.key)
      }
    },
    onBlur() {
      for (const key of [' ', 'Enter']) edge('cancel', key)
    }
  }
}
