import { micShortcut } from './microphone.js'
import { captureStick } from './sticks.js'
import { keyboardKey } from '../shared/micKey.js'
import { attachCockpit, isCockpitWindow } from './starcitizen/index.js'
import { app, shell, BrowserWindow, ipcMain, session, globalShortcut, Menu } from 'electron'
import { join } from 'path'
import { existsSync } from 'fs'
import { getSettings, setSettings, patchSettings, getStarFleet, patchStarFleet } from './store.js'
import { createStarFleet } from './starfleet.js'
import { shipReader } from './tts.js'
import { transcribeCloud } from './stt-cloud.js'
import { createEar, heardOptions } from './stt-windows.js'
import { onWindows } from '../shared/stt.js'
import { setupAutoUpdate, checkForUpdatesManual } from './updater.js'

// En dev, isole les données dans un dossier distinct (`…-dev`) pour ne jamais
// partager/écraser celles de la version packagée. Windows ignore la casse, donc
// `liradeck` (dev) et `Lira Deck` (packagé) seraient sinon le même dossier.
if (process.env.ELECTRON_RENDERER_URL) {
  app.setPath('userData', app.getPath('userData') + '-dev')
}

// Empêche Chromium de suspendre/ralentir le renderer quand la fenêtre est en
// arrière-plan ou OCCULTÉE par un jeu plein écran. Sans ça, le raccourci micro
// global déclenche bien l'événement, mais le renderer occulté ne le traite pas
// (« marche seulement en première fenêtre »). Ces switches sont plus forts que
// `backgroundThrottling: false` (qui ne couvre pas l'occlusion).
app.commandLine.appendSwitch('disable-background-timer-throttling')
app.commandLine.appendSwitch('disable-renderer-backgrounding')
app.commandLine.appendSwitch('disable-backgrounding-occluded-windows')
// Force l'usage du vrai GPU pour WebGL (sinon Electron peut basculer sur un rendu
// logiciel SwiftShader qui casse la compilation des shaders de l’hologramme).
app.commandLine.appendSwitch('ignore-gpu-blocklist')

let mainWindow = null
const starFleet = createStarFleet({ load: getStarFleet, save: patchStarFleet })

function createWindow() {
  // Icône de fenêtre (en dev). En prod, l'exe utilise build/icon.ico.
  const iconPath = join(import.meta.dirname, '../../build/icon.png')

  mainWindow = new BrowserWindow({
    width: 1100,
    height: 760,
    minWidth: 800,
    minHeight: 560,
    show: false,
    backgroundColor: '#0a0e14',
    title: 'Lira Deck',
    icon: existsSync(iconPath) ? iconPath : undefined,
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(import.meta.dirname, '../preload/index.mjs'),
      sandbox: false,
      // Empêche Chromium de ralentir le renderer quand la fenêtre est en
      // arrière-plan (jeu au premier plan) : indispensable pour que le micro
      // et la transcription des commandes vocales continuent de tourner.
      backgroundThrottling: false
    }
  })

  attachCockpit(mainWindow, { starFleet })
  mainWindow.on('ready-to-show', () => mainWindow.show())

  // Les liens externes s'ouvrent dans le navigateur, pas dans l'app.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) shell.openExternal(url)
    return { action: 'deny' }
  })

  if (process.env.ELECTRON_RENDERER_URL) {
    mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    mainWindow.loadFile(join(import.meta.dirname, '../renderer/index.html'))
  }
}

// ---- Raccourci global du micro (bascule ou maintien) ----
let currentGlobalKey = null
let micListener
function sendToRenderer(channel, payload) {
  if (mainWindow && !mainWindow.webContents.isDestroyed()) mainWindow.webContents.send(channel, payload)
}

// Statut renvoyé à l'UI : échec (conflit avec une autre appli) ou joystick débranché.
let globalStatus = { key: '', ok: true, plugged: true }
function tellGlobalStatus(status) {
  globalStatus = { plugged: true, ...status }
  sendToRenderer('stt:globalStatus', globalStatus)
}

function registerGlobalPTT() {
  micListener?.dispose()
  micListener = null
  if (currentGlobalKey) {
    globalShortcut.unregister(currentGlobalKey)
    currentGlobalKey = null
  }
  const key = getSettings().stt?.globalKey
  if (!key) {
    tellGlobalStatus({ key: '', ok: true })
    return
  }
  let ok = false
  try {
    micListener = micShortcut(
      key,
      getSettings().stt?.hold,
      (edge) => sendToRenderer('stt:toggle', edge),
      undefined,
      undefined,
      undefined,
      { onPlugged: (plugged) => micListener && tellGlobalStatus({ key, ok: true, plugged }) }
    )
    if (keyboardKey(key)) ok = globalShortcut.register(key, micListener.press)
  } catch {
    ok = false // accélérateur invalide
  }
  if (ok) currentGlobalKey = key
  // La lecture directe suffit, même si une autre appli a déjà pris le raccourci.
  ok ||= !!micListener?.direct
  tellGlobalStatus({ key, ok, plugged: micListener?.plugged() ?? true })
}

// Résilience (jeux plein écran type Star Citizen) : la registration du raccourci
// global peut être silencieusement perdue. On vérifie régulièrement et on
// ré-enregistre si besoin. Les jeux qui coupent les raccourcis de Windows sont
// couverts par la lecture directe de la touche (voir microphone.js).
function ensureGlobalKeyRegistered() {
  const key = getSettings().stt?.globalKey
  if (!key || !keyboardKey(key)) return
  try {
    if (micListener && !globalShortcut.isRegistered(key)) {
      const ok = globalShortcut.register(key, micListener.press)
      if (ok) {
        currentGlobalKey = key
        tellGlobalStatus({ key, ok: true })
      }
    }
  } catch {
    /* ignore */
  }
}
let globalKeyHeartbeat = null

