// Après npm run build : import des cockpits préparés par LiraOS dans la vraie application,
// avec un profil temporaire. LIRA_TRANSFER_FILE utilise un vrai fichier écrit par LiraOS.
const { _electron } = require('playwright-core')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const temp = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'lira-transfert-'))
const book = 'lira-deck-shared-v1-layout2-1-profiles'
;(async () => {
  const app = await _electron.launch({
    executablePath: require('electron'),
    args: ['--no-sandbox', '--disable-gpu', '--user-data-dir=' + temp, '.'],
    timeout: 15000
  })
  try {
    const first = await app.firstWindow()
    first.setDefaultTimeout(8000)
    await first.locator('.deck-banner').waitFor()
    await app.evaluate(({ app }, dir) => app.setPath('appData', dir), temp)
    const opened = app.waitForEvent('window')
    await first.getByRole('button', { name: 'Ouvrir Lira Deck 1 ↗', exact: true }).click()
    const deck = await opened
    await deck.locator('.pad').first().waitFor()
    await deck.evaluate(async () => {
      const store = (await import(new URL('profiles.js', location.href).href)).profileStore(1)
      localStorage.setItem(store.bookKey, JSON.stringify(store.bookFor()))
    })
    await deck.close()
    const original = await first.evaluate((key) => localStorage.getItem(key), book)
    assert(original)

    const folder = path.join(temp, 'Lira Deck transfert')
    const waiting = path.join(folder, 'cockpits.json')
    fs.mkdirSync(folder)
    const offer = async (page, text) => {
      fs.writeFileSync(waiting, text)
      await page.evaluate(() => window.dispatchEvent(new Event('focus')))
    }
    await offer(first, '{"type":"autre"}')
    await first.getByText(/illisibles/).waitFor()
    await first.getByRole('button', { name: 'Ignorer', exact: true }).click()
    await first.getByText(/illisibles/).waitFor({ state: 'detached' })
    assert(!fs.existsSync(waiting))

    const renamed = JSON.parse(original)
    renamed.entries[0].name = 'Poste venu de LiraOS'
    const text = process.env.LIRA_TRANSFER_FILE
      ? fs.readFileSync(process.env.LIRA_TRANSFER_FILE, 'utf8')
      : JSON.stringify({
          type: 'lira-deck-transfer',
          version: 1,
          storage: {
            [book]: JSON.stringify(renamed),
            'lira-voice-profiles-v2': JSON.stringify([
              { slot: 0, model: '', rows: [{ action: 'v_lights', phrase: 'Allume les phares' }] }
            ]),
            'lira-voice-wake-lira': 'Nova'
          },
          revisions: [['1:1', { versions: [], draft: null }]],
          screens: [{ name: 'Config test', windows: [], clients: [] }],
          flights: { enabled: false, limit: 7, flights: [] },
          settings: { language: 'fr', stt: { provider: 'groq', globalKey: 'Alt+Q' }, voice: { engine: 'windows' } }
        })
    const expected = JSON.parse(text)
    await offer(first, text)
    await first.getByText(/LiraOS a envoyé tes cockpits/).waitFor()
    assert.equal(await first.evaluate((key) => localStorage.getItem(key), book), original)
    const reopened = app.waitForEvent('window')
    await first.getByRole('button', { name: 'Importer', exact: true }).first().click()
    const page = await reopened
    page.setDefaultTimeout(8000)
    await page.locator('.deck-banner').waitFor()
    const stored = await page.evaluate(() => ({ ...localStorage }))
    for (const [key, value] of Object.entries(expected.storage)) assert.equal(stored[key], value, key)
    const settings = await page.evaluate(() => window.api.settings.get())
    assert.equal(settings.stt.provider, expected.settings.stt.provider)
    assert.equal(settings.stt.globalKey, expected.settings.stt.globalKey)
    const rigs = await page.evaluate(() => window.api.starCitizen.scene({ op: 'list' }))
    if (expected.screens) assert.equal(rigs.items.length, expected.screens.length)
    const backup = JSON.parse(fs.readFileSync(path.join(temp, 'lira-avant-transfert.json'), 'utf8'))
    assert.equal(backup[book], original)
    assert(!fs.existsSync(waiting))
    assert.equal(await page.getByText(/LiraOS a envoyé/).count(), 0)
    const next = app.waitForEvent('window')
    await page.getByRole('button', { name: 'Ouvrir Lira Deck 1 ↗', exact: true }).click()
    const imported = await next
    await imported.locator('.pad').first().waitFor()
    const after = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), book)
    if (expected.storage[book]) assert.equal(after.entries[0].name, JSON.parse(expected.storage[book]).entries[0].name)
    if (process.env.LIRA_SHOTS) await imported.screenshot({ path: path.join(process.env.LIRA_SHOTS, 'transfert.png') })
    console.log('Transfert · fichier refusé, cockpits, phrases, réglages et configurations importés, sauvegarde gardée')
  } finally {
    await app.close()
    fs.rmSync(temp, { recursive: true, force: true })
  }
})().catch((error) => {
  console.error(error)
  process.exit(1)
})
