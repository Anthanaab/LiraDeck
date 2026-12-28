// Après npm run build : deux cockpits placés, fermés, puis retrouvés au même endroit avec
// la même vue après un redémarrage, par le bouton puis au lancement. LIRA_SHOTS garde l’accueil.
const { _electron } = require('playwright-core')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const temp = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'lira-places-'))
const slotOf = (window) => Number(/deck\/index\.html\?slot=(\d)/.exec(window.url())?.[1])
const spots = { 1: { x: 40, y: 60, width: 620, height: 420 }, 2: { x: 300, y: 200, width: 560, height: 380 } }

async function start() {
  const app = await _electron.launch({
    executablePath: require('electron'),
    args: ['--no-sandbox', '--disable-gpu', '--user-data-dir=' + temp, '.'],
    timeout: 15000
  })
  const p = await app.firstWindow()
  p.setDefaultTimeout(8000)
  await p.locator('.deck-banner').waitFor()
  return { app, p }
}
async function decks(app, count) {
  for (let i = 0; i < 80; i++) {
    const found = app.windows().filter(slotOf)
    if (found.length === count) return Object.fromEntries(found.map((window) => [slotOf(window), window]))
    await new Promise((ok) => setTimeout(ok, 100))
  }
  throw Error('Cockpits ouverts : ' + app.windows().map((w) => w.url()))
}
const geometry = (app) =>
  app.evaluate(({ BrowserWindow }) =>
    Object.fromEntries(
      BrowserWindow.getAllWindows().flatMap((w) => {
        const slot = /deck\/index\.html\?slot=(\d)/.exec(w.webContents.getURL())?.[1]
        return slot ? [[slot, { ...w.getBounds(), full: w.isFullScreen() }]] : []
      })
    )
  )
// La barre de titre peut décaler la fenêtre de quelques pixels selon le système.
function near(found, wanted, what) {
  for (const key of ['x', 'y', 'width', 'height'])
    assert.ok(Math.abs(found[key] - wanted[key]) <= 2, what + ' · ' + JSON.stringify({ found, wanted }))
}
;(async () => {
  let { app, p } = await start()
  try {
    const group = () => p.getByRole('button', { name: /^Ouvrir mes cockpits/ })
    assert.equal(await group().isDisabled(), true)
    for (const slot of [1, 2]) {
      await p.getByLabel('Fenêtre du Deck').selectOption(String(slot))
      await p.getByRole('button', { name: 'Ouvrir le tableau', exact: true }).click()
      const deck = (await decks(app, slot))[slot]
      await deck.locator('#board[data-tableau]').waitFor()
    }
    await app.evaluate(({ BrowserWindow }, wanted) => {
      for (const w of BrowserWindow.getAllWindows()) {
        const slot = /deck\/index\.html\?slot=(\d)/.exec(w.webContents.getURL())?.[1]
        if (slot) w.setBounds(wanted[slot])
      }
    }, spots)
    await (await decks(app, 2))[2].evaluate(() => document.getElementById('immersive').click())
    await p.waitForTimeout(1200)
    const placed = await geometry(app)
    for (const slot of [1, 2]) near(placed[slot], spots[slot], 'Placement ' + slot)
    await p.evaluate(() => window.dispatchEvent(new Event('focus')))
    for (const slot of [1, 2]) await p.getByLabel(`Ouvrir l’écran ${slot} avec mes cockpits`).click()
    await group().filter({ hasText: '(2)' }).waitFor()
    if (process.env.LIRA_SHOTS) await p.screenshot({ path: path.join(process.env.LIRA_SHOTS, 'cockpits.png') })
    await app.close()

    ;({ app, p } = await start())
    await p.waitForTimeout(1000)
    assert.equal(app.windows().filter(slotOf).length, 0)
    await group().click()
    let open = await decks(app, 2)
    await open[2].locator('body.immersed').waitFor()
    assert.equal(await open[1].locator('body.immersed').count(), 0)
    await p.waitForTimeout(800)
    let back = await geometry(app)
    for (const slot of [1, 2]) near(back[slot], placed[slot], 'Bouton ' + slot)
    await p.getByLabel('Les ouvrir aussi au lancement de Lira Deck').click()
    await p.waitForTimeout(300)
    await app.close()

    ;({ app, p } = await start())
    open = await decks(app, 2)
    await open[2].locator('body.immersed').waitFor()
    await p.waitForTimeout(800)
    back = await geometry(app)
    for (const slot of [1, 2]) near(back[slot], placed[slot], 'Lancement ' + slot)
    console.log('Place des cockpits · retrouvée par le bouton et au lancement, vue immersive gardée OK')
  } finally {
    await app.close().catch(() => {})
    // Windows garde parfois un fichier ouvert un instant après la fermeture.
    fs.rmSync(temp, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
  }
})().catch((error) => {
  console.error(error)
  process.exit(1)
})
