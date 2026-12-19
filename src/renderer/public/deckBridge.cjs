const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('liraDeck', {
  read: () => ipcRenderer.invoke('sc:deckRead'),
  tap: (command) => ipcRenderer.invoke('sc:deckTap', command),
  edit: (editing) => ipcRenderer.invoke('sc:deckEdit', editing)
})
