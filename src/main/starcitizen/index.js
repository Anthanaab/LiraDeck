import { BrowserWindow, ipcMain, screen } from 'electron'
import { join } from 'node:path'
import { createSession } from './session.js'
import { createTablet } from './tablet.js'

export function attachCockpit(owner) {
  const session = createSession()
  const directory = process.env.ELECTRON_RENDERER_URL
    ? join(import.meta.dirname, '../../src/renderer/public/cockpit')
    : join(import.meta.dirname, '../renderer/cockpit')
  const tablet = createTablet(directory, session.snapshot)
  let livePanel, deck
  function openWindow(preview) {
    let panel = preview ? deck : livePanel
    if (panel && !panel.isDestroyed()) {
      panel.show()
      panel.focus()
      return
    }
    const current = screen.getDisplayMatching(owner.getBounds())
    const other = screen.getAllDisplays().find((d) => d.id !== current.id)
    panel = new BrowserWindow({
      ...(other ? other.workArea : { width: 1050, height: 680 }),
      title: preview ? 'Lira Deck' : 'Lira Star Citizen',
      backgroundColor: '#060e16',
      autoHideMenuBar: true,
      webPreferences: {
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
        ...(preview ? {} : { preload: join(directory, '../readPanel.cjs') }),
        backgroundThrottling: false
      }
    })
    panel.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
    panel.webContents.on('will-navigate', (event) => event.preventDefault())
    if (preview) deck = panel
    else livePanel = panel
    panel.loadFile(join(directory, preview ? '../deck/index.html' : 'index.html'))
  }
  const actions = {
    snapshot: session.snapshot,
    start: session.start,
    disconnect: session.disconnect,
    simulate: session.simulate,
    openPanel: () => openWindow(false),
    openDeck: () => openWindow(true),
    usbStart: () => tablet.open(),
    usbStop: tablet.close,
    usbCode: tablet.current
  }
  for (const [name, handler] of Object.entries(actions)) {
    ipcMain.handle('sc:' + name, (event, value) => {
      if (event.senderFrame !== event.sender.mainFrame) return
      if (
        event.sender !== owner.webContents &&
        !(
          name === 'snapshot' &&
          livePanel &&
          !livePanel.isDestroyed() &&
          event.sender === livePanel.webContents
        )
      )
        return
      return handler(value)
    })
  }
  function stop() {
    session.disconnect()
    tablet.close()
    for (const window of [livePanel, deck]) if (window && !window.isDestroyed()) window.destroy()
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
