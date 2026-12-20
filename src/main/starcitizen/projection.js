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
  function start(slot, page) {
    const window = new BrowserWindow({
      width: 1280,
      height: 720,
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
    cockpitContents.add(window.webContents)
    window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
    window.webContents.on('will-navigate', (e) => e.preventDefault())
    const view = { window, progress: performance.now() }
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
        if (size.width < 1 || Math.abs(size.width / size.height - 16 / 9) > 0.02) return
        const surface =
          size.width === 1280 && size.height === 720
            ? image
            : image.resize({ width: 1280, height: 720, quality: 'good' })
        const jpeg = surface.toJPEG(82)
        if (!jpeg.length) return
        const { at, count, targets, layout } = job
        const version = view.frame?.layout === layout ? view.frame.version : randomUUID()
        view.frame = { at, count, targets, layout, version, jpeg }
        view.progress = performance.now()
      } catch {
        // Keep the previous frame within its freshness limit.
      } finally {
        view.pending = null
      }
    })
    views.set(page, view)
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
  function rendered(event, id, count, targets) {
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
      targets.length > 48
    )
      return
    Object.assign(view.pending, { count, targets, layout: JSON.stringify(targets) })
    event.sender.invalidate()
  }
  ipcMain.on('sc:projected', rendered)
  return {
    clear,
    dispose() {
      clear()
      ipcMain.removeListener('sc:projected', rendered)
    },
    draw(slot, pages, data) {
      // Reuse a surface on page turns. Invalidate any outstanding capture first.
      const missing = [...pages].filter((p) => p && !views.has(p))
      for (const [page, view] of views) {
        if (view.window.isDestroyed() || performance.now() - view.progress > (view.ready ? 2300 : 6500))
          remove(page)
        else if (!pages.has(page)) {
          if (!missing.length) remove(page)
          else {
            views.delete(page)
            view.frame = view.pending = null
            views.set(missing.pop(), view)
          }
        }
      }
      for (const page of pages) {
        if (!page) continue
        const view = views.get(page) ?? start(slot, page)
        const at = performance.now()
        if (!view.ready || view.failed || (view.pending && at - view.pending.at < 1200)) continue
        view.pending = { id: ++serial, at }
        view.window.webContents.send('sc:project', serial, page, data)
      }
    },
    read(page) {
      const frame = views.get(page)?.frame
      return frame && performance.now() - frame.at < 1200 ? frame : null
    }
  }
}
