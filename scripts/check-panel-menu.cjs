// Test autonome du Deck local avec un navigateur tactile isolé et un faux jeu.
const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const fs = require('node:fs'),
  path = require('node:path')
const host = 'https://test-lira.invalid/'
const errors = []
async function check() {
  const browser = await chromium.launch({
    executablePath: process.env.LIRA_TEST_BROWSER,
    args: ['--disable-gpu']
  })
  try {
    const ctx = await browser.newContext({
      hasTouch: true,
      viewport: { width: 1366, height: 850 },
      serviceWorkers: 'block'
    })
    const p = await ctx.newPage()
    const cdp = await ctx.newCDPSession(p)
    p.setDefaultTimeout(2800)
    p.on('pageerror', (e) => {
      errors.push(e.message)
      console.error(e.message)
    })
    const root = process.argv[2] || path.resolve(__dirname, '../src/renderer/public/deck')
    await ctx.route('**/*', (r) => {
      const u = new URL(r.request().url())
      if (u.hostname !== 'test-lira.invalid' || !/^\/[a-zA-Z0-9._-]+\.(js|html|css)$/.test(u.pathname))
        return r.abort()
      const body = root.endsWith('.asar')
        ? require('@electron/asar').extractFile(root, 'out/renderer/deck' + u.pathname)
        : fs.readFileSync(path.join(root, u.pathname))
      return r.fulfill({
        body,
        contentType: { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html' }[
          path.extname(u.pathname)
        ]
      })
    })
    await p.addInitScript(() => {
      window.taps = 0
      window.liraDeck = {
        read: async () => ({
          status: 'Flux actif',
          simulation: false,
          indicators: {},
          faces: [],
          faceCount: 0,
          name: 'MISC',
          model: 'MISC',
          ...window.current,
          controls: { ticket: 'test', actions: [{ name: 'v_test_landing_lights', group: 'Exemple' }] }
        }),
        edit: () => {},
        view: () => {},
        onRestore: () => {},
        onConfigureActions: () => {},
        tap: () => {
          window.taps++
          return 'Action acceptée'
        }
      }
    })
    const q = (s) => p.locator(s),
      menu = q('#panelMenu'),
      cmd = (name) => menu.getByRole('button', { name, exact: true }).click()
    const click = (id) => q('#' + id).click()
    const hud = q('#hud .instrument'),
      center = q('#hud [data-screen="2"]'),
      first = hud.first(),
      pad = q('#pads .pad').first()
    const right = async (el) => {
      await el.click({ button: 'right', force: true })
      await menu.waitFor()
    }
    const assertClosed = async () => await menu.waitFor({ state: 'hidden' })
    const state = () =>
      p.evaluate(() => JSON.parse(localStorage.getItem('lira-deck-shared-v1-layout2-1-profiles')))
    const tapCount = () => p.evaluate(() => window.taps)
    const shot = async (label) => {
      if (!process.env.LIRA_PANEL_SCREENSHOTS) return
      await p.mouse.move(8, 8)
      await p.screenshot({
        path: path.join(process.env.LIRA_PANEL_SCREENSHOTS, 'LiraOS-058-' + label + '.png'),
        animations: 'disabled'
      })
    }
    const touch = async (el, move = 0) => {
      const r = await el.boundingBox(),
        x = r.x + r.width / 2,
        y = r.y + r.height / 2
      const dispatch = (type, dx) =>
        cdp.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: type === 'touchEnd' ? [] : [{ x: x + dx, y }]
        })
      await dispatch('touchStart', 0)
      if (move) {
        await p.waitForTimeout(100)
        await dispatch('touchMove', move)
      }
      await p.waitForTimeout(670)
      await dispatch('touchEnd', 0)
      await p.waitForTimeout(140)
    }
    await p.goto(host + 'index.html')
    await first.waitFor()
    await right(first)
    await p.mouse.click(10, 10)
    await assertClosed()
    assert.equal(await q('#edit').getAttribute('aria-pressed'), 'false')
    await center.waitFor()
    await right(center)
    await shot('options')
    await p.keyboard.press('Escape')
    await assertClosed()
    assert.equal(await q('#edit').getAttribute('aria-pressed'), 'false')
    assert.equal(await state(), null)
    await right(center)
    await cmd('Supprimer')
    assert.equal(await hud.count(), 2)
    assert.equal(await q('#edit').getAttribute('aria-pressed'), 'true')
    assert.equal(await state(), null)
    await click('undo')
    assert.equal(await hud.count(), 3)
    await click('redo')
    assert.equal(await hud.count(), 2)
    await click('cancel')
    assert.equal(await hud.count(), 3)
    console.log('Clic droit · fermeture, suppression du vaisseau, historique et annulation de la session')
    await right(first)
    await cmd('Changer de panneau…')
    await q('#sources').getByText('Maintenance', { exact: true }).click()
    assert.equal(await state(), null)
    await right(first)
    assert.equal(await q('#panelTitle').innerText(), 'Maintenance')
    await cmd('Dupliquer')
    assert.equal(await hud.count(), 4)
    await right(q('#hud [data-screen="3"]'))
    await cmd('Verrouiller la position')
    await right(q('#hud [data-screen="3"]'))
    assert(await menu.getByRole('button', { name: 'Supprimer' }).isDisabled())
    await cmd('Déverrouiller la position')
    await right(q('#hud [data-screen="3"]'))
    await cmd('Masquer')
    assert.equal(await q('#hud .instrument:visible').count(), 3)
    await click('panelOptions')
    await cmd('Afficher')
    assert.equal(await q('#hud .instrument:visible').count(), 4)
    await click('cancel')
    console.log('Changer, dupliquer, protéger, masquer, réafficher un MFD')
    await click('source')
    await q('#commandStatus').filter({ hasText: 'Jeu · actif' }).waitFor()
    await right(pad)
    await cmd('Modifier')
    await p.getByLabel('Action du jeu').selectOption('v_test_landing_lights')
    await click('save')
    await touch(pad)
    await menu.waitFor()
    assert.equal(await tapCount(), 0)
    await shot('tactile')
    await cmd('Copier')
    await right(pad)
    await cmd('Coller le bouton')
    assert.equal(await q('#pads .pad').count(), 7)
    await click('undo')
    assert.equal(await q('#pads .pad').count(), 6)
    await touch(first)
    await menu.waitFor()
    await p.keyboard.press('Escape')
    await assertClosed()
    await touch(first, 35)
    await assertClosed()
    await click('cancel')
    assert.equal(await tapCount(), 0)
    await pad.tap()
    assert.equal(await tapCount(), 1)
    console.log(
      'Appui long sur bouton API, copie et collage, déplacement au doigt sans menu, un seul envoi au clic court'
    )
    await click('source')
    await right(center)
    await cmd('Supprimer')
    await click('save')
    await p.reload()
    await first.waitFor()
    assert.equal(await hud.count(), 2)
    assert.equal((await state()).entries[0].layout.details[0].screens.length, 2)
    assert.equal((await state()).entries[0].layout.pages[0][0].gameAction, 'v_test_landing_lights')
    await q('#board').click({
      position: { x: Math.floor((await q('#board').boundingBox()).width / 2), y: 45 },
      button: 'right'
    })
    await cmd('Ajouter un panneau…')
    await q('#sources').getByText('Diagnostic', { exact: true }).click()
    assert.equal(await hud.count(), 3)
    await click('save')
    await click('profiles')
    await q('[data-tab=transfer]').click()
    const download = p.waitForEvent('download')
    await click('exportFile')
    const file = await (await download).path()
    const raw = fs.readFileSync(file, 'utf8')
    assert.equal(JSON.parse(raw).format, 'lira-deck-3')
    assert(!raw.includes('v_test_landing_lights'))
    await q('#file').setInputFiles(file)
    await q('#incoming').waitFor()
    await click('install')
    await click('done')
    assert.equal(await hud.count(), 3)
    console.log('Sauvegarde, réouverture, ajout sur fond libre, export puis réimport sans action')
    await click('edit')
    while (await hud.count()) {
      await right(first)
      await cmd('Supprimer')
    }
    while (await q('#pads .pad').count()) {
      await right(pad)
      await cmd('Supprimer')
    }
    await click('save')
    await p.reload()
    await click('edit')
    assert.equal(await hud.count(), 0)
    assert.equal(await q('#pads .pad').count(), 0)
    await click('panelOptions')
    await cmd('Ajouter un bouton')
    await click('addScreen')
    assert.equal(await hud.count(), 1)
    assert.equal(await q('#pads .pad').count(), 1)
    await click('save')
    await p.setViewportSize({ width: 800, height: 480 })
    await touch(first)
    await menu.waitFor()
    const box = await menu.boundingBox()
    assert(box.x >= 0 && box.y >= 0 && box.x + box.width <= 800 && box.y + box.height <= 480)
    await shot('compact')
    await p.keyboard.press('Escape')
    await assertClosed()
    assert.deepEqual(errors, [])
    console.log('Page vide et reconstruction, options tactiles 800×480. Aucun incident JavaScript.')
    // Un autre numéro de cockpit pour tester la nouvelle vue sans modifier le premier.
    await p.setViewportSize({ width: 1366, height: 850 })
    await p.goto(host + 'index.html?slot=7')
    const mfd = async (el, title) => {
      await el.locator('.mfdMenu').click()
      await q('#sources').getByText(title, { exact: true }).click()
    }
    await mfd(center, 'Hologramme 3D')
    await mfd(first, 'Trajectoire')
    await p.reload()
    const model = q('.holoModel'),
      view = q('.shipView')
    await view.waitFor()
    const original = await model.innerHTML()
    assert.match(original, /polygon/)
    await q('.trajectory .slope').filter({ hasText: '+1,4°' }).waitFor()
    await p.waitForTimeout(300)
    await shot('hologramme')
    await touch(view, 45)
    await assertClosed()
    assert.notEqual(await model.innerHTML(), original)
    await q('.holoControls').getByText('Dessus', { exact: true }).tap()
    await q('.holoControls').getByText('3D', { exact: true }).tap()
    await p.waitForTimeout(100)
    assert.equal(await model.innerHTML(), original)
    await touch(view)
    await menu.waitFor()
    await p.keyboard.press('Escape')
    await assertClosed()
    const simulate = q('.holoControls').getByText('Impact', { exact: true })
    await simulate.tap()
    await q('.holoFaces [data-face="2"] .impactRing.lit').waitFor()
    await p.waitForTimeout(220)
    await shot('impact')
    await q('.impactRing.lit').waitFor({ state: 'detached' })
    await right(center)
    await cmd('Modifier')
    await p.getByRole('button', { name: 'Bulle', exact: true }).click()
    await click('save')
    await simulate.tap()
    await q('.shipView > .impactRing.lit').waitFor()
    assert.equal(await q('.holoFaces .impactRing.lit').count(), 0)
    await p.setViewportSize({ width: 800, height: 480 })
    await shot('bulle')
    await click('source')
    await q('#commandStatus').filter({ hasText: 'Jeu · actif' }).waitFor()
    assert.equal(await simulate.count(), 0)
    assert.equal(await tapCount(), 0)
    await p.evaluate(() => {
      window.current = { speed: 100, verticalSpeed: -50, health: 0, shield: 0, faces: [0, 0], faceCount: 2 }
    })
    await q('.trajectory .slope').filter({ hasText: '-30°' }).waitFor()
    assert.deepEqual(await q('.holoStats b').allTextContents(), ['0%', '0%'])
    await p.evaluate(() => {
      window.current = { status: 'Données périmées' }
    })
    await q('.holoControls').getByText('Sans signal').waitFor()
    assert.deepEqual(await q('.holoStats b').allTextContents(), ['—', '—'])
    assert.equal(await q('.holoFaces [data-face]').count(), 0)
    assert.equal(await q('.trajectory .vector').isVisible(), false)
    assert.equal(await tapCount(), 0)
    assert.deepEqual(errors, [])
    console.log(
      'Hologramme · rotation au doigt, dessus, menu tactile, impact de démo sur face et bulle, reprise du profil, trajectoire et perte du signal'
    )
  } finally {
    await browser.close()
  }
}
check().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
