const { contextBridge, ipcRenderer } = require('electron')
// Dans le contexte isolé, une seule demande pendant la propagation du clic physique.
let gesture, consent
window.addEventListener(
  'click',
  (event) => {
    consent =
      event.isTrusted && event.detail === 1 && event.target.closest?.('#commands[open] #authorizeApi:enabled, #characterHud[open] .emoteEnable:enabled')
        ? event
        : null
    gesture =
      event.isTrusted &&
      event.detail === 1 &&
      event.target.closest?.(
        '#pads .pad:enabled, #wheel[open] .wheelItem.action:enabled, #hud .tabPower button[data-power]:enabled, #hud .tabPips button[data-pip]:enabled, #hud .tabDrive button[data-drive]:enabled, #characterHud[open] .emoteKeys button[data-emote]:enabled'
      )
        ? event
        : null
  },
  true
)
contextBridge.exposeInMainWorld('liraDeck', {
  view: (value) => ipcRenderer.invoke('sc:deckView', value),
  onRestore: (callback) => { ipcRenderer.on('sc:restoreDeck', (_, value) => callback(value)) },
  openStudio: (target) => ipcRenderer.invoke('sc:deckStudio',target),
  publish: (data) => ipcRenderer.invoke('sc:deckPublish', data),
  shared: (role) => ipcRenderer.invoke('sc:deckShared', role),
  overlay: (show) => ipcRenderer.invoke('sc:deckOverlay', show),
  exitFull: () => ipcRenderer.invoke('sc:deckExitFull'),
  read: () => ipcRenderer.invoke('sc:deckRead'),
  starFleet: () => ipcRenderer.invoke('sc:deckStarFleet'),
  authorizeApi: () => {
    if (!consent?.eventPhase) return Promise.resolve('Confirmation locale requise')
    consent = null
    return ipcRenderer.invoke('sc:deckAuthorizeApi')
  },
  lock: () => ipcRenderer.invoke('sc:deckLock'),
  tap: (command) => {
    if (!gesture?.eventPhase) return Promise.resolve('Appui direct requis')
    gesture = null
    return ipcRenderer.invoke('sc:deckTap', command)
  },
  edit: (editing) => ipcRenderer.invoke('sc:deckEdit', editing)
})
