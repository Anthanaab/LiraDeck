const { app, BrowserWindow, screen } = require('electron')
app.disableHardwareAcceleration()
app.whenReady().then(async () => {
  console.log('screen', JSON.stringify(screen.getPrimaryDisplay().size), screen.getPrimaryDisplay().scaleFactor)
  for (const [width, height] of [[1280, 720], [720, 1280], [1512, 648]]) {
    const w = new BrowserWindow({ width, height, enableLargerThanScreen: true, useContentSize: true, show: false, webPreferences: { offscreen: true, backgroundThrottling: false } })
    const seen = {}
    const t = performance.now()
    let first
    w.webContents.on('paint', (_e, _d, i) => { first ??= Math.round(performance.now() - t); const s = i.getSize(); const k = s.width + 'x' + s.height; seen[k] = (seen[k] || 0) + 1 })
    await w.loadURL('data:text/html,<body style="background:red">x')
    const wait = () => new Promise((r) => setTimeout(r, 1500))
    w.webContents.invalidate(); await wait()
    console.log('demande', width, height, 'contenu', w.getContentSize(), 'paint', JSON.stringify(seen), 'premier ms', first)
    w.setContentSize(width, height); w.webContents.invalidate(); await wait()
    console.log('  apres setContentSize', w.getContentSize(), JSON.stringify(seen))
    w.destroy()
  }
  app.exit(0)
})
app.on('window-all-closed', () => {})
