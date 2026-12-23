import { BrowserWindow } from 'electron'
import { join } from 'node:path'

const width = 1280
const height = 720

// Les aperçus demandés par la fenêtre principale : un tableau enregistré ou un modèle.
export function shotQuery(request) {
  const { slot, index, page, id, model } = request || {}
  if (typeof model === 'string' && model && model.length <= 120) return { apercu: '1', model }
  const whole = (n, max) => Number.isInteger(n) && n >= 0 && n < max
  if (!whole(slot - 1, 8) || !whole(index, 200) || !whole(page, 24)) return null
  if (id !== undefined && !whole(id, Number.MAX_SAFE_INTEGER)) return null
  const wanted = { slot, index, page, ...(id === undefined ? {} : { id }) }
  return { apercu: '1', ...Object.fromEntries(Object.entries(wanted).map(([k, v]) => [k, String(v)])) }
}

// Image d’un tableau fermé, dessinée par le vrai Deck dans une fenêtre cachée : valeurs de
// démonstration, aucun pont vers l’application, donc ni télémétrie, ni commande, ni réglage.
// Une seule fenêtre à la fois, fermée dès que la file est vide.
export function createBoardShots(directory, cockpitContents) {
  let window,
    waiting = 0,
    queue = Promise.resolve()
  function close() {
    if (window && !window.isDestroyed()) window.destroy()
    window = null
  }
  function open() {
    if (window && !window.isDestroyed()) return window
    window = new BrowserWindow({
      width,
      height,
      enableLargerThanScreen: true,
      useContentSize: true,
      show: false,
      backgroundColor: '#060e16',
      webPreferences: {
        offscreen: true,
        backgroundThrottling: false,
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false
      }
    })
    window.setContentSize(width, height)
    cockpitContents.add(window.webContents)
    window.webContents.setAudioMuted(true)
    window.webContents.setFrameRate(20)
    window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
    window.webContents.on('will-navigate', (event) => event.preventDefault())
    return window
  }
  async function draw(query) {
    const target = open()
    const contents = target.webContents
    await target.loadFile(join(directory, '../deck/index.html'), { query })
    if (!(await contents.executeJavaScript('window.liraShot'))) return null
    const image = await new Promise((resolve) => {
      contents.once('paint', (_event, _dirty, painted) => resolve(painted))
      contents.invalidate()
    })
    if (image.isEmpty()) return null
    const small = image.resize({ width: 960, height: 540, quality: 'good' })
    return 'data:image/jpeg;base64,' + small.toJPEG(82).toString('base64')
  }
  function take(request) {
    const query = shotQuery(request)
    if (!query || waiting >= 80) return null
    waiting++
    const shot = queue.then(async () => {
      let timer
      try {
        const late = new Promise((_, reject) => {
          timer = setTimeout(() => reject(Error('Aperçu trop long')), 8000)
        })
        return await Promise.race([draw(query), late])
      } catch {
        close()
        return null
      } finally {
        clearTimeout(timer)
        if (!--waiting) close()
      }
    })
    queue = shot
    return shot
  }
  return { take, close }
}
