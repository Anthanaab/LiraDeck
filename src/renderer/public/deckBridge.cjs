const { contextBridge, ipcRenderer } = require('electron')
// Dans le contexte isolé, une seule demande pendant la propagation du clic physique.
let gesture
window.addEventListener(
  'click',
  (event) => {
    gesture =
      event.isTrusted && event.detail === 1 && event.target.closest?.('#pads .pad:enabled') ? event : null
  },
  true
)
contextBridge.exposeInMainWorld('liraDeck', {
  onConfigureKeys: (callback) => {
    ipcRenderer.on('sc:configureKeys', () => callback())
  },
  publish: (data) => ipcRenderer.invoke('sc:deckPublish', data),
  shared: (role) => ipcRenderer.invoke('sc:deckShared', role),
  overlay: (show) => ipcRenderer.invoke('sc:deckOverlay', show),
  read: () => ipcRenderer.invoke('sc:deckRead'),
  tap: (command) => {
    if (!gesture?.eventPhase) return Promise.resolve('Appui direct requis')
    gesture = null
    return ipcRenderer.invoke('sc:deckTap', command)
  },
  edit: (editing) => ipcRenderer.invoke('sc:deckEdit', editing)
})
