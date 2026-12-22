import { micShortcut } from './microphone.js'
import { attachCockpit, isCockpitWindow } from './starcitizen/index.js'
import { app, shell, BrowserWindow, ipcMain, session, globalShortcut, Menu } from 'electron'
import { join } from 'path'
import { existsSync } from 'fs'
import { getSettings, setSettings, patchSettings } from './store.js'
import { listVoices, synthesize, cleanForSpeech } from './tts.js'
import { transcribeCloud } from './stt-cloud.js'
import { pendingTransfer, loadTransfer, closeTransfer, writeTransfer } from './transfer.js'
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

  attachCockpit(mainWindow)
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

function registerGlobalPTT() {
  micListener?.dispose()
  micListener = null
  if (currentGlobalKey) {
    globalShortcut.unregister(currentGlobalKey)
    currentGlobalKey = null
  }
  const key = getSettings().stt?.globalKey
  if (!key) {
    sendToRenderer('stt:globalStatus', { key: '', ok: true })
    return
  }
  let ok = false
  try {
    micListener = micShortcut(key, getSettings().stt?.hold, edge => sendToRenderer('stt:toggle', edge))
    ok = globalShortcut.register(key, micListener.press)
  } catch {
    ok = false // accélérateur invalide
  }
  if (ok) currentGlobalKey = key
  // Statut renvoyé à l'UI : permet d'afficher un échec (conflit avec une autre appli).
  sendToRenderer('stt:globalStatus', { key, ok })
}

// Résilience (jeux plein écran type Star Citizen) : la registration du raccourci
// global peut être silencieusement perdue. On vérifie régulièrement et on
// ré-enregistre si besoin. (Ne couvre pas les jeux qui capturent TOUT le clavier
// en exclusif — là, il faudrait un hook bas niveau.)
function ensureGlobalKeyRegistered() {
  const key = getSettings().stt?.globalKey
  if (!key) return
  try {
    if (micListener && !globalShortcut.isRegistered(key)) {
      const ok = globalShortcut.register(key, micListener.press)
      if (ok) {
        currentGlobalKey = key
        sendToRenderer('stt:globalStatus', { key, ok: true })
      }
    }
  } catch {
    /* ignore */
  }
}
let globalKeyHeartbeat = null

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
ipcMain.handle('tts:voices', async () => {
  try {
    return { ok: true, voices: await listVoices() }
  } catch (err) {
    return { ok: false, error: err.message || String(err) }
  }
})

ipcMain.handle('tts:speak', async (_e, { text, voice }) => {
  let spoken
  try {
    const { voice: voiceSettings } = getSettings()
    if (voiceSettings.engine === 'windows' || typeof voice === 'object')
      return { ok: false, error: 'Synthèse Windows locale activée. Edge TTS est désactivé.' }
    spoken = cleanForSpeech(text)
    if (!spoken || !spoken.trim()) return { ok: false, error: 'Texte vide après nettoyage.' }
    const buf = await synthesize(spoken, voice)
    return { ok: true, dataUrl: `data:audio/mp3;base64,${buf.toString('base64')}` }
  } catch (err) {
    // Le texte nettoyé revient uniquement à la fenêtre qui a demandé la lecture.
    return { ok: false, error: err.message, fallbackText: typeof spoken === 'string' ? spoken : undefined }
  }
})

// Version de l'app (affichée dans l'UI).
ipcMain.handle('app:version', () => app.getVersion())

// ---- IPC : cockpits préparés par LiraOS ----
ipcMain.handle('transfer:pending', () => pendingTransfer())
ipcMain.handle('transfer:load', () => loadTransfer())
ipcMain.handle('transfer:dismiss', () => closeTransfer())
let reopening = false
ipcMain.handle('transfer:finish', (_e, previous) => {
  const data = loadTransfer()
  closeTransfer()
  // Rouvrir la fenêtre recharge les cockpits, les configurations et le journal importés.
  const old = mainWindow
  reopening = true
  old.once('closed', () => {
    try {
      writeTransfer(data, previous)
    } catch (err) {
      console.error('[transfert]', err)
    }
    createWindow()
    registerGlobalPTT()
    reopening = false
  })
  setImmediate(() => old.close())
})

ipcMain.handle('update:check', () => checkForUpdatesManual())

// Transcription via un moteur cloud (Groq/OpenAI/OpenRouter/custom). Reçoit un
// WAV (ArrayBuffer) ; renvoie le texte. La clé reste côté main (jamais exposée).
ipcMain.handle('stt:transcribeCloud', async (_e, wavBuffer, options) => {
  try {
    const settings = getSettings()
    if (options?.provider !== settings.stt.provider)
      return { ok: false, error: 'Le service de transcription vient de changer. Réessaie.' }
    return { ok: true, text: await transcribeCloud(wavBuffer, settings, options.deck === true) }
  } catch (err) {
    return { ok: false, error: err.message || String(err) }
  }
})

app.whenReady().then(() => {
  // Pas de barre de menu : sinon la touche Alt l'active et avale la 2e touche
  // des raccourcis combinés (ex. Alt+1) du Push-to-Talk.
  Menu.setApplicationMenu(null)

  // Réserver le plein écran HTML aux deux fenêtres locales du cockpit.
  const allowed = (contents, permission) =>
    permission === 'media' ||
    permission === 'microphone' ||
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
  micListener?.dispose()
  if (globalKeyHeartbeat) clearInterval(globalKeyHeartbeat)
  globalShortcut.unregisterAll()
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin' && !reopening) app.quit()
})
