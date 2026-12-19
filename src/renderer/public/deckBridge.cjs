const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('liraDeck', {
  publish: (data) => ipcRenderer.invoke('sc:deckPublish', data),
  shared: (role) => ipcRenderer.invoke('sc:deckShared', role),
  overlay: (show) => ipcRenderer.invoke('sc:deckOverlay', show),
  read: () => ipcRenderer.invoke('sc:deckRead'),
  tap: (command) => ipcRenderer.invoke('sc:deckTap', command),
  edit: (editing) => ipcRenderer.invoke('sc:deckEdit', editing)
})
