// Configuration transportée par le processus hôte. Les actions et les profils
// détaillés restent dans le stockage local du Deck.
export function cleanViews(input) {
  if (!Array.isArray(input) || input.length !== 8) return null
  const views = []
  for (const v of input) {
    if (
      !Number.isSafeInteger(v?.profile) ||
      v.profile < 1 ||
      !Number.isSafeInteger(v.page) ||
      v.page < 1 ||
      !Number.isInteger(v.brightness) ||
      v.brightness < 20 ||
      v.brightness > 100 ||
      ![0, 4, 8, 10, 16].includes(v.hz)
    )
      return null
    views.push({ profile: v.profile, page: v.page, brightness: v.brightness, hz: v.hz })
  }
  return views
}

// À l'import, les destinations sont des rangs dans la liste des écrans de
// ce PC. Aucun identifiant de session ni nom réseau n'est lu dans l'archive.
export function destinations(input, displays, clients, views) {
  if (
    !Array.isArray(input?.windows) ||
    input.windows.length > 9 ||
    !Array.isArray(input.clients) ||
    input.clients.length > 16
  )
    throw Error()
  const used = new Set()
  const windows = input.windows.flatMap((w) => {
    const { slot, x, y, width, height, monitor } = w
    if (
      !Number.isInteger(slot) ||
      slot < 0 ||
      slot > 8 ||
      used.has(slot) ||
      !Number.isInteger(monitor) ||
      monitor < 0 ||
      ![x, y, width, height].every((n) => Number.isInteger(n) && Math.abs(n) < 100000) ||
      width < 1 ||
      height < 1
    )
      throw Error()
    used.add(slot)
    const display = displays[monitor]
    if (!display) return []
    const view = slot
      ? {
          ...views[slot - 1],
          shared: true,
          live: false,
          role: ['Pilote', 'Copilote', 'Ingénieur'].includes(w.role) ? w.role : 'Pilote',
          immersed: w.immersed === true
        }
      : null
    return [
      {
        slot,
        x,
        y,
        width,
        height,
        id: display.id,
        full: w.full === true,
        max: w.max === true,
        overlay: false,
        view
      }
    ]
  })
  const peers = input.clients.flatMap(({ slot, pin, format, fps, quality, page }, i) => {
    if (
      !Number.isInteger(slot) ||
      slot < 1 ||
      slot > 8 ||
      ![pin, page].every((n) => Number.isInteger(n) && n >= 0 && n <= 24) ||
      !['landscape', 'portrait', 'wide'].includes(format) ||
      ![8, 12, 16].includes(fps) ||
      !['eco', 'standard', 'auto'].includes(quality)
    )
      throw Error()
    const c = clients[i]
    return c ? [{ name: c.name, slot, pin, page, format, fps, quality }] : []
  })
  return { windows, clients: peers }
}
export function placement(scene, displays) {
  return {
    windows: scene.windows
      .map(({ slot, id, x, y, width, height, full, max, view }) => ({
        monitor: displays.findIndex((d) => d.id === id),
        slot,
        x,
        y,
        width,
        height,
        full: !!full,
        max: !!max,
        role: view?.role,
        immersed: !!view?.immersed
      }))
      .filter((w) => w.monitor >= 0),
    clients: scene.clients.map(({ slot, pin, format, fps, quality, page }) => ({
      slot,
      pin,
      format,
      fps,
      quality,
      page: page ?? pin
    }))
  }
}
