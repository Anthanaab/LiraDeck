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
      webPreferences: {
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
    const view = { window }
    views.set(page, view)
    window
      .loadFile(join(directory, '../deck/index.html'), { query: { slot: String(slot) } })
      .then(() => {
        view.ready = true
      })
      .catch(() => {
        view.ready = false
      })
    return view
  }
  async function rendered(event, id, count, targets) {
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
    const { at } = view.pending
    try {
      const image = await event.sender.capturePage(undefined, { stayHidden: true, stayAwake: true })
      if (view.pending?.id !== id || image.isEmpty()) return
      const surface = image.getSize().width === 1280 ? image : image.resize({ width: 1280 })
      const layout = JSON.stringify(targets)
      const version = view.frame?.layout === layout ? view.frame.version : randomUUID()
      view.frame = { at, count, targets, layout, version, jpeg: surface.toJPEG(82) }
    } catch {
      view.frame = null
    } finally {
      if (view.pending?.id === id) view.pending = null
    }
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
        if (view.window.isDestroyed()) remove(page)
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
        if (!view.ready || (view.pending && at - view.pending.at < 650)) continue
        view.pending = { id: ++serial, at }
        view.window.webContents.send('sc:project', serial, page, data)
      }
    },
    read(page) {
      const frame = views.get(page)?.frame
      return frame && performance.now() - frame.at < 650 ? frame : null
    }
  }
}
