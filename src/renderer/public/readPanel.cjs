const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('readPanel', () => ipcRenderer.invoke('sc:snapshot'))
