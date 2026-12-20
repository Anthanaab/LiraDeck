import electronUpdater from 'electron-updater'
import { app, ipcMain } from 'electron'

const { autoUpdater } = electronUpdater

// Les notes de version (corps de la release GitHub) peuvent arriver en string
// (markdown) ou en tableau [{version, note}]. On normalise en texte.
function normalizeNotes(info) {
  const n = info && info.releaseNotes
  if (!n) return ''
  if (Array.isArray(n)) {
    return n.map((x) => (typeof x === 'string' ? x : x?.note || '')).join('\n\n')
  }
  return String(n)
}

// Auto-update via electron-updater (feed GitHub Releases).
// Ne tourne qu'en version packagée ; en dev c'est un no-op.
export function setupAutoUpdate(getWindow) {
  if (!app.isPackaged || app.getVersion().includes('-test.')) return

  const send = (channel, payload) => {
    const win = getWindow()
    if (win && !win.webContents.isDestroyed()) win.webContents.send(channel, payload)
  }

  autoUpdater.autoDownload = true
  autoUpdater.autoInstallOnAppQuit = true

  autoUpdater.on('update-available', (info) =>
    send('update:available', { version: info.version, notes: normalizeNotes(info) })
  )
  autoUpdater.on('update-not-available', () => send('update:none', {}))
  autoUpdater.on('download-progress', (p) =>
    send('update:progress', { percent: Math.round(p.percent) })
  )
  autoUpdater.on('update-downloaded', (info) =>
    send('update:ready', { version: info.version, notes: normalizeNotes(info) })
  )
  autoUpdater.on('error', (err) => send('update:error', String((err && err.message) || err)))

  ipcMain.handle('update:install', () => autoUpdater.quitAndInstall())

  // Vérifie au démarrage, puis toutes les 6 heures.
  const check = () => autoUpdater.checkForUpdates().catch(() => {})
  check()
  setInterval(check, 6 * 60 * 60 * 1000)
}

// Vérification manuelle (bouton des réglages). Renvoie l'état pour le dev.
export function checkForUpdatesManual() {
  if (!app.isPackaged || app.getVersion().includes('-test.')) return { ok: false, dev: true }
  autoUpdater.checkForUpdates().catch(() => {})
  return { ok: true }
}
