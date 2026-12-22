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
    const target = process.argv[2] || path.resolve(__dirname, '../src/renderer/public/deck')
    let root = process.env.LIRA_PILOT_BASELINE || target
    await ctx.route('**/*', (r) => {
      const u = new URL(r.request().url())
      if (
        u.hostname !== 'test-lira.invalid' ||
        !/^\/(?:[a-zA-Z0-9._-]+\.(js|html|css)|fonts\/[a-zA-Z0-9._-]+\.woff2)$/.test(u.pathname)
      )
        return r.abort()
      const body = root.endsWith('.asar')
        ? require('@electron/asar').extractFile(root, 'out/renderer/deck' + u.pathname)
        : fs.readFileSync(path.join(root, u.pathname))
      return r.fulfill({
        body,
        headers: { 'Cache-Control': 'no-store' },
        contentType: {
          '.woff2': 'font/woff2',
          '.js': 'text/javascript',
          '.css': 'text/css',
          '.html': 'text/html'
        }[path.extname(u.pathname)]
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
        path: path.join(process.env.LIRA_PANEL_SCREENSHOTS, 'LiraOS-062-' + label + '.png'),
        animations: label === 'impact' ? 'allow' : 'disabled'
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
    if (process.env.LIRA_PILOT_BASELINE) {
      // Stockage éphémère créé avec le paquet précédent, sans profil personnel.
      const saved = (slot) =>
        p.evaluate(
          (n) => JSON.parse(localStorage.getItem('lira-deck-shared-v1-layout2-' + n + '-profiles')),
          slot
        )
      async function previous(slot, name) {
        await p.goto(host + 'index.html?slot=' + slot)
        await click('source')
        await q('#commandStatus').filter({ hasText: 'Jeu · actif' }).waitFor()
        await click('profiles')
        await click('clone')
        await q('#profileName').fill(name)
        await click('rename')
        await click('done')
        await q('#pages button').nth(slot).click()
        await click('edit')
        await q('#element').selectOption('0')
        await p.getByLabel('Action du jeu').selectOption('v_test_landing_lights')
        await q('#element').selectOption('6')
        await click('positionLock')
        await click('save')
        const before = await saved(slot)
        const entry = before.entries[before.active]
        assert.equal(entry.name, name)
        assert.equal(entry.last, slot)
        assert.equal(entry.layout.pages[slot][0].gameAction, 'v_test_landing_lights')
        assert(entry.layout.details[slot].boxes[6].locked)
        return before
      }
      const a = await previous(1, 'Navette'),
        b = await previous(2, 'Mécanicien')
      root = target
      await p.reload()
      await first.waitFor()
      assert.deepEqual(await saved(2), b)
      await p.goto(host + 'index.html?slot=1')
      await first.waitFor()
      assert.deepEqual(await saved(1), a)
      await p.setViewportSize({ width: 1024, height: 768 })
      await click('profiles')
      await q('[data-tab=models]').tap()
      await q('#modelType').selectOption('brand')
      await q('#minis button').filter({ hasText: 'Drake · Console' }).tap()
      assert.equal(await q('#incomingPages figure').count(), 4)
      assert.deepEqual(await saved(1), a)
      await click('discard')
      await p.getByRole('button', { name: 'Installer Drake · Console' }).tap()
      assert.equal((await saved(1)).entries.at(-1).name, 'Drake · Console')
      await click('done')
      await click('source')
      await q('#commandStatus').filter({ hasText: 'Jeu · actif' }).waitFor()
      await click('edit')
      await q('#element').selectOption('0')
      await p.getByLabel('Action du jeu').selectOption('v_test_landing_lights')
      await p.getByLabel('Nom du bouton', { exact: true }).fill('Atterrissage')
      await click('save')
      await click('edit')
      const box = await pad.boundingBox()
      const x = box.x + box.width / 2,
        y = box.y + box.height / 2
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: x + 40, y: y - 30 }]
      })
      await p.waitForFunction(
        (top) => Math.abs(document.querySelector('#pads .pad').getBoundingClientRect().y - top) > 5,
        box.y
      )
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] })
      await p.waitForFunction(
        (top) => Math.abs(document.querySelector('#pads .pad').getBoundingClientRect().y - top) < 1,
        box.y
      )
      await click('cancel')
      assert.equal(await tapCount(), 0)
      await p.evaluate(() => document.fonts.ready)
      const positions = () =>
        q('#pads .pad').evaluateAll((nodes) => nodes.map((el) => el.getBoundingClientRect().toJSON()))
      const expected = await positions()
      for (const index of [1, 2, 0]) {
        await q('#pages button').nth(index).tap()
        assert.deepEqual(await positions(), expected)
      }
      assert.equal(await pad.locator('.keyname').textContent(), 'Atterrissage')
      assert.deepEqual(
        await q('#pads .pad').evaluateAll((nodes) =>
          nodes
            .filter((el) =>
              [...el.querySelectorAll('.keyname, em, kbd')].some(
                (s) => s.scrollWidth > s.clientWidth + 1 || s.scrollHeight > s.clientHeight + 1
              )
            )
            .map((el) => el.innerText)
        ),
        []
      )
      const push = (values) =>
        p.evaluate((v) => {
          window.current = v
        }, values)
      await push({ hydrogen: 0, speed: 0, altitude: 0, heading: 359, faces: [1, 0.8], faceCount: 2 })
      await q('.speedValue').filter({ hasText: '0' }).waitFor()
      assert.match(await q('.pilotBar b').first().textContent(), /^0 %$/)
      assert.equal(await q('.holoFaces text').count(), 2)
      await push({ hydrogen: 0.75, speed: 247, altitude: 1250, heading: 360 })
      await q('.speedValue').filter({ hasText: '247' }).waitFor()
      await push({ status: 'Données périmées', speed: 247, hydrogen: 0.75 })
      await q('.speedValue').filter({ hasText: '—' }).waitFor()
      assert.equal(await q('.pilotBar b').first().textContent(), '—')
      assert.equal(await q('.speedArc').getAttribute('visibility'), 'hidden')
      assert(await q('.pilotTrack').first().isHidden())
      assert.equal(await tapCount(), 0)
      await push({ speed: 1 })
      await q('.speedValue').filter({ hasText: '1' }).waitFor()
      await pad.tap()
      await p.waitForFunction(() => window.taps === 1)
      await q('#pages button').nth(1).tap()
      await push({
        radarAltitude: 12,
        altitude: 1250,
        verticalSpeed: -3,
        approach: { radar: 12, gear: 'en sortie', near: true }
      })
      await q('.pilotRadar .alert').waitFor()
      await push({ altitude: 1250, verticalSpeed: -3, approach: { radar: null, gear: 'sorti' } })
      await q('.pilotRadar .alert').waitFor({ state: 'hidden' })
      assert.equal(await q('.pilotRadar output').textContent(), '—')
      await q('#pages button').nth(2).tap()
      await push({ faceCount: 4, faces: [1, 0.9, null, 0] })
      await q('.holoFaces [data-face="3"]').waitFor({ state: 'attached' })
      assert.deepEqual(await q('.pilotBars .pilotLine b').allTextContents(), ['—', '0 %'])
      assert.equal(await tapCount(), 1)
      // Même profil, écran tactile avec actions factices. Les réglages de façade sont locaux.
      await q('#pages button').nth(0).tap()
      await first.locator('.flightKeys button').nth(1).tap()
      await first.locator('.pilotRadar').waitFor()
      await first.locator('.mfdMenu').tap()
      await q('#mfdTools button').tap()
      await click('closeScreens')
      assert.equal(await tapCount(), 1)
      await click('edit')
      await q('#element').selectOption('0')
      await p.getByLabel('Mécanisme').selectOption('guard')
      await click('save')
      await pad.tap()
      await q('.openGuard').waitFor()
      await p.waitForTimeout(425)
      assert.equal(await tapCount(), 1)
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] })
      await q('.openGuard').waitFor({ state: 'hidden' })
      await pad.tap()
      await q('.openGuard').waitFor()
      await p.waitForTimeout(4100)
      assert.equal(await q('.openGuard').count(), 0)
      assert.equal(await tapCount(), 1)
      await pad.tap()
      await p.waitForTimeout(610)
      await pad.tap()
      await p.waitForFunction(() => window.taps === 2)
      await p.waitForTimeout(650)
      await pad.tap()
      await q('.openGuard').waitFor()
      await push({ status: 'Flux actif', frameAge: 2100 })
      await q('.openGuard').waitFor({ state: 'hidden' })
      await p.waitForTimeout(620)
      await pad.tap()
      assert.equal(await q('.openGuard').count(), 0)
      assert.equal(await tapCount(), 2)
      await push({ speed: 1 })
      await first.locator('.pilotRadar').waitFor()
      await click('edit')
      await q('#element').selectOption('0')
      await p.getByLabel('Mécanisme').selectOption('dial')
      await click('save')
      await pad.tap({ position: { x: 10, y: 30 } })
      assert.equal(await tapCount(), 2)
      await pad.tap({ position: { x: box.width - 10, y: 30 } })
      assert.equal(await tapCount(), 3)
      await click('edit')
      await pad.tap({ position: { x: box.width - 10, y: 30 } })
      await click('cancel')
      assert.equal(await tapCount(), 3)
      console.log('Façades sans envoi, capot annulé, expiré et périmé, confirmation et molette à sens unique')
      assert.deepEqual((await saved(1)).entries.slice(0, a.entries.length), a.entries)
      assert.deepEqual(await saved(2), b)
      assert.deepEqual(errors, [])
      console.log(
        'Tablette · deux postes migrés, copie isolée, six positions fixes, libellé, geste annulé, zéro, perte de flux, radar et un envoi par appui autorisé'
      )
      return
    }
    await p.goto(host + 'index.html')
    await first.waitFor()
    if (process.env.LIRA_CHECK_CARD_TEXT === '1') {
      for (const width of [800, 1280]) {
        await p.setViewportSize({ width, height: width === 800 ? 480 : 720 })
        for (let i = 0; i < 19; i++) {
          await first.locator('.mfdMenu').evaluate((e) => e.click())
          await q('#sources button')
            .nth(i)
            .evaluate((e) => e.click())
          const bad = await first.evaluate((e) => {
            const box = e.getBoundingClientRect()
            const walker = document.createTreeWalker(e, NodeFilter.SHOW_TEXT)
            let n,
              errs = []
            while ((n = walker.nextNode())) {
              if (!n.textContent.trim() || n.parentElement.closest('title,svg')) continue
              const range = document.createRange()
              range.selectNodeContents(n)
              for (const r of range.getClientRects())
                if (
                  r.width &&
                  r.height &&
                  (r.x < box.x + 3 || r.right > box.right - 3 || r.y < box.y + 3 || r.bottom > box.bottom - 3)
                )
                  errs.push(n.textContent)
            }
            return errs
          })
          assert.deepEqual(bad, [], 'Débordement MFD ' + i + ' sur ' + width + ' px : ' + bad.join(' '))
        }
      }
      assert.deepEqual(errors, [])
      console.log('19 cartes · textes HTML dans les cadres à 800 × 480 et 1280 × 720')
      return
    }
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
    const model = q('.holoModel canvas[width][height]'),
      view = q('.shipView')
    await view.waitFor()
    const snapshot = () => model.evaluate((c) => c.toDataURL())
    await model.waitFor()
    const original = await snapshot()
    assert.ok(
      await model.evaluate((c) => {
        const pixels = c.getContext('2d').getImageData(0, 0, c.width, c.height).data
        return pixels.some((v, i) => i % 4 === 3 && v > 0)
      })
    )
    await q('.trajectory .slope').filter({ hasText: '+1,4°' }).waitFor()
    await p.waitForTimeout(300)
    await shot('hologramme')
    await touch(view, 45)
    await assertClosed()
    assert.notEqual(await snapshot(), original)
    await q('.holoControls').getByText('Dessus', { exact: true }).tap()
    await q('.holoControls').getByText('3D', { exact: true }).tap()
    await p.waitForTimeout(100)
    assert.equal(await snapshot(), original)
    await touch(view)
    await menu.waitFor()
    await p.keyboard.press('Escape')
    await assertClosed()
    const simulate = q('.holoControls').getByText('Impact', { exact: true })
    await simulate.tap()
    await q('.holoFaces [data-face="2"] .impactRing.lit').waitFor()
    await p.waitForTimeout(220)
    assert.equal(await q('#rim').getAttribute('data-kind'), 'hit')
    await q('#impactEdge[data-face="left"]').waitFor()
    assert.equal(await q('#impactEdge').evaluate((el) => el.getAnimations().length), 1)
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
    const red = await model.evaluate((c) => {
      const a = c.getContext('2d').getImageData(0, 0, c.width, c.height).data
      return a.some((v, i) => i % 4 === 0 && v > a[i + 2] + 50)
    })
    assert.ok(red, 'La coque à zéro est rouge')
    await p.evaluate(() => {
      window.current = { status: 'Données périmées' }
    })
    await q('.holoControls').getByText('Sans signal').waitFor()
    assert.deepEqual(await q('.holoStats b').allTextContents(), ['—', '—'])
    assert.equal(await q('.holoFaces [data-face]').count(), 0)
    assert.equal(await model.evaluate((c) => c.getAnimations().length), 0)
    assert.equal(await q('.trajectory .vector').isVisible(), false)
    assert.equal(await tapCount(), 0)
    assert.deepEqual(errors, [])
    console.log(
      'Hologramme · rotation au doigt, dessus, menu tactile, impact de démo sur face et bulle, reprise du profil, trajectoire et perte du signal'
    )
    await p.setViewportSize({ width: 1440, height: 900 })
    await p.goto(host + 'index.html?slot=8')
    await mfd(center, 'Ingénierie')
    await mfd(first, 'Hologramme 3D')
    const starboard = q('#hud [data-screen="1"]')
    await mfd(starboard, 'Boîte noire')
    const slider = q('.trendFooter input')
    await slider.fill('37')
    await q('.trendBar').getByText('Relecture · −23 s').waitFor()
    await p.waitForTimeout(500)
    await shot('ingenierie')
    await q('.trendFooter button').tap()
    await q('.trendBar').getByText('Direct · 60 s').waitFor()
    const bounds = await pad.boundingBox()
    await simulate.tap()
    await center.getByText('68 %', { exact: true }).waitFor()
    await starboard.getByText('3 impacts').waitFor()
    assert.deepEqual(await pad.boundingBox(), bounds)
    await shot('alerte')
    await center.getByText('98 %', { exact: true }).waitFor()
    await click('quickNight')
    await p.reload()
    assert.equal(await q('#brightness').inputValue(), '35')
    await click('quickNight')
    assert.equal(await q('#brightness').inputValue(), '100')
    await click('profiles')
    await q('[data-tab=display]').click()
    await q('#thresholds summary').click()
    await q('#shieldLimit').fill('40')
    await q('#displayOptions summary').click()
    await q('#motion').uncheck()
    await p.keyboard.press('Escape')
    await q('#rim[data-kind=low]').waitFor()
    assert(!(await q('#rim').evaluate((el) => el.getAnimations().length)))
    await click('source')
    const push = (frame) =>
      p.evaluate((v) => {
        window.current = v
      }, frame)
    const flight = { shield: 0.7, hydrogen: 0.8, quantum: 0, health: 0.85, faceCount: 2, faces: [0.3, 0.8] }
    await push(flight)
    await center.getByText('85 %', { exact: true }).waitFor()
    await q('#rim[data-kind=low]').waitFor()
    await push({ ...flight, health: 0.25, impact: { id: 3, face: 1, age: 10 } })
    await q('#rim[data-kind=critical]').waitFor()
    await q('#impactEdge[data-face="rear"]').waitFor()
    assert.equal(await q('#impactEdge').evaluate((el) => el.getAnimations().length), 0)
    await starboard.getByText('1 impact', { exact: true }).waitFor()
    await p.waitForTimeout(410)
    assert.equal(await slider.isEnabled(), true)
    await push({ status: 'Données périmées' })
    await center.getByText('Sans signal').waitFor()
    assert.equal(await q('#rim').getAttribute('data-kind'), '')
    assert(await q('#impactEdge').isHidden())
    assert.equal(await slider.isEnabled(), false)
    assert.equal(await q('.trendRows path:not([d=""])').count(), 0)
    await click('source')
    await click('edit')
    await q('#arrangement summary').click()
    await q('#gridSize').selectOption('8')
    await click('applyGrid')
    await q('#screenKind').selectOption('14')
    await click('addScreen')
    await click('addPad')
    assert.equal(await hud.count(), 4)
    assert.equal(await q('#pads .pad').count(), 7)
    await click('undo')
    assert.equal(await q('#pads .pad').count(), 6)
    await click('redo')
    await click('save')
    await p.reload()
    await p.waitForFunction(() => document.querySelectorAll('#pads .pad').length === 7)
    const result = await p.evaluate(() =>
      JSON.parse(localStorage.getItem('lira-deck-shared-v1-layout2-8-profiles'))
    )
    const layout = result.entries[0].layout
    assert.equal(layout.details[0].grid, 8)
    assert.equal(layout.details[0].boxes.length, 11)
    assert.equal(layout.details[0].boxes[10].w, 25)
    assert.equal(layout.details[0].extra[0].source, 14)
    await click('edit')
    await q('#arrangement summary').click()
    await q('#gridSize').selectOption('16')
    await click('applyGrid')
    await shot('grille')
    await q('#compactGrid').check()
    await click('applyGrid')
    assert.equal(await first.evaluate((el) => el.style.width), '6.25%')
    await click('undo')
    assert.equal(await first.evaluate((el) => el.style.width), '25%')
    await click('save')
    await p.reload()
    await p.waitForFunction(() => document.querySelectorAll('#pads .pad').length === 7)
    assert.equal(await first.evaluate((el) => el.style.width), '25%')
    await click('profiles')
    await q('[data-tab=models]').click()
    await q('#modelType').selectOption('ship')
    await q('#minis button').filter({ hasText: 'Mustang Gamma' }).click()
    await q('#linkNew').check()
    await click('install')
    await q('#savedProfiles button').first().click()
    await p.keyboard.press('Escape')
    await p.reload()
    await push({ ...flight, model: 'CNOU_Mustang_Gamma' })
    await click('source')
    await q('#profiles').filter({ hasText: 'Mustang Gamma' }).waitFor()
    assert.equal(await q('html').getAttribute('data-theme'), 'co')
    await click('source')
    await click('profiles')
    await q('[data-tab=models]').click()
    await q('#modelType').selectOption('example')
    await q('#minis button').filter({ hasText: 'Suivi de vol' }).click()
    await click('install')
    await click('done')
    await center.getByText('Ingénierie', { exact: true }).waitFor()
    await first.locator('.shipView').waitFor()
    await starboard.getByText('Boîte noire', { exact: true }).waitFor()
    assert.equal(await tapCount(), 0)
    assert.deepEqual(errors, [])
    console.log(
      'Ingénierie, boîte noire, relecture, perte de signal, contour, nuit, grille et rappel Mustang sans envoi'
    )
    // Grille maximale après import et réouverture sur un autre poste de test.
    {
      await p.setViewportSize({ width: 3840, height: 2160 })
      await p.goto(host + 'index.html?slot=6')
      const raw = await p.evaluate(async () => {
        const { setGrid } = await import('./layout.js')
        const { upgrade, fresh } = await import('./profiles.js')
        const layout = upgrade(fresh())
        const d = layout.details[0]
        delete d.hud
        d.screens = Array.from({ length: 96 }, (_, i) => ({ source: i % 4, color: 'blue' }))
        layout.pages[0] = Array.from({ length: 96 }, (_, i) => ({
          label: 'P' + (i + 1),
          symbol: 'bolt',
          color: 'blue'
        }))
        d.boxes = Array.from({ length: 192 }, () => ({}))
        if (!setGrid(d, 96, 16, true)) throw Error('Grille')
        return JSON.stringify({ format: 'lira-deck-3', name: 'Recette 4K', layout })
      })
      await click('profiles')
      await q('[data-tab=transfer]').click()
      await q('#file').setInputFiles({
        name: '4K.json',
        mimeType: 'application/json',
        buffer: Buffer.from(raw)
      })
      await q('#incoming').waitFor()
      await click('install')
      await click('done')
      await p.reload()
      await q('#pads .pad').last().waitFor()
      assert.equal(await hud.count(), 96)
      assert.equal(await q('#pads .pad').count(), 96)
      const result = await p.evaluate(() => {
        const board = document.querySelector('#board').getBoundingClientRect()
        const r = [...document.querySelectorAll('#board [data-panel]')].map((e) => e.getBoundingClientRect())
        const onBoard = r.every(
          (b) =>
            b.width > 0 &&
            b.height > 0 &&
            b.x >= board.x - 1 &&
            b.y >= board.y - 1 &&
            b.right <= board.right + 1 &&
            b.bottom <= board.bottom + 1
        )
        const overlaps = r.some((b, i) =>
          r
            .slice(i + 1)
            .some(
              (a) =>
                Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
                Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1
            )
        )
        return { cards: r.length, onBoard, overlaps }
      })
      assert.deepEqual(result, { cards: 192, onBoard: true, overlaps: false })
      await click('edit')
      assert(await q('#addPad').isDisabled())
      assert(await q('#addScreen').isDisabled())
      await click('cancel')
      assert.equal(await tapCount(), 0)
      assert.deepEqual(errors, [])
      console.log(
        'Import 4K et réouverture · 96 boutons et 96 MFD sur 16 × 12, 192 cibles dans la page, aucun chevauchement ni envoi'
      )
    }
  } finally {
    await browser.close()
  }
}
check().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
