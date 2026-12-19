import { addresses, createLan } from './lan.js'
import { BrowserWindow, ipcMain, screen } from 'electron'
import { join } from 'node:path'
import { createSession } from './session.js'
import { createTablet } from './tablet.js'

const cockpitContents = new WeakSet()

export function isCockpitWindow(contents) {
  return cockpitContents.has(contents) && !contents.isDestroyed()
}

export function attachCockpit(owner) {
  const session = createSession()
  const published = new Map()
  session.shared = (role) => published.get(['Pilote', 'Ingénieur', 'Copilote'][role] ?? role) ?? null
  const directory = process.env.ELECTRON_RENDERER_URL
    ? join(import.meta.dirname, '../../src/renderer/public/cockpit')
    : join(import.meta.dirname, '../renderer/cockpit')
  const tablet = createTablet(directory, session.snapshot, {
    shared: session.shared,
    read: () => session.deck('usb'),
    tap: (cmd) => session.trigger('usb', cmd)
  })
  const lan = createLan(directory, session)
  let livePanel
  const decks = new Map()
  function openWindow(preview, slot = 1) {
    if (!Number.isInteger(slot) || slot < 1 || slot > 8) return
    let panel = preview ? decks.get(slot)?.panel : livePanel
    if (panel && !panel.isDestroyed()) {
      panel.show()
      panel.focus()
      return
    }
    const current = screen.getDisplayMatching(owner.getBounds())
    const other = screen.getAllDisplays().filter((d) => d.id !== current.id)[slot - 1]
    panel = new BrowserWindow({
      ...(other ? other.workArea : { width: 1050, height: 680 }),
      title: preview ? 'Lira Deck' : 'Lira Star Citizen',
      backgroundColor: '#060e16',
      autoHideMenuBar: true,
      webPreferences: {
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
        preload: join(directory, preview ? '../deckBridge.cjs' : '../readPanel.cjs'),
        backgroundThrottling: false
      }
    })
    cockpitContents.add(panel.webContents)
    panel.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
    panel.webContents.on('will-navigate', (event) => event.preventDefault())
    if (preview) {
      decks.set(slot, { panel, editing: false })
      panel.once('closed', () => {
        decks.get(slot)?.overlay?.destroy()
        decks.delete(slot)
      })
    } else livePanel = panel
    panel.loadFile(
      join(directory, preview ? '../deck/index.html' : 'index.html'),
      preview ? { query: { slot: String(slot) } } : {}
    )
  }
  const deckActions = {
    deckShared: (_, role) => session.shared(role),
    deckPublish: (_, data) => {
      if (!['Pilote', 'Ingénieur', 'Copilote'].includes(data?.role) || JSON.stringify(data).length > 524288)
        return false
      published.set(data.role, data)
      return true
    },
    deckOverlay: (entry, show) => {
      if (!show) {
        entry.overlay?.destroy()
        return false
      }
      if (entry.overlay) return true
      const overlay = new BrowserWindow({
        ...screen.getPrimaryDisplay().bounds,
        frame: false,
        transparent: true,
        focusable: false,
        skipTaskbar: true,
        resizable: false,
        show: false,
        webPreferences: {
          sandbox: true,
          contextIsolation: true,
          nodeIntegration: false,
          preload: join(directory, '../deckBridge.cjs'),
          backgroundThrottling: false
        }
      })
      entry.overlay = overlay
      overlay.once('closed', () => {
        entry.overlay = null
      })
      overlay.setIgnoreMouseEvents(true)
      overlay.setAlwaysOnTop(true, 'screen-saver')
      overlay.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
      overlay.webContents.on('will-navigate', (e) => e.preventDefault())
      overlay.once('ready-to-show', () => overlay.showInactive())
      overlay.loadFile(join(directory, '../deck/index.html'), { query: { overlay: '1' } })
      return true
    },
    deckRead: ({ panel: deck, editing }) => {
      const data = session.deck('desktop')
      if (process.platform === 'win32') {
        const focusable = editing || !data.controls?.keys.length
        if (deck.isFocusable() !== focusable) deck.setFocusable(focusable)
      }
      return data
    },
    deckTap: ({ editing }, cmd) => (editing ? 'Édition en cours' : session.trigger('desktop', cmd)),
    deckEdit: (entry, value) => {
      entry.editing = value === true
      if (process.platform === 'win32' && entry.editing) entry.panel.setFocusable(true)
    }
  }
  const actions = {
    ...deckActions,
    snapshot: () => ({ ...session.deck('owner'), lan: lan.current() }),
    lanList: addresses,
    lanStart: lan.open,
    lanStop: lan.close,
    lanReset: lan.reset,
    lanInvite: lan.invite,
    lanRevoke: lan.revoke,
    enable: (options) =>
      session.enable({
        ...options,
        lan: lan.authorize(options?.devices),
        usb: !!tablet.current() && options?.usb === true
      }),
    lock: session.lock,
    start: session.start,
    disconnect: session.disconnect,
    simulate: session.simulate,
    openPanel: () => openWindow(false),
    openDeck: (slot) => openWindow(true, slot),
    usbStart: () => tablet.open(),
    usbStop: () => {
      session.lock()
      tablet.close()
    },
    usbCode: tablet.current
  }
  for (const [name, handler] of Object.entries(actions)) {
    ipcMain.handle('sc:' + name, (event, value) => {
      if (event.senderFrame !== event.sender.mainFrame) return
      if (Object.hasOwn(deckActions, name)) {
        if (name === 'deckRead' && [...decks.values()].some((d) => d.overlay?.webContents === event.sender))
          return session.snapshot()
        const entry = [...decks.values()].find(
          ({ panel }) => !panel.isDestroyed() && event.sender === panel.webContents
        )
        if (!entry) return
        return handler(entry, value)
      } else if (event.sender !== owner.webContents) {
        if (
          name === 'snapshot' &&
          livePanel &&
          !livePanel.isDestroyed() &&
          event.sender === livePanel.webContents
        )
          return session.snapshot()
        return
      }
      return handler(value)
    })
  }
  function stop() {
    lan.close()
    session.disconnect()
    tablet.close()
    for (const window of [livePanel, ...Array.from(decks.values(), (entry) => entry.panel)])
      if (window && !window.isDestroyed()) window.destroy()
  }
  owner.webContents.on('render-process-gone', stop)
  owner.webContents.on('did-start-navigation', (_event, _url, inPlace, main) => {
    if (main && !inPlace) stop()
  })
  owner.on('closed', () => {
    stop()
    for (const name of Object.keys(actions)) ipcMain.removeHandler('sc:' + name)
  })
}
