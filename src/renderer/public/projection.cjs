const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('liraProjection', {
  onFrame(callback) {
    ipcRenderer.on('sc:project', (_, id, page, data) => {
      const { count, targets } = callback(page, data)
      requestAnimationFrame(() =>
        requestAnimationFrame(() => ipcRenderer.send('sc:projected', id, count, targets))
      )
    })
  }
})
