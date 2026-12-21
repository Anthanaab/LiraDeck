import { cleanViews, placement, destinations } from './rigs.js'
import { readFileSync, writeFileSync, renameSync } from 'node:fs'

// Une disposition ne contient que des références aux profils locaux et des préférences
// d'affichage. Aucune adresse, autorisation, touche, phrase ou action dans le fichier.
export function screenView(value) {
  if (
    !Number.isSafeInteger(value?.profile) ||
    !Number.isSafeInteger(value.page) ||
    !['Pilote', 'Copilote', 'Ingénieur'].includes(value.role)
  )
    return null
  return {
    profile: value.profile,
    page: value.page,
    role: value.role,
    live: value.live === true,
    ...(value.shared === true ? { shared: true } : {}),
    ...(Number.isInteger(value.brightness) && value.brightness >= 20 && value.brightness <= 100
      ? { brightness: value.brightness }
      : {}),
    ...(typeof value.accent === 'string' && /^(#[0-9a-f]{6})?$/i.test(value.accent)
      ? { accent: value.accent }
      : {}),
    ...(Number.isInteger(value.intensity) && value.intensity >= 0 && value.intensity <= 100
      ? { intensity: value.intensity }
      : {}),
    immersed: value.immersed === true
  }
}
function linked(network) {
  return network?.slot ? network.clients.filter((c) => c.approved && c.page != null) : []
}
function remoteScreens(network, skipped) {
  const clients = linked(network)
  return clients.flatMap((c) => {
    if (!c.name || clients.filter((other) => other.name === c.name).length !== 1) {
      skipped.push('Écran réseau sans nom unique')
      return []
    }
    const { name, slot, pin, format, quality, fps } = c
    return [{ name, slot, pin, format, quality, fps, ...(Number.isInteger(c.page) ? { page: c.page } : {}) }]
  })
}
export function scenes(
  path,
  {
    screen,
    lan,
    decks,
    gauges,
    open,
    overlay,
    snapshot = () => null,
    busy = () => false,
    applyViews,
    disarm = () => {}
  }
) {
  let list = []
  let request = null,
    serial = 0,
    lastRecall = ''
  const editing = () =>
    busy() || [...decks.values()].some((e) => e.editing || e.pendingEdit || e.view?.editing)
  function stopControls() {
    disarm()
    for (const c of lan.current()?.clients ?? []) if (c.actions) lan.authorize({ id: c.id, enable: false })
  }
  function startRecall(scene, skipped, automatic = false) {
    if (editing()) return 'Termine l’édition avant le rappel.'
    request = null
    if (!scene.views)
      return recall(scene, skipped, automatic) + ' écran(s) rappelé(s). Commandes réseau verrouillées.'
    const views = cleanViews(scene.views)
    if (!views || !applyViews) return 'Configuration invalide.'
    stopControls()
    const id = ++serial
    request = { id, scene, automatic, until: performance.now() + 4000 }
    applyViews({ id, views, name: scene.name })
    return 'Rappel en cours…'
  }
  let unreadable = false
  try {
    const saved = JSON.parse(readFileSync(path, 'utf8'))
    if (
      !Array.isArray(saved) ||
      saved.length > 16 ||
      !saved.every((s) => typeof s?.name === 'string' && Array.isArray(s.windows) && Array.isArray(s.clients))
    )
      throw Error()
    list = saved
  } catch (e) {
    unreadable = e.code !== 'ENOENT'
  }
  function persist(next) {
    writeFileSync(path + '.new', JSON.stringify(next), { mode: 0o600 })
    renameSync(path + '.new', path)
    list = next
  }
  function capture(name, skipped) {
    const windows = []
    function take(slot, panel, entry) {
      if (!panel || panel.isDestroyed()) return
      const view = screenView(entry?.view)
      if (slot && (!view || entry.view.editing))
        return skipped.push('Cockpit ' + slot + ' en cours d’édition ou de chargement')
      const bounds = panel.getBounds()
      const { id, workArea } = screen.getDisplayMatching(bounds)
      windows.push({
        slot,
        view,
        id,
        overlay: !!entry?.overlay,
        full: panel.isFullScreen() || !!entry?.htmlFull,
        max: panel.isMaximized(),
        x: bounds.x - workArea.x,
        y: bounds.y - workArea.y,
        width: bounds.width,
        height: bounds.height
      })
    }
    take(0, gauges())
    for (const [slot, entry] of decks) take(slot, entry.panel, entry)
    return { name, windows, clients: remoteScreens(lan.current(), skipped) }
  }
  function recall(scene, skipped, automatic = false) {
    let restored = 0
    const network = lan.current()
    stopControls()
    for (const item of scene.windows) {
      const { id, slot, x, y, width, height } = item
      if (!Number.isInteger(slot) || slot < 0 || slot > 8 || ![x, y, width, height].every(Number.isInteger))
        continue
      const label = slot ? 'Cockpit ' + slot : 'Jauges'
      const area = screen.getAllDisplays().find((d) => d.id === id)?.workArea
      if (!area) {
        skipped.push(label + ' · moniteur absent')
        continue
      }
      const slotView = scene.views?.[slot - 1]
      const view = screenView(slotView ? { ...item.view, ...slotView, shared: true } : item.view)
      if (slot && (!view || decks.get(slot)?.view?.editing || decks.get(slot)?.pendingEdit)) {
        skipped.push(label + ' · profil indisponible ou en édition')
        continue
      }
      const w = Math.min(area.width, Math.max(300, width)),
        h = Math.min(area.height, Math.max(220, height))
      const panel = open(slot, id, automatic)
      if (!item.full && panel.isFullScreen()) panel.setFullScreen(false)
      if (!item.max && panel.isMaximized()) panel.unmaximize()
      panel.setBounds({
        x: area.x + Math.max(0, Math.min(x, area.width - w)),
        y: area.y + Math.max(0, Math.min(y, area.height - h)),
        width: w,
        height: h
      })
      if (item.full) panel.setFullScreen(true)
      else if (item.max) panel.maximize()
      if (slot) {
        const entry = decks.get(slot)
        const show = !!item.overlay
        overlay(entry, show)
        const apply = () => {
          if (!panel.isDestroyed()) panel.webContents.send('sc:restoreDeck', { ...view, overlay: show })
        }
        if (panel.webContents.isLoadingMainFrame()) panel.webContents.once('did-finish-load', apply)
        else apply()
      }
      restored++
    }
    const clients = linked(network)
    for (const { name, slot, pin, quality, format, fps, page } of scene.clients) {
      const matches = clients.filter((c) => c.name && c.name === name)
      const id = matches[0]?.id
      if (
        matches.length !== 1 ||
        !lan.configure({ id, slot, quality, format, fps }) ||
        !lan.assign({ id, page: pin, ...(Number.isInteger(page) && !pin ? { initialPage: page } : {}) })
      ) {
        skipped.push('Écran ' + name + ' indisponible ou ambigu')
      } else restored++
    }
    return restored
  }
  function vessel(data = snapshot()) {
    return data?.status === 'Flux actif' &&
      !data.simulation &&
      typeof data.model === 'string' &&
      data.model.length <= 128
      ? data.model
      : ''
  }
  let current = '',
    candidate = ''
  function manage(change = {}) {
    const skipped = []
    let message = ''
    const name = typeof change.name === 'string' ? change.name.trim().slice(0, 48) : ''
    const found = list.find((s) => s.name === name)
    try {
      if (unreadable) message = 'Fichier de dispositions illisible.'
      else if (['store', 'copy', 'import'].includes(change.op) && name) {
        const views = cleanViews(change.views)
        const original = list.find((s) => s.name === change.from)
        if (!views) message = 'Profils ou réglages invalides.'
        else if (editing()) message = 'Termine les éditions ouvertes avant de mémoriser.'
        else if (found && !(change.op === 'store' && change.replace === true)) message = 'Ce nom existe déjà.'
        else if (!found && list.length >= 16) message = 'Limite de 16 dispositions atteinte.'
        else if (change.op === 'copy' && !original) message = 'Configuration introuvable.'
        else {
          const source =
            change.op === 'import'
              ? destinations(
                  change.placement,
                  screen.getAllDisplays(),
                  remoteScreens(lan.current(), skipped),
                  views
                )
              : change.op === 'copy'
                ? structuredClone(original)
                : capture(name, skipped)
          const item = { name, windows: source.windows, clients: source.clients, views }
          if (found?.model && item.windows.every((w) => !w.slot || w.view?.live)) item.model = found.model
          persist([...list.filter((s) => s !== found), item])
          message =
            found?.model && !item.model
              ? 'Configuration mémorisée. Association retirée en simulation.'
              : 'Les huit postes sont mémorisés.'
        }
      } else if (change.op === 'save' && name) {
        const item = capture(name, skipped)
        const views = cleanViews(change.views)
        if (views) item.views = views
        if (!item.windows.length && !item.clients.length)
          message = 'Ouvre un cockpit ou un écran avant d’enregistrer.'
        else if (found) message = 'Ce nom existe déjà.'
        else if (list.length >= 16) message = 'Limite de 16 dispositions atteinte.'
        else {
          persist([...list, item])
          message = 'Disposition enregistrée.'
        }
      } else if (change.op === 'link' && found) {
        const model = vessel()
        if (!model || model !== change.model) message = 'Vaisseau indisponible ou différent.'
        else if (found.windows.some((w) => w.slot && !w.view?.live))
          message = 'Enregistre une disposition avec les cockpits en mode Jeu local.'
        else {
          persist(
            list.map((item) =>
              item === found ? { ...item, model } : item.model === model ? { ...item, model: null } : item
            )
          )
          current = model
          message = 'Rappel à la prochaine entrée dans ce modèle.'
        }
      } else if (change.op === 'unlink' && found) {
        persist(list.map((item) => (item === found ? { ...item, model: null } : item)))
        message = 'Rappel automatique désactivé.'
      } else if (change.op === 'restore' && found) message = startRecall(found, skipped)
      else if (change.op === 'remove' && found) {
        persist(list.filter((s) => s !== found))
        message = 'Disposition retirée.'
      }
    } catch {
      message = 'Opération incomplète. Vérifie le stockage et les écrans.'
    }
    return {
      message: [message, ...skipped].join(' · '),
      lastRecall,
      items: list.map((s) => ({
        ...(s.views ? { views: cleanViews(s.views), placement: placement(s, screen.getAllDisplays()) } : {}),
        name: s.name,
        model: s.model || null,
        local: s.windows.length,
        remote: s.clients.length
      }))
    }
  }

  manage.complete = ({ id, ok } = {}) => {
    if (!request || request.id !== id) return
    const { scene, automatic, until } = request
    request = null
    if (
      !ok ||
      performance.now() > until ||
      editing() ||
      !list.includes(scene) ||
      (automatic && vessel() !== scene.model)
    ) {
      lastRecall = 'Rappel interrompu · vérifie les profils, les pages et le vaisseau.'
      return lastRecall
    }
    const skipped = []
    try {
      recall(scene, skipped, automatic)
      lastRecall = ['Configuration rappelée sur les huit postes.', ...skipped].join(' · ')
    } catch {
      lastRecall = 'Rappel incomplet. Vérifie les moniteurs.'
    }
    return lastRecall
  }
  manage.hasRig = (model) => !!model && list.some((s) => s.model === model && s.views)
  // Seul le processus hôte observe le flux. Aucune opération IPC ne peut simuler une entrée.
  manage.observe = () => {
    if (!list.some((s) => s.model)) return
    const data = snapshot()
    const model = vessel(data)
    if (!model) {
      candidate = ''
      if (!data?.active || data.status === 'Sans données' || data.status === 'Flux actif') current = ''
      return
    }
    if (model !== candidate) {
      candidate = model
      return
    }
    if (current === model) return
    if (editing()) return
    current = model
    const scene = list.find((s) => s.model === model)
    if (scene) {
      try {
        lastRecall = startRecall(scene, [], true)
      } catch {
        /* Moniteur débranché pendant le rappel. */
      }
    }
  }
  return manage
}