ipcMain.handle('stt:globalStatus', () => globalStatus)
// Choix d'un bouton de joystick dans les réglages : les appareils ne sont lus que pendant ce choix.
let stopStickCapture = null
function endStickCapture() {
  stopStickCapture?.()
  stopStickCapture = null
}
ipcMain.on('stt:captureStick', (_e, active) => {
  endStickCapture()
  if (!active) return
  try {
    stopStickCapture = captureStick((key) => {
      stopStickCapture = null
      sendToRenderer('stt:stick', key)
    })
  } catch (err) {
    console.error('[micro] joysticks illisibles :', err.message)
  }
})

// ---- IPC : réglages ----
ipcMain.handle('settings:get', () => getSettings())
ipcMain.handle('settings:set', (_e, next) => {
  const merged = setSettings(next)
  registerGlobalPTT() // ré-enregistre si le raccourci global a changé
  return merged
})
// Enregistrement automatique : appelé après chaque pause de saisie, il ne touche
// au raccourci micro que si ses réglages ont changé.
ipcMain.handle('settings:patch', (_e, patch) => {
  const merged = patchSettings(patch)
  if (patch.stt) registerGlobalPTT()
  return merged
})

// ---- IPC : synthèse vocale (TTS) ----
const readShip = shipReader(join(app.getAppPath(), 'resources/voices'))
ipcMain.handle('tts:speak', (_e, { lines, voice, language } = {}) => {
  try {
    if (!Array.isArray(lines) || !lines.every((line) => typeof line === 'string')) return { ok: false }
    const sound = readShip(lines, voice, language)
    return sound ? { ok: true, dataUrl: 'data:audio/mpeg;base64,' + sound.toString('base64') } : { ok: false }
  } catch (err) {
    console.error('[voix] lecture impossible :', err)
    return { ok: false }
  }
})

// ---- IPC : Star Fleet (lecture seule) ----
ipcMain.handle('starfleet:status', (_e, force) => starFleet.status(force))
ipcMain.handle('starfleet:login', async (_e, form) => {
  try {
    await starFleet.login(form)
    return { ok: true }
  } catch (err) {
    return { ok: false, error: err.message }
  }
})
ipcMain.handle('starfleet:logout', () => starFleet.logout())

// Version de l'app (affichée dans l'UI).
ipcMain.handle('app:version', () => app.getVersion())

ipcMain.handle('update:check', () => checkForUpdatesManual())

// Moteur vocal de Windows, livré à côté de l’application.
const ear = createEar(
  app.isPackaged ? join(process.resourcesPath, 'LiraEcoute.exe') : join(app.getAppPath(), 'native/bin/LiraEcoute.exe')
)
ipcMain.handle('stt:windowsCheck', async () => {
  try {
    await ear.check(getSettings().language)
    return { ok: true }
  } catch (err) {
    return { ok: false, error: err.message }
  }
})
ipcMain.handle('stt:windowsMicrophone', () => shell.openExternal('ms-settings:privacy-microphone'))
ipcMain.handle('stt:windowsLanguages', () => shell.openExternal('ms-settings:regionlanguage'))

// Transcription via un moteur cloud (Groq/OpenAI/OpenRouter/custom). Reçoit un
// WAV (ArrayBuffer) ; renvoie le texte. La clé reste côté main (jamais exposée).
ipcMain.handle('stt:transcribeCloud', async (_e, wavBuffer, options) => {
  try {
    const settings = getSettings()
    if (options?.provider !== settings.stt.provider)
      return { ok: false, error: 'Le service de transcription vient de changer. Réessaie.' }
    if (onWindows(settings.stt))
      return { ok: true, text: await ear.hear(Buffer.from(wavBuffer), heardOptions(settings, options)) }
    return { ok: true, text: await transcribeCloud(wavBuffer, settings, options.deck === true) }
  } catch (err) {
    return { ok: false, error: err.message || String(err) }
  }
})

app.whenReady().then(() => {
  // Pas de barre de menu : sinon la touche Alt l'active et avale la 2e touche
  // des raccourcis combinés (ex. Alt+1) du Push-to-Talk.
  Menu.setApplicationMenu(null)

  // Réserver le plein écran HTML aux deux fenêtres locales du cockpit et la copie à la fenêtre principale.
  const allowed = (contents, permission) =>
    permission === 'media' ||
    permission === 'microphone' ||
    // Écrire du texte dans le presse-papiers, jamais le lire.
    (permission === 'clipboard-sanitized-write' && contents === mainWindow?.webContents) ||
    (permission === 'fullscreen' && isCockpitWindow(contents))
  session.defaultSession.setPermissionRequestHandler((contents, permission, callback) => {
    callback(allowed(contents, permission))
  })
  session.defaultSession.setPermissionCheckHandler(allowed)

  createWindow()
  registerGlobalPTT()
  // Heartbeat anti-perte du raccourci global (toutes les 5 s).
  globalKeyHeartbeat = setInterval(ensureGlobalKeyRegistered, 5000)
  setupAutoUpdate(() => mainWindow)
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('will-quit', () => {
  ear.stop()
  endStickCapture()
  micListener?.dispose()
  if (globalKeyHeartbeat) clearInterval(globalKeyHeartbeat)
  globalShortcut.unregisterAll()
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
