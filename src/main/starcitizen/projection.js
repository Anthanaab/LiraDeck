import { maxCards } from '../../renderer/public/deck/layout.js'
import { randomUUID } from 'node:crypto'
import { BrowserWindow, ipcMain } from 'electron'
import { join } from 'node:path'

// One isolated, non-interactive surface per requested page, shared by viewers.
// Never capture an interactive window (it could be editing keys or showing a dialog).
export function createProjection(directory, cockpitContents) {
  const views = new Map()
  let serial = 0
  function remove(page) {
    const view = views.get(page)
    views.delete(page)
    if (!view.window.isDestroyed()) view.window.destroy()
  }
  function clear() {
    for (const page of views.keys()) remove(page)
  }
  function start(key, { slot, format }) {
    const [width, height] =
      format === 'portrait' ? [720, 1280] : format === 'wide' ? [1512, 648] : [1280, 720]
    const window = new BrowserWindow({
      width,
      height,
      enableLargerThanScreen: true,
      useContentSize: true,
      show: false,
      backgroundColor: '#060e16',
      webPreferences: {
        offscreen: true,
        backgroundThrottling: false,
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
        preload: join(directory, '../projection.cjs')
      }
    })
    // Windows borne la taille initiale à celle de l’écran, même pour une fenêtre
    // hors écran. Sans ce rappel, le format portrait échoue sur un moniteur 1080p.
    window.setContentSize(width, height)
    cockpitContents.add(window.webContents)
    window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
    window.webContents.on('will-navigate', (e) => e.preventDefault())
    const view = { window, slot, format, progress: performance.now() }
    const contents = window.webContents
    contents.setFrameRate(40)
    contents.on('render-process-gone', () => {
      view.failed = true
    })
    // Repaint even when the instrument values are static. Only accept pixels
    // after the renderer has acknowledged this page and its button positions.
    contents.on('paint', (_event, _dirty, image) => {
      const job = view.pending
      if (!job?.layout || image.isEmpty() || view.failed) return
      try {
        const size = image.getSize()
        if (size.width < 1 || Math.abs(size.width / size.height - width / height) > 0.02) return
        const surface =
          size.width === width && size.height === height
            ? image
            : image.resize({ width, height, quality: 'good' })
        const jpeg = surface.toJPEG(82)
        if (!jpeg.length) return
        const { at, count, targets, layout, panels, cadence, preview } = job
        const version = view.frame?.layout === layout ? view.frame.version : randomUUID()
        view.frame = { at, count, targets, layout, version, jpeg, panels, cadence, preview }
        view.progress = performance.now()
      } catch {
        // Keep the previous frame within its freshness limit.
      } finally {
        view.pending = null
      }
    })
    views.set(key, view)
    window
      .loadFile(join(directory, '../deck/index.html'), { query: { slot: String(slot) } })
      .then(() => {
        view.ready = true
        view.progress = performance.now()
      })
      .catch(() => {
        view.failed = true
      })
    return view
  }
  function rendered(event, id, count, targets, panels, cadence, preview) {
    const view = [...views.values()].find(
      (v) => !v.window.isDestroyed() && v.window.webContents === event.sender
    )
    if (
      !view ||
      !view.pending ||
      view.pending.id !== id ||
      event.senderFrame !== event.sender.mainFrame ||
      !Number.isInteger(count) ||
      count < 1 ||
      count > 24 ||
      !Array.isArray(targets) ||
      ![4, 8, 10, 16].includes(cadence) ||
      !Array.isArray(panels) ||
      panels.length > maxCards ||
      panels.some(
        (r) =>
          !Array.isArray(r) || r.length !== 4 || !r.every((n) => Number.isInteger(n) && n >= 0 && n <= 10000)
      ) ||
      targets.length > maxCards
    )
      return
    if (preview) targets = []
    Object.assign(view.pending, { count, targets, panels, cadence, preview, layout: JSON.stringify(targets) })
    event.sender.invalidate()
  }
  ipcMain.on('sc:projected', rendered)
  return {
    clear,
    dispose() {
      clear()
      ipcMain.removeListener('sc:projected', rendered)
    },
    draw(pages, data) {
      // Reuse a surface on page turns. Invalidate any outstanding capture first.
      const missing = [...pages.keys()].filter((p) => p && !views.has(p))
      for (const [page, view] of views) {
        if (view.window.isDestroyed() || performance.now() - view.progress > (view.ready ? 2300 : 6500))
          remove(page)
        else if (!pages.has(page)) {
          const index = missing.findIndex(
            (key) => pages.get(key).slot === view.slot && pages.get(key).format === view.format
          )
          if (index < 0) remove(page)
          else {
            views.delete(page)
            view.frame = view.pending = null
            views.set(missing.splice(index, 1)[0], view)
          }
        }
      }
      for (const [key, request] of pages) {
        if (!key) continue
        const view = views.get(key) ?? start(key, request)
        const at = performance.now()
        if (!view.ready || view.failed || (view.pending && at - view.pending.at < 1200)) continue
        // Match the fastest active viewer. Carry the fractional frame interval
        // across the 60 ms scheduler ticks without replaying missed frames.
        const interval = 1000 / Math.min(request.fps || 16, view.frame?.cadence || 16)
        if (view.frame && view.due > at + 5) continue
        view.due = Math.max(view.due || at, at - 60) + interval
        view.pending = { id: ++serial, at }
        view.window.webContents.send('sc:project', serial, request.page, data)
      }
    },
    read(page) {
      const frame = views.get(page)?.frame
      return frame && performance.now() - frame.at < 1200 ? frame : null
    }
  }
}
