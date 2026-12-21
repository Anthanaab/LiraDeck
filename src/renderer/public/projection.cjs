const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('liraProjection', {
  onFrame(callback) {
    ipcRenderer.on('sc:project', (_, id, page, data) => {
      const { count, targets, panels, cadence, preview } = callback(page, data)
      // Scheduling a paint cannot depend solely on background animation frames.
      let delivered = false
      const ready = () => {
        if (delivered) return
        delivered = true
        clearTimeout(fallback)
        ipcRenderer.send('sc:projected', id, count, targets, panels, cadence, preview)
      }
      const fallback = setTimeout(ready, 100)
      // Defer until the frame has been committed without waiting another full refresh.
      requestAnimationFrame(() => setTimeout(ready, 0))
    })
  }
})
