// Après npm run build, jeu fermé : tableau de vol, alerte missile, roue et écran à pied
// dans la vraie fenêtre du Deck, avec un serveur synthétique. LIRA_SHOTS enregistre les images.
const { _electron } = require('playwright-core')
const grpc = require('@grpc/grpc-js')
const { Writer } = require('protobufjs')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const temp = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'lira-tableau-'))
const phrase = require('node:crypto').randomUUID()
// Les aperçus sont dessinés dans une fenêtre cachée, à ne pas confondre avec un tableau ouvert.
const isDeck = (window) => !window.url().includes('apercu=')
const block = (fields) => {
  const w = Writer.create()
  for (const [id, type, value] of fields) {
    w.uint32((id << 3) | ({ float: 5, double: 1, string: 2, block: 2 }[type] ?? 0))
    if (type === 'block') w.bytes(block(value))
    else w[type](value)
  }
  return Buffer.from(w.finish())
}
let pips = false,
  missile = 2,
  walking = false,
  // Type annoncé par le jeu : 2 pour un véhicule à roues. `bare` : aucun instrument transmis.
  driving = 0,
  bare = false,
  vessel = 'Mustang Alpha',
  sequence = 0
// Le contrat expire dans moins de cinq minutes : de quoi entendre son annonce.
const contractEnd = Date.now() + 290000
const taps = []
// État du moteur quantique envoyé par le faux jeu : 2 prêt, 3 alignement, 4 en route.
let quantum = 4
const label = (text) => [2, 'string', text]
const frame = () => {
  const place = [
    6,
    'block',
    [
      [1, 'block', [label('Stanton')]],
      [1, 'block', [label('Hurston')]]
    ]
  ]
  const contract = [
    7,
    'block',
    [
      [1, 'uint32', 3],
      [
        2,
        'block',
        [
          [2, 'string', 'Livraison test'],
          [4, 'block', [[1, 'string', 'Rejoindre le quai']]],
          [5, 'uint32', 1],
          [6, 'uint32', 4],
          [7, 'int64', contractEnd]
        ]
      ]
    ]
  ]
  const actor = [2, 'block', [...(walking ? [[1, 'int32', 1]] : []), place, contract]]
  const lamps = [1, 1, 1, 4, 1, 1, 1, 2, 2, missile].map((state, i) => [i + 1, 'int32', state])
  const panel = [
    [1, 'float', 212],
    [2, 'float', 0.6],
    [3, 'float', 0.4],
    [
      4,
      'block',
      [
        [1, 'float', 2.4],
        [2, 'float', 5.1]
      ]
    ],
    [6, 'float', 900]
  ]
  if (driving) {
    const drive = [
      [1, 'float', 15],
      [7, 'float', 1],
      [8, 'float', 1.5],
      [10, 'float', 63]
    ]
    const car = [
      [1, 'string', driving === 2 ? 'Tumbril Cyclone' : 'Aopoa Nox'],
      [2, 'string', driving === 2 ? 'TMBL_Cyclone' : 'XNAA_Nox'],
      [4, 'int32', driving],
      [5, 'bool', true],
      [6, 'block', [[1, 'int32', 2]]],
      ...(bare ? [] : [[8, 'block', [[3, 'block', drive]]]]),
      [9, 'block', [1, 2, 8].map((id) => [id, 'bool', true])],
      [10, 'block', [[1, 'float', 0.7], [2, 'float', 0.7]]],
      [11, 'float', 0.9]
    ]
    return block([
      [1, 'block', [[1, 'uint64', ++sequence]]],
      [3, 'block', [[2, 'block', car]]],
      [6, 'block', [[1, 'block', [[7, 'float', 80]]], actor]]
    ])
  }
  const ship = [
    [1, 'string', vessel],
    [2, 'string', vessel === 'Mustang Alpha' ? 'Mustang' : 'TEST_Nebula'],
    [7, 'block', lamps],
    [8, 'block', [[3, 'block', panel]]],
    [10, 'block', [[1, 'float', 0.8]]],
    [11, 'float', 0.9],
    [12, 'block', [[1, 'int32', 2]]],
    [
      13,
      'block',
      [
        [1, 'int32', quantum],
        [2, 'float', 1],
        [3, 'float', 1],
        [4, 'block', [label('Port Tressler')]],
        [5, 'float', 90],
        [6, 'double', 5e9]
      ]
    ]
  ]
  const arms = [
    [3, 'string', 'Groupe 1'],
    [
      4,
      'block',
      [
        [1, 'string', 'Canon test'],
        [2, 'bool', true],
        [3, 'bool', true],
        [4, 'bool', true]
      ]
    ],
    [
      5,
      'block',
      [
        [1, 'int32', 1],
        [2, 'uint32', 24]
      ]
    ]
  ]
  return block([
    [1, 'block', [[1, 'uint64', ++sequence]]],
    ...(walking
      ? []
      : [
          [3, 'block', [[2, 'block', ship]]],
          [4, 'block', arms]
        ]),
    [6, 'block', [[1, 'block', [[7, 'float', 80]]], actor]]
  ])
}
const rpc = (name, responseStream = false) => ({
  path: '/sc.game.telemetry.v1.GameTelemetryService/' + name,
  requestStream: false,
  responseStream,
  requestDeserialize: (b) => b,
  responseSerialize: (b) => b
})
const server = new grpc.Server()
server.addService(
  {
    stream: rpc('TelemetryStream', true),
    list: rpc('ListTriggerableActions'),
    tap: rpc('TriggerGameAction')
  },
  {
    stream(call) {
      const timer = setInterval(() => call.write(frame()), 200)
      call.on('cancelled', () => clearInterval(timer))
    },
    list: (_, cb) =>
      cb(
        null,
        block(
          [
            ['v_toggle_landing_system', 'Atterrissage'],
            ['v_lights', 'Éclairage'],
            ['emote_wave', 'player_emotes'],
            ['emote_dance', 'player_emotes'],
            ['emote_essai', 'player_emotes'],
            ['v_power_toggle_thrusters', 'Énergie'],
            ['v_power_toggle_weapons', 'Énergie'],
            ...(pips
              ? ['weapons_increase', 'shields_decrease', 'reset'].map((key) => ['v_engineering_assignment_' + key, 'Énergie'])
              : [])
          ].map(([name, group]) => [
            1,
            'block',
            [
              [1, 'string', name],
              [2, 'string', group],
              [3, 'bool', name === 'v_lights']
            ]
          ])
        )
      ),
    tap(call, cb) {
      taps.push(call.request.subarray(2).toString('latin1'))
      cb(null, Buffer.from([8, 1]))
    }
  }
)
// Star Fleet synthétique, sur ce PC.
const fleetCalls = []
const fleetServer = require('node:http').createServer((request, response) => {
  const url = new URL(request.url, 'http://127.0.0.1')
  const action = url.searchParams.get('action')
  let body = ''
  request.on('data', (chunk) => (body += chunk))
  request.on('end', () => {
    fleetCalls.push([request.method, url.pathname, action, body])
    const answer =
      action === 'login'
        ? { access_token: 'jeton-acces', refresh_token: 'jeton-suite', user: { username: 'Pilote test' } }
        : action === 'saved_routes'
          ? { routes: [{ commodity: 'Laranite test', origin: 'Départ test', destination: 'Arrivée test', buy_price: 100, sell_price: 150, scu: 96, visibility: 'corpo' }] }
          : { kpis: { total_ships: 3, total_scu: 788 }, entries: [
              { name: 'C2 test', quantity: 1, total_scu: 696, custom_name: 'Mon cargo', notes: 'note privée' },
              { name: 'Cutlass test', quantity: 2, total_scu: 92, custom_name: '' }
            ] }
    response.setHeader('Content-Type', 'application/json')
    response.end(JSON.stringify({ ok: true, ...answer }))
  })
})
;(async () => {
  await new Promise((ok) => fleetServer.listen(0, '127.0.0.1', ok))
  await new Promise((ok, fail) =>
    server.bindAsync('127.0.0.1:2942', grpc.ServerCredentials.createInsecure(), (e) => (e ? fail(e) : ok()))
  )
  const app = await _electron.launch({
    executablePath: require('electron'),
    args: ['--no-sandbox', '--disable-gpu', '--user-data-dir=' + temp, '.'],
    timeout: 15000
  })
  const failures = []
  try {
    const p = await app.firstWindow()
    p.setDefaultTimeout(8000)
    const click = (name) => p.getByRole('button', { name, exact: true }).click()
    await p.locator('.deck-banner').waitFor()
    // Le tableau fermé est montré par une vraie image, sans rien changer aux réglages.
    const kept = () => p.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()))
    const before = await kept()
    const ask = (request) => p.evaluate((value) => window.api.starCitizen.boardShot(value), request)
    const { layout } = await p.evaluate(async () =>
      (await import(new URL('deck/boards.js', document.baseURI).href)).listBoards([])[0]
    )
    const [first, second] = await Promise.all([0, 1].map((page) => ask({ layout, page })))
    assert.match(first, /^data:image\/jpeg;base64,/)
    assert.match(second, /^data:image\/jpeg;base64,/)
    assert.notEqual(first, second)
    // Le cockpit remplit l’image : chaque quart contient des détails clairs.
    const quarters = await p.evaluate(async (src) => {
      const image = Object.assign(new Image(), { src })
      await image.decode()
      const { width, height } = image
      const context = Object.assign(document.createElement('canvas'), { width, height }).getContext('2d')
      context.drawImage(image, 0, 0)
      return [0, 1, 2, 3].map((i) => {
        const { data } = context.getImageData(0, (i * height) / 4, width, height / 4)
        let bright = 0
        for (let n = 0; n < data.length; n += 4) if (data[n] + data[n + 1] + data[n + 2] > 330) bright++
        return bright
      })
    }, first)
    assert.ok(quarters.every((bright) => bright > 300), 'Image vide : ' + quarters)
    assert.notEqual(await ask({ layout, page: 0, accent: '#ff3355' }), first)
    for (const wrong of [null, {}, { layout: {}, page: 0 }, { layout, page: 9 }, { layout, page: 0, accent: 'x' }])
      assert.equal(await ask(wrong), null)
    assert.equal(await kept(), before)
    // Aucune image n’est demandée tant que la fenêtre n’est pas au premier plan.
    await p.evaluate(() => {
      document.hasFocus = () => true
      window.dispatchEvent(new Event('focus'))
    })
    await p.locator('.homeShot img.boardShot').waitFor()
    if (process.env.LIRA_SHOTS) await p.screenshot({ path: path.join(process.env.LIRA_SHOTS, 'accueil.png') })
    const opened = app.waitForEvent('window', { predicate: isDeck })
    await click('Ouvrir le tableau')
    const deck = await opened
    deck.setDefaultTimeout(8000)
    deck.on('pageerror', (e) => failures.push(e.message))
    const shot = async (name) => {
      if (!process.env.LIRA_SHOTS) return
      await deck.waitForTimeout(400)
      await deck.screenshot({ path: path.join(process.env.LIRA_SHOTS, name + '.png') })
    }
    // Un écran neuf s’ouvre directement sur le tableau de vol.
    await deck.locator('#board[data-tableau] .tabAlert').waitFor()
    const chip = deck.locator('#viewChip')
    const alarm = deck.locator('.tabAlert').getByText('Missile en approche', { exact: true })
    assert.equal(await chip.innerText(), 'Auto\nVol normal')
    if (process.env.LIRA_SHOTS) await deck.waitForTimeout(3000)
    await shot('vol')
    assert.equal(await deck.locator('#newBoard').isVisible(), false)
    // L’essai de l’alerte reste hors jeu et s’arrête seul.
    await deck.locator('.tabTest').click()
    await alarm.waitFor()
    await chip.getByText('Combat', { exact: true }).waitFor()
    await alarm.waitFor({ state: 'hidden' })
    // Ranger les modules sur place : glisser, épingler, ajouter, annuler, puis tout retrouver.
    const place = (id) =>
      deck.evaluate((source) => {
        const tile = document.querySelector('#hud [data-source="' + source + '"]')
        return tile && ['left', 'top', 'width'].map((side) => Math.round(parseFloat(tile.style[side])))
      }, id)
    const arrange = async () => {
      await chip.click()
      await deck.getByRole('menuitem', { name: 'Modifier la disposition' }).click()
      await deck.locator('#board > .modLayer').waitFor()
    }
    const press = (name) => deck.locator('#modBar').getByRole('button', { name, exact: true }).click()
    const frame = (name) => deck.locator('#board > .modLayer').getByRole('group', { name, exact: true })
    const drag = async (from, dx, dy) => {
      const area = await deck.locator('#board').boundingBox()
      await deck.mouse.move(from.x, from.y)
      await deck.mouse.down()
      await deck.mouse.move(from.x + (dx * area.width) / 24, from.y + (dy * area.height) / 18)
      await deck.mouse.move(from.x + (dx * area.width) / 12, from.y + (dy * area.height) / 8.9)
      await deck.mouse.up()
    }
    const middle = async (name) => {
      const b = await frame(name).boundingBox()
      return { x: b.x + b.width / 2, y: b.y + b.height / 2 }
    }
    const speed = await place(30)
    await arrange()
    await shot('ranger')
    await drag(await middle('Vitesse et boost'), 9, 3)
    assert.notDeepEqual(await place(30), speed)
    await press('Annuler')
    assert.deepEqual(await place(30), speed)
    await drag(await middle('Vitesse et boost'), 9, 3)
    const moved = await place(30)
    await frame('Vitesse et boost').getByRole('button', { name: 'Épingler' }).click()
    await press('Combat')
    assert.deepEqual(await place(30), moved)
    await frame('Armement').click({ position: { x: 20, y: 60 } })
    await frame('Armement').getByRole('button', { name: 'Retirer' }).click()
    assert.equal(await place(27), null)
    await press('+ Ajouter un module')
    await shot('ajouter')
    await press('Armement')
    assert(await place(27))
    const corner = await frame('Hologramme 3D').boundingBox()
    await drag({ x: corner.x + corner.width - 8, y: corner.y + corner.height - 8 }, -2, 0)
    await shot('modifie')
    await press('Terminé')
    await deck.locator('#board > .modLayer').waitFor({ state: 'hidden' })
    await deck.reload()
    assert.deepEqual(await place(30), moved)
    // Une vue bloquée ne suit plus le vol.
    await chip.click()
    await deck.getByRole('menuitemradio', { name: 'Approche' }).click()
    assert.equal(await chip.innerText(), 'Vue bloquée\nApproche')
    await shot('approche')
    await chip.click()
    await deck.getByRole('menuitemradio', { name: 'Véhicule terrestre' }).click()
    await deck.locator('#hud').getByText('Conduite', { exact: true }).waitFor()
    await shot('vehicule-demo')
    // Hors jeu, le tunnel ne s’ouvre que dans la vue du saut, et l’impact simulé le quitte.
    const jumping = (phase) => deck.locator('#hud .shipView[data-jump="' + phase + '"]').waitFor()
    await jumping('rest')
    await chip.click()
    await deck.getByRole('menuitemradio', { name: 'Saut quantique' }).click()
    await jumping('travel')
    await deck.waitForTimeout(1800)
    await shot('saut-demo')
    await deck.locator('#hud .holoControls').getByText('Impact', { exact: true }).click()
    await deck.waitForTimeout(150)
    await jumping('rest')
    await shot('saut-impact')
    // L’impact simulé garde la vue Combat un instant : attendre sa fin avant la suite.
    await jumping('travel')
    await chip.click()
    await shot('menu')
    await deck.getByRole('menuitemradio', { name: 'Suivre le vol' }).click()
    await arrange()
    await press('Tout remettre à zéro')
    // Les modules proposés en plus prennent la place laissée libre.
    for (const name of ['Contrat suivi', 'Lieu', 'Carburant']) {
      await frame(name).click({ position: { x: 20, y: 60 } })
      await frame(name).getByRole('button', { name: 'Retirer' }).click()
    }
    await press('+ Ajouter un module')
    for (const [name, source] of [['Serveur', 41], ['Recherche et loi', 42], ['Aides au vol', 43]]) {
      await press(name)
      assert(await place(source))
    }
    await press('Terminé')
    await deck.getByText('Non recherché', { exact: true }).waitFor()
    await shot('nouveaux')
    // Carte Star Fleet : exemple avant la connexion, puis vraies données lues sur ce PC.
    await arrange()
    await frame('Serveur').click({ position: { x: 20, y: 60 } })
    await frame('Serveur').getByRole('button', { name: 'Retirer' }).click()
    await press('+ Ajouter un module')
    await press('Star Fleet')
    await press('Terminé')
    const fleet = deck.locator('#hud .tabFleet')
    await fleet.getByText('C2 Hercules', { exact: true }).waitFor()
    assert.deepEqual(fleetCalls, [])
    await shot('star-fleet-exemple')
    await click('Réglages')
    await click('Star Fleet')
    await p.getByLabel('Adresse de l’API Star Fleet').fill('http://127.0.0.1:' + fleetServer.address().port + '/v1')
    await p.getByLabel('Pseudo, e-mail ou handle RSI').fill('pilote')
    await p.getByLabel('Mot de passe', { exact: true }).fill('secret-test')
    if (process.env.LIRA_SHOTS) await p.screenshot({ path: path.join(process.env.LIRA_SHOTS, 'star-fleet-connexion.png') })
    await click('Se connecter')
    await p.getByText('✓ Connecté : Pilote test', { exact: true }).waitFor()
    if (process.env.LIRA_SHOTS) await p.screenshot({ path: path.join(process.env.LIRA_SHOTS, 'star-fleet-reglages.png') })
    await fleet.getByText('C2 test', { exact: true }).waitFor({ timeout: 15000 })
    await fleet.getByText('3 vaisseaux', { exact: true }).waitFor()
    await shot('star-fleet-flotte')
    await fleet.getByRole('button', { name: 'Routes' }).click()
    await fleet.getByText('Départ test → Arrivée test', { exact: true }).waitFor()
    await fleet.getByText(/^\+4\s800 aUEC$/).waitFor()
    await shot('star-fleet-routes')
    // Carte En attente : minuteur réglé au doigt, commun à tous les cockpits, retiré d’un appui.
    await arrange()
    await frame('Star Fleet').click({ position: { x: 20, y: 60 } })
    await frame('Star Fleet').getByRole('button', { name: 'Retirer' }).click()
    await press('+ Ajouter un module')
    await press('Minage')
    await press('Terminé')
    // Carte Minage : rocher tapé au pavé, verdict, conseil, puis équipement gardé sur ce PC.
    const mine = deck.locator('#hud .tabMine')
    const minePress = (name) => mine.getByRole('button', { name, exact: true }).click()
    const mineText = (text) => mine.getByText(text, { exact: true }).waitFor()
    const mineFits = async (view) => {
      await deck.waitForTimeout(250)
      const room = await mine.evaluate((el) => {
        const { bottom, right } = el.getBoundingClientRect()
        const ends = [...el.querySelectorAll('*')].map((child) => child.getBoundingClientRect())
        return [Math.max(...ends.map((b) => b.bottom)) - bottom, Math.max(...ends.map((b) => b.right)) - right]
      })
      assert(room.every((n) => n <= 1), 'Minage ' + view + ' déborde : ' + room)
    }
    await mineText('Aucun rocher')
    await mineFits('vide')
    await shot('minage-vide')
    await mine.getByRole('button', { name: /^Masse/ }).click()
    assert(await mine.getByRole('button', { name: 'Valider' }).isDisabled())
    for (const key of '12000') await minePress(key)
    await minePress('Effacer un chiffre')
    await minePress('0')
    await mineFits('pavé')
    await shot('minage-pave')
    await minePress('Valider')
    for (const key of ['2', '5']) await minePress(key)
    await minePress('Valider')
    await mineText('Trop gros')
    await mineText('Passe à 2 lasers')
    await shot('minage-trop-gros')
    await mine.locator('.mineGear').click()
    await mine.getByLabel('Laser', { exact: true }).selectOption('helix-2')
    await mine.getByLabel('Module 1').selectOption('rieger-3')
    await mineFits('équipement')
    await shot('minage-equipement')
    await minePress('OK')
    await mineText('Ça passe')
    await mineFits('verdict')
    await shot('minage')
    assert.deepEqual(await deck.evaluate(() => JSON.parse(localStorage.getItem('lira-mining-v1'))), {
      laser: 'helix-2',
      count: 1,
      modules: ['rieger-3', '', ''],
      gadget: ''
    })
    assert.equal(await deck.locator('#board .focusTile').count(), 0)
    await arrange()
    await frame('Minage').click({ position: { x: 20, y: 60 } })
    await frame('Minage').getByRole('button', { name: 'Retirer' }).click()
    await press('+ Ajouter un module')
    await press('En attente')
    await press('Terminé')
    const wait = deck.locator('#hud .tabWait')
    const waitPress = (name) => wait.getByRole('button', { name, exact: true }).click()
    const timers = () => deck.evaluate(() => JSON.parse(localStorage.getItem('lira-timers-v1') ?? '[]'))
    await wait.getByText('Livraison prioritaire', { exact: true }).waitFor()
    await waitPress('+ Minuteur')
    assert(await wait.getByRole('button', { name: 'Démarrer' }).isDisabled())
    await wait.getByLabel('Nom du minuteur').fill('Raffinerie test')
    for (const key of ['+1 h', '+10 min', '+10 min', '+1 min']) await waitPress(key)
    await wait.getByText('1 h 21', { exact: true }).waitFor()
    assert.equal(await deck.locator('#board .focusTile').count(), 0)
    await shot('en-attente-saisie')
    await waitPress('Démarrer')
    await wait.getByText(/^1:(21:00|20:5\d)$/).waitFor()
    await waitPress('+ Minuteur')
    await waitPress('+10 min')
    await waitPress('Démarrer')
    assert.deepEqual((await timers()).map((row) => row.name), ['Raffinerie test', ''])
    await shot('en-attente')
    await wait.getByRole('button', { name: 'Retirer le minuteur' }).first().click()
    assert.deepEqual((await timers()).map((row) => row.name), ['Raffinerie test'])
    // Lecture seule, sans mot de passe ni jeton lisible par l’interface.
    assert.deepEqual([...new Set(fleetCalls.filter(([method]) => method !== 'GET').map((call) => call[2]))], ['login'])
    assert.equal(JSON.parse(fleetCalls[0][3]).scopes, 'read')
    const seen = JSON.stringify([
      await deck.evaluate(() => window.liraDeck.starFleet()),
      await p.evaluate(() => Promise.all([window.api.starFleet.status(), window.api.settings.get()]))
    ])
    assert.doesNotMatch(seen, /jeton-|secret-test|note privée/)
    // Annonces : rien sans le jeu, sauf un minuteur qui se termine.
    await click('Vols')
    await p.evaluate(() => {
      window.heard = 0
      const play = HTMLMediaElement.prototype.play
      HTMLMediaElement.prototype.play = function () {
        window.heard++
        return play.call(this)
      }
    })
    const heard = async (count) => {
      for (let i = 0; i < 40 && (await p.evaluate(() => window.heard)) < count; i++) await p.waitForTimeout(100)
      await p.waitForTimeout(900)
      assert.equal(await p.evaluate(() => window.heard), count)
    }
    await p.locator('.flight-announcements > summary').click()
    await p.getByLabel('Activer les annonces de vol').check()
    if (process.env.LIRA_SHOTS) await p.screenshot({ path: path.join(process.env.LIRA_SHOTS, 'annonces.png') })
    await heard(0)
    await p.evaluate(() => {
      const rows = JSON.parse(localStorage.getItem('lira-timers-v1'))
      localStorage.setItem('lira-timers-v1', JSON.stringify([...rows, { id: 'fin', name: 'Pause', endsAt: Date.now() + 1500 }]))
    })
    await wait.locator('.waitRow[data-done="true"]').getByText('Terminé', { exact: true }).waitFor()
    await heard(1)
    await shot('en-attente-fini')
    await click('Accueil')
    await arrange()
    await press('Tout remettre à zéro')
    await press('Terminé')
    assert.deepEqual(await place(30), speed)
    await p.getByLabel('Phrase de télémétrie').fill(phrase)
    await click('Connecter au jeu')
    await p.locator('.deck-banner').getByText('Commandes actives', { exact: true }).waitFor()
    for (const text of ['Port Tressler', 'Livraison test', 'À surveiller', 'Boucliers', '01:30', '1 / 4'])
      await deck.locator('#hud').getByText(text, { exact: true }).waitFor()
    // Le contrat suivi expire bientôt : dit une fois, une fois le jeu connecté.
    await heard(2)
    await p.evaluate(() => {
      localStorage.removeItem('lira-timers-v1')
      localStorage.removeItem('lira-flight-alerts-v1')
    })
    assert.equal(await deck.locator('#place').innerText(), 'Stanton › Hurston')
    assert.equal(await deck.locator('.tabTest').count(), 0)
    assert.equal(await chip.innerText(), 'Auto\nSaut quantique')
    await shot('tableau')
    // Saut quantique : l’hologramme part dans le tunnel, revient à l’arrivée et rend la main.
    const holo = deck.locator('#hud .hologram .shipView')
    const scene = () =>
      holo.evaluate((view) => ({
        phase: view.dataset.jump,
        tunnel: !view.querySelector('.holoJump').hasAttribute('hidden'),
        ship: Number(/scale\(([\d.]+)/.exec(view.querySelector('.holoModel').getAttribute('transform'))[1]),
        base: view.querySelector('.holoBase').style.opacity
      }))
    const settled = async (phase, ship) => {
      let seen
      for (let i = 0; i < 60; i++) {
        seen = await scene()
        if (seen.phase === phase && Math.abs(seen.ship - ship) < 0.002 && seen.tunnel === (phase !== 'rest')) return seen
        await deck.waitForTimeout(100)
      }
      assert.fail('Saut ' + phase + ' : ' + JSON.stringify(seen))
    }
    const film = async (name, count) => {
      if (!process.env.LIRA_FILM) return
      const clip = await deck.locator('#hud .instrument:has(.hologram)').boundingBox()
      const start = Date.now()
      for (let i = 0; i < count; i++)
        await deck.screenshot({
          clip,
          path: path.join(process.env.LIRA_FILM, name + '-' + String(Date.now() - start).padStart(5, '0') + '.png')
        })
    }
    assert.deepEqual(await settled('travel', 0.42), { phase: 'travel', tunnel: true, ship: 0.42, base: '0' })
    await holo.getByText('ARRIVÉE 01:30', { exact: true }).waitFor()
    quantum = 2
    await film('retour', 24)
    assert.deepEqual(await settled('rest', 1.05), { phase: 'rest', tunnel: false, ship: 1.05, base: '' })
    quantum = 3
    await settled('align', 1.05)
    await film('alignement', 12)
    assert((await scene()).tunnel)
    quantum = 4
    await film('depart', 36)
    await settled('travel', 0.42)
    // Une vue choisie à la main reste celle du pilote.
    await deck.locator('.holoControls').getByText('Dessus', { exact: true }).click()
    assert.equal((await settled('rest', 1.05)).tunnel, false)
    await deck.locator('.holoControls').getByText('Recentrer', { exact: true }).click()
    await settled('travel', 0.42)
    // Un verrouillage ennemi passe en vue Combat, sans alerte missile.
    missile = 4
    await chip.getByText('Combat', { exact: true }).waitFor()
    await deck.waitForTimeout(600)
    assert.equal(await alarm.isVisible(), false)
    missile = 5
    await alarm.waitFor()
    await chip.getByText('Combat', { exact: true }).waitFor()
    await deck.locator('#hud').getByText('Canon test', { exact: true }).waitFor()
    assert.equal((await settled('rest', 1.05)).tunnel, false)
    await shot('alerte')
    assert.deepEqual(taps, [])
    // Carte Énergie : un appui pour les armes, deux pour couper les moteurs.
    const sent = async (count) => {
      for (let i = 0; i < 20 && taps.length < count; i++) await deck.waitForTimeout(100)
      await deck.waitForTimeout(300)
    }
    const circuit = (name) => deck.locator('#hud .tabPower button[data-power="' + name + '"]')
    assert(await circuit('generators').isDisabled())
    await deck.evaluate(() => document.querySelector('#hud .tabPower [data-power=weapons]').click())
    await circuit('weapons').click()
    await sent(1)
    assert.deepEqual(taps, ['v_power_toggle_weapons'])
    await circuit('engines').click()
    await deck.waitForTimeout(500)
    assert.equal(taps.length, 1)
    await circuit('engines').click()
    await sent(2)
    assert.deepEqual(taps, ['v_power_toggle_weapons', 'v_power_toggle_thrusters'])
    // Répartition : absente tant que le jeu ne propose pas ces commandes.
    const pip = (name) => deck.locator('#hud .tabPips button[data-pip="v_engineering_assignment_' + name + '"]')
    assert.equal(await pip('weapons_increase').isVisible(), false)
    pips = true
    await click('Verrouiller les commandes')
    await click('Activer les commandes')
    await pip('weapons_increase').waitFor()
    await shot('repartition')
    assert(await pip('weapons_decrease').isDisabled())
    await pip('weapons_increase').click()
    await sent(3)
    await pip('reset').click()
    await sent(4)
    assert.deepEqual(taps.slice(2), ['v_engineering_assignment_weapons_increase', 'v_engineering_assignment_reset'])
    taps.length = 0
    missile = 2
    await alarm.waitFor({ state: 'hidden' })
    await deck.locator('.tabWheel').click()
    await shot('roue')
    await deck.locator('.wheelItem.group').filter({ hasText: 'Éclairage' }).click()
    await deck.locator('.wheelItem.action').getByText('Phares', { exact: true }).waitFor()
    // Un clic fabriqué par la page ne doit rien envoyer.
    await deck.evaluate(() => document.querySelector('.wheelItem.action').click())
    await deck.waitForTimeout(300)
    assert.deepEqual(taps, [])
    const box = await deck.locator('.wheelItem.action .wheelDot').boundingBox()
    await deck.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
    for (let i = 0; i < 20 && !taps.length; i++) await deck.waitForTimeout(100)
    assert.deepEqual(taps, ['v_lights'])
    await deck.locator('.wheelClose').click()
    // Véhicule terrestre : la vue suit le type envoyé par le jeu, avec ses propres commandes.
    taps.length = 0
    driving = 2
    await chip.getByText('Véhicule terrestre', { exact: true }).waitFor()
    await deck.locator('#hud .tabDial text').getByText('54', { exact: true }).waitFor()
    const driveKey = (name) => deck.locator('#hud .tabDrive button[data-drive="' + name + '"]')
    await driveKey('lights').and(deck.locator(':enabled')).waitFor()
    assert.equal(await deck.locator('.holoClass').innerHTML(), 'Véhicule terrestre')
    assert(await driveKey('doors').isDisabled())
    await shot('vehicule')
    await deck.evaluate(() => document.querySelector('#hud .tabDrive [data-drive=lights]').click())
    await deck.waitForTimeout(300)
    assert.deepEqual(taps, [])
    await driveKey('lights').click()
    await sent(1)
    assert.deepEqual(taps, ['v_lights'])
    bare = true
    await deck.locator('#hud').getByText('Vitesse non transmise', { exact: true }).waitFor()
    await deck.waitForTimeout(2500)
    assert(await driveKey('lights').isEnabled())
    await shot('vehicule-sans-mesure')
    bare = false
    driving = 3
    await deck.locator('.holoClass').getByText('Véhicule antigravité').waitFor()
    await shot('vehicule-antigravite')
    driving = 0
    // Le vaisseau retrouve sa propre vue : combat si l’alerte est récente, sinon le saut en cours.
    await chip.getByText(/^(Combat|Saut quantique)$/).waitFor()
    await deck.locator('.holoClass').getByText('Chasseur').waitFor()
    taps.length = 0
    taps.push('v_lights')
    walking = true
    await deck.locator('#characterHud .bioMission').getByText('Livraison test', { exact: true }).waitFor()
    // Émotes : la liste du jeu, sans commande de vol, une seule émote par appui réel.
    const emotes = deck.locator('#characterHud .bioEmotes')
    await emotes.getByRole('button', { name: 'Faire coucou' }).waitFor()
    assert.deepEqual(await emotes.locator('.emoteTabs button').allTextContents(), ['Saluts', 'Gestes', 'Autres'])
    await shot('a-pied')
    // L’hologramme tient dans sa carte et laisse les boutons dégagés, d’origine comme déplacé.
    const holoFits = () =>
      deck.evaluate(() => {
        const box = (name) => document.querySelector('#characterHud ' + name).getBoundingClientRect()
        const card = box('.bioFigure')
        const floor = box('.bioTurn').top
        return ['.bioScanner', '.bioBase', '.bioFigure canvas'].filter((name) => {
          const b = box(name)
          return b.left < card.left - 1 || b.right > card.right + 1 || b.top < card.top - 1 || b.bottom > floor + 1
        })
      })
    assert.deepEqual(await holoFits(), [])
    await deck.evaluate(() => document.querySelector('.emoteKeys button').click())
    await deck.waitForTimeout(300)
    assert.deepEqual(taps, ['v_lights'])
    await emotes.getByRole('button', { name: 'Gestes' }).click()
    await emotes.getByRole('button', { name: 'Danser' }).click()
    await emotes.getByText('Action acceptée', { exact: true }).waitFor()
    assert.deepEqual(taps.splice(1), ['emote_dance'])
    // Écran à pied : les cartes se déplacent, se retirent, se remettent et restent en place.
    const foot = deck.locator('#characterHud')
    const footKey = () => deck.evaluate(() => JSON.parse(localStorage.getItem('lira-deck-personal-layout-1')))
    const footCard = (name) => foot.locator('.modLayer').getByRole('group', { name, exact: true })
    const footPress = (name) => foot.locator('.bioTools').getByRole('button', { name, exact: true }).click()
    await foot.getByRole('button', { name: 'Modifier', exact: true }).click()
    const from = await footCard('Pouls').boundingBox()
    await deck.mouse.move(from.x + 40, from.y + 40)
    await deck.mouse.down()
    await deck.mouse.move(from.x + 40 + from.width * 2, from.y + 40, { steps: 6 })
    await deck.mouse.up()
    assert.equal((await footKey()).views.pied.pulse.x, 8)
    assert.equal((await footKey()).views.eva.pulse.x, 0)
    const grip = await footCard('Pouls').locator('.modGrip').boundingBox()
    await deck.mouse.move(grip.x + 10, grip.y + 10)
    await deck.mouse.down()
    await deck.mouse.move(grip.x + 10, grip.y + 10 + from.height / 2, { steps: 6 })
    await deck.mouse.up()
    assert.equal((await footKey()).views.pied.pulse.h, 3)
    await footCard('Intoxication').click({ position: { x: 20, y: 30 } })
    await footCard('Intoxication').getByRole('button', { name: 'Retirer' }).click()
    assert.equal((await footKey()).views.pied.intoxication, undefined)
    await footPress('+ Ajouter un module')
    await shot('a-pied-modifier')
    await footPress('Intoxication')
    assert((await footKey()).views.pied.intoxication)
    await deck.keyboard.press('Escape')
    await foot.locator('.modLayer').waitFor({ state: 'hidden' })
    assert(await foot.isVisible())
    const placed = await foot.locator('[data-card="pulse"]').boundingBox()
    assert(placed.x > from.x + from.width)
    await shot('a-pied-modifie')
    assert.deepEqual(await holoFits(), [])
    // Remonter à bord pendant une modification ferme l’éditeur et garde la disposition.
    const footKept = await footKey()
    await foot.getByRole('button', { name: 'Modifier', exact: true }).click()
    walking = false
    await foot.waitFor({ state: 'hidden' })
    walking = true
    await foot.waitFor()
    assert.equal(await foot.locator('.modLayer').isVisible(), false)
    assert.deepEqual(await footKey(), footKept)
    await foot.getByRole('button', { name: 'Modifier', exact: true }).click()
    await footPress('Tout remettre à zéro')
    await footPress('Terminé')
    assert.equal(await footKey(), null)
    assert.deepEqual(taps, ['v_lights'])
    walking = false
    await deck.locator('#characterHud').waitFor({ state: 'hidden' })
    // Appui maintenu : réglé dans le Studio, puis envoyé une seule fois avec sa durée.
    await click('Modifier le tableau')
    const editor = p.frameLocator('.studioShell iframe')
    await editor.locator('body.studio.editing').waitFor()
    await editor.locator('#element').selectOption('1')
    const length = editor.getByLabel('Durée d’appui')
    await editor.getByLabel('Action du jeu').selectOption('v_toggle_landing_system')
    await length.waitFor({ state: 'hidden' })
    await editor.getByLabel('Action du jeu').selectOption('v_lights')
    await length.selectOption({ label: '1 s' })
    await p.locator('.studioShell .studioApply:enabled').click()
    await p.locator('.studioShell').getByText(/Disposition enregistrée sur le poste/).waitFor()
    await p.locator('.studioShell').getByRole('button', { name: 'Fermer', exact: true }).click()
    const lights = deck.locator('#board .pad').filter({ hasText: 'Phares' })
    await lights.and(deck.locator(':enabled')).waitFor()
    await lights.click()
    for (let i = 0; i < 20 && taps.length < 2; i++) await deck.waitForTimeout(100)
    assert.deepEqual(taps, ['v_lights', 'v_lights\x10\xe8\x07'])
    // Le contrat et le lieu ne sortent pas de la fenêtre du Deck.
    const shared = await p.evaluate(async () => JSON.stringify(await window.api.starCitizen.snapshot()))
    assert.doesNotMatch(shared, /Livraison test|Hurston/)
    // Mes tableaux : créer, ouvrir, copier, supprimer et modifier, écran allumé.
    const page = async (name) => {
      if (!process.env.LIRA_SHOTS) return
      await p.waitForTimeout(400)
      await p.screenshot({ path: path.join(process.env.LIRA_SHOTS, name + '.png') })
    }
    p.on('pageerror', (e) => failures.push(e.message))
    await click('Tableaux')
    await page('mes-tableaux')
    const cards = p.locator('.work-content > .boardGrid > article')
    const card = (name) => p.getByRole('article', { name, exact: true })
    await card('Tableau de vol').getByText('· Affiché').waitFor()
    assert.equal(await cards.count(), 1)
    await click('Nouveau tableau')
    const dialog = p.locator('.boardDialog')
    await dialog.getByText('Combat', { exact: true }).click()
    await dialog.getByLabel('Nom', { exact: true }).fill('Chasse')
    await dialog.locator('.boardShips label').filter({ hasText: 'En vol' }).click()
    await dialog.getByLabel('Chercher un vaisseau').fill('m60')
    await dialog.getByText('Origin M60', { exact: true }).waitFor()
    assert.equal(await dialog.locator('.boardShips label').count(), 1)
    await page('chercher-vaisseau')
    await dialog.getByLabel('Chercher un vaisseau').fill('')
    await dialog.locator('.boardModels img').nth(7).waitFor({ timeout: 20000 })
    await page('nouveau-tableau')
    await dialog.getByRole('button', { name: 'Créer' }).click()
    await card('Chasse').getByText('· Affiché').waitFor()
    await deck.locator('#pages button').filter({ hasText: 'Combat' }).waitFor()
    await page('mes-tableaux')
    // Le tableau qui n’est plus affiché garde lui aussi une vraie image.
    await card('Tableau de vol').locator('img.boardShot').waitFor()
    await page('mes-tableaux')
    await card('Tableau de vol').getByRole('button', { name: 'Ouvrir' }).click()
    await deck.locator('#board[data-tableau]').waitFor()
    // Atelier de design : l’aperçu suit les réglages, le cockpit ne change qu’à l’enregistrement.
    const skin = () => deck.evaluate(() => ({ ...document.documentElement.dataset }))
    await card('Tableau de vol').getByRole('button', { name: 'Design' }).click()
    const atelier = p.locator('.designStudio')
    const draft = atelier.frameLocator('iframe').locator('html')
    await draft.locator('.tabAlert').waitFor()
    await atelier.getByRole('button', { name: /^Atelier/ }).click()
    await atelier.getByRole('radio', { name: 'En biais' }).check()
    await atelier.getByLabel('Principale').fill('#33ddaa')
    await atelier.frameLocator('iframe').locator('html[data-design][data-frame="biais"][data-ground="metal"]').waitFor()
    await atelier.getByRole('button', { name: 'Voir une alerte missile' }).click()
    await draft.locator('.tabAlert').getByText('Missile en approche', { exact: true }).waitFor()
    await page('atelier')
    // Partage : le code et le fichier rendent le même design, un contenu abîmé ne change rien.
    const html = atelier.frameLocator('iframe').locator('html')
    const received = atelier.getByLabel('Coller un code reçu')
    await atelier.getByRole('button', { name: 'Copier le code' }).click()
    await atelier.getByText(/^Code copié/).waitFor()
    const code = await app.evaluate(({ clipboard }) => clipboard.readText())
    assert.match(code, /^LIRA1-atelier-33ddaa-/)
    await page('atelier-partage')
    await atelier.getByRole('button', { name: /^Radar/ }).click()
    await html.and(atelier.frameLocator('iframe').locator('[data-frame="equerres"]')).waitFor()
    await received.fill(code.slice(0, -6))
    await atelier.getByText(/n’est pas un design valide/).waitFor()
    assert.equal(await html.getAttribute('data-frame'), 'equerres')
    await received.fill('Mon design : `' + code + '`')
    await atelier.getByText(/^Design importé/).waitFor()
    await atelier.frameLocator('iframe').locator('html[data-frame="biais"][data-ground="metal"]').waitFor()
    assert.equal(await received.inputValue(), '')
    const picture = await require('sharp')({ create: { width: 640, height: 360, channels: 3, background: '#335577' } })
      .webp()
      .toBuffer()
    const sharedFile = path.join(temp, 'design.json')
    const design = { style: 'course', ground: 'image' }
    const image = 'data:image/webp;base64,' + picture.toString('base64')
    fs.writeFileSync(sharedFile, JSON.stringify({ format: 'lira-deck-design', version: 1, design, image }))
    await atelier.locator('input[accept*="json"]').setInputFiles(sharedFile)
    await atelier.frameLocator('iframe').locator('html[data-ground="image"][data-font="course"]').waitFor()
    await page('atelier-importe')
    await p.evaluate(() => {
      const click = HTMLAnchorElement.prototype.click
      HTMLAnchorElement.prototype.click = function () {
        window.sharedDesign = fetch(this.href).then((r) => r.text())
        HTMLAnchorElement.prototype.click = click
      }
    })
    await atelier.getByRole('button', { name: 'Exporter le fichier' }).click()
    const exported = JSON.parse(await p.evaluate(() => window.sharedDesign))
    assert.equal(exported.design.style, 'course')
    assert.match(exported.image, /^data:image\/webp;base64,/)
    assert.notEqual(exported.image, image)
    await received.fill(code)
    await atelier.frameLocator('iframe').locator('html[data-frame="biais"][data-ground="metal"]').waitFor()
    assert.equal((await skin()).design, undefined)
    await atelier.getByRole('button', { name: 'Enregistrer' }).click()
    await atelier.waitFor({ state: 'detached' })
    await deck.locator('xpath=/html[@data-design]').waitFor()
    assert.equal((await skin()).frame, 'biais')
    assert.equal(await deck.evaluate(() => document.documentElement.style.getPropertyValue('--cyan')), '#33ddaa')
    await shot('design')
    // Skins : fichier reçu, tout le cockpit ou une carte, image simple, export et suppression.
    await card('Tableau de vol').getByRole('button', { name: 'Design' }).click()
    await draft.locator('.tabAlert').waitFor()
    const skinTile = (name) => atelier.locator('.skinList').getByRole('button', { name, exact: true })
    const spot = (name) => atelier.locator('.designStage').getByRole('button', { name, exact: true })
    const dressed = (window, source) =>
      window.locator('#hud [data-source="' + source + '"]').evaluate((el) => [el.dataset.skin, getComputedStyle(el).borderImageSource.slice(0, 9)])
    const skinFileInput = atelier.locator('input[data-skin-file]')
    await skinTile('Épave').click()
    await draft.locator('#hud [data-source="30"][data-skin="epave"]').waitFor()
    await page('skin-cockpit')
    await p.evaluate(() => {
      const click = HTMLAnchorElement.prototype.click
      HTMLAnchorElement.prototype.click = function () {
        window.sharedSkin = fetch(this.href).then((r) => r.text())
        HTMLAnchorElement.prototype.click = click
      }
    })
    await atelier.getByRole('button', { name: 'Exporter le skin' }).click()
    const skinShared = JSON.parse(await p.evaluate(() => window.sharedSkin))
    assert.equal(skinShared.format, 'lira-deck-skin')
    assert.equal(skinShared.parts.carte.cut > 0, true)
    const receivedSkin = path.join(temp, 'skin.json')
    fs.writeFileSync(receivedSkin, JSON.stringify({ ...skinShared, parts: { carte: { image: 'https://exemple.test/a.webp' } } }))
    await skinFileInput.setInputFiles(receivedSkin)
    await atelier.getByText(/n’est pas un skin valide/).waitFor()
    assert.equal(await atelier.locator('.skinList button').count(), 6)
    fs.writeFileSync(receivedSkin, JSON.stringify({ ...skinShared, name: 'Reçu' }))
    await skinFileInput.setInputFiles(receivedSkin)
    await atelier.getByText(/^Skin « Reçu » ajouté/).waitFor()
    await draft.locator('#hud [data-source="30"][data-skin^="s"]').waitFor()
    // Une seule carte, dans une autre vue du tableau, puis une touche.
    await skinTile('Sans skin').click()
    await draft.locator('#hud [data-source="30"]:not([data-skin])').waitFor()
    await atelier.getByRole('button', { name: 'Une carte' }).click()
    assert.equal(await skinTile('Nacre').isDisabled(), true)
    await atelier.getByLabel('Vue', { exact: true }).selectOption('combat')
    await spot('Armement').click()
    await skinTile('Nacre').click()
    await atelier.getByLabel('Vue', { exact: true }).selectOption('vol')
    await spot('Vitesse et boost').click()
    await skinTile('Reçu').click()
    await spot('Phares').click()
    await skinTile('Abysse').click()
    await draft.locator('#pads [data-skin="abysse"][data-own]').waitFor()
    assert.equal(await draft.locator('#hud [data-skin]').count(), 1)
    await page('skin-une-carte')
    // Une image PNG devient un skin.
    const plain = path.join(temp, 'image.png')
    await require('sharp')({ create: { width: 300, height: 200, channels: 4, background: '#7a3355' } }).png().toFile(plain)
    await atelier.getByRole('button', { name: 'Tout le cockpit' }).click()
    await skinFileInput.setInputFiles(plain)
    const maker = atelier.locator('.skinMaker')
    await maker.getByRole('group', { name: 'Fond', exact: true }).locator('img').waitFor()
    await maker.getByRole('group', { name: 'Cartes', exact: true }).getByRole('button').click()
    await maker.locator('input[data-skin-image]').setInputFiles(plain)
    await draft.locator('#hud [data-source="40"][data-skin="essai"]').waitFor()
    await atelier.frameLocator('iframe').locator('xpath=/html[@data-skin="essai" and @data-ground="uni"]').waitFor()
    const add = maker.getByRole('button', { name: 'Ajouter à mes skins' })
    assert.equal(await add.isDisabled(), true)
    await maker.getByLabel('Nom du skin').fill('Mes images')
    await page('skin-creation')
    await add.click()
    await atelier.getByText(/^Skin « Mes images » ajouté/).waitFor()
    await draft.locator('#hud [data-source="40"][data-skin^="s"]').waitFor()
    await atelier.getByRole('button', { name: 'Voir une alerte missile' }).click()
    await draft.locator('.tabAlert[data-state="major"]').waitFor()
    assert.equal(await draft.locator('.tabAlert').evaluate((el) => getComputedStyle(el).backgroundColor), 'rgb(196, 40, 59)')
    assert.equal(await draft.locator('.tabAlert').evaluate((el) => getComputedStyle(el).borderImageSource), 'none')
    // Rien n’a encore bougé dans le cockpit ouvert.
    assert.equal(await deck.locator('[data-skin]').count(), 0)
    await atelier.getByRole('button', { name: 'Enregistrer' }).click()
    await atelier.waitFor({ state: 'detached' })
    await deck.locator('#hud [data-source="40"][data-skin^="s"]').waitFor()
    assert.equal((await dressed(deck, 40))[1], 'url("blob')
    assert.notEqual((await dressed(deck, 40))[0], (await dressed(deck, 30))[0])
    assert.equal(await deck.locator('#pads [data-skin="abysse"]').count(), 1)
    await shot('skin')
    // Skin supprimé : le tableau reste lisible, sans ses images.
    await card('Tableau de vol').getByRole('button', { name: 'Design' }).click()
    await draft.locator('#hud [data-source="40"][data-skin^="s"]').waitFor()
    p.once('dialog', (d) => d.accept())
    await atelier.getByRole('button', { name: 'Supprimer le skin' }).click()
    await skinTile('Mes images').waitFor({ state: 'detached' })
    await draft.locator('#hud [data-source="40"]:not([data-skin])').waitFor()
    await atelier.getByRole('button', { name: 'Une carte' }).click()
    for (const name of ['Vitesse et boost', 'Phares']) {
      await spot(name).click()
      await skinTile('Sans skin').click()
    }
    await atelier.getByRole('button', { name: 'Enregistrer' }).click()
    await atelier.waitFor({ state: 'detached' })
    await deck.locator('#board:not(:has([data-skin]))').waitFor()
    // Revenir au style Lira rend l’apparence d’origine.
    await card('Tableau de vol').getByRole('button', { name: 'Design' }).click()
    await atelier.getByRole('button', { name: /^Lira/ }).click()
    await atelier.getByRole('button', { name: 'Enregistrer' }).click()
    await deck.locator('xpath=/html[not(@data-design)]').waitFor()
    await card('Chasse').getByRole('button', { name: 'Copier' }).click()
    await p.getByLabel('Copier sur').selectOption({ label: 'Ajouter un écran' })
    await card('Chasse').getByRole('button', { name: 'Copier' }).click()
    await card('Chasse · copie').getByText('Écran 2').waitFor()
    assert.equal(await cards.count(), 3)
    await card('Chasse · copie').getByRole('button', { name: 'Options' }).click()
    p.once('dialog', (d) => d.accept())
    await dialog.getByRole('button', { name: 'Supprimer' }).click()
    await card('Chasse · copie').waitFor({ state: 'detached' })
    await card('Chasse').getByRole('button', { name: 'Modifier' }).click()
    const studio = p.locator('.studioShell')
    await studio.frameLocator('iframe').locator('body.studio.editing').waitFor()
    await p.waitForFunction(() =>
      document.querySelector('.studioTop select')?.selectedOptions[0]?.text === 'Chasse'
    )
    await studio.getByRole('button', { name: 'Fermer', exact: true }).click()
    await p.getByRole('heading', { name: 'Mes tableaux' }).waitFor()
    // Écrans à pied et EVA : modifiés au même endroit, à bord, sans passer à pied.
    const outside = p.locator('.footBoards')
    const still = outside.getByRole('article', { name: 'EVA', exact: true }).frameLocator('iframe')
    await still.locator('#characterHud.bioEva[open]').waitFor({ state: 'attached' })
    await outside.scrollIntoViewIfNeeded()
    await page('hors-du-vaisseau')
    await outside.getByRole('article', { name: 'EVA', exact: true }).getByRole('button', { name: 'Modifier' }).click()
    const footEditor = studio.frameLocator('iframe')
    const picker = studio.getByLabel('Profil du cockpit')
    const saveFoot = studio.locator('.studioApply')
    const frameOf = (name) => footEditor.locator('.modLayer').getByRole('group', { name, exact: true })
    await footEditor.locator('#characterHud.bioEva .modLayer').waitFor()
    await p.waitForFunction(() => document.querySelector('.studioTop select')?.value === 'eva')
    assert.equal(await saveFoot.isEnabled(), false)
    await frameOf('Pouls').click({ position: { x: 20, y: 30 } })
    await frameOf('Pouls').getByRole('button', { name: 'Retirer' }).click()
    await studio.locator('.studioApply:enabled').waitFor()
    assert.equal(await footKey(), null)
    await page('studio-eva')
    // Refuser de quitter garde les changements, « Annuler » rend la disposition enregistrée.
    p.once('dialog', (d) => d.dismiss())
    await studio.getByRole('button', { name: 'Fermer', exact: true }).click()
    assert.equal(await frameOf('Pouls').count(), 0)
    await studio.getByRole('button', { name: 'Annuler', exact: true }).click()
    await frameOf('Pouls').waitFor()
    assert.equal(await saveFoot.isEnabled(), false)
    // L’autre vue s’ouvre depuis la liste du haut ou depuis les onglets de l’éditeur.
    await picker.selectOption('pied')
    await footEditor.locator('#characterHud:not(.bioEva) .modLayer').waitFor()
    await frameOf('Santé').click({ position: { x: 20, y: 30 } })
    await frameOf('Santé').getByRole('button', { name: 'Retirer' }).click()
    await saveFoot.click()
    await studio.getByText('Disposition enregistrée.').waitFor()
    assert.equal((await footKey()).views.pied.health, undefined)
    assert((await footKey()).views.eva.health)
    await page('studio-a-pied')
    // Retour au cockpit choisi, puis à la bibliothèque depuis l’écran à pied.
    await picker.selectOption({ label: 'Tableau de vol' })
    await footEditor.locator('body.studio.editing').waitFor()
    await p.waitForFunction(() =>
      document.querySelector('.studioTop select')?.selectedOptions[0]?.text === 'Tableau de vol'
    )
    await picker.selectOption('pied')
    await footEditor.locator('#characterHud .modLayer').waitFor()
    await studio.getByRole('button', { name: 'Bibliothèque', exact: true }).click()
    await footEditor.locator('body.libraryOpen').waitFor()
    await studio.getByRole('button', { name: 'Fermer', exact: true }).click()
    await p.getByRole('heading', { name: 'Mes tableaux' }).waitFor()
    // Véhicule terrestre : une carte par tableau de vol, ouverte sur sa vue. « Chasse » n’en a pas.
    const drive = outside.getByRole('article', { name: /^Véhicule terrestre/ })
    assert.equal(await drive.count(), 1)
    await drive.getByText('Dans « Tableau de vol » · Écran 1').waitFor()
    await drive.locator('img.boardShot').waitFor({ timeout: 20000 })
    await drive.scrollIntoViewIfNeeded()
    await page('vehicule-terrestre')
    const driveViews = () =>
      p.evaluate(async () => {
        const { listBoards } = await import(new URL('deck/boards.js', document.baseURI).href)
        const { layout, page } = listBoards([]).find((b) => b.name === 'Tableau de vol')
        return layout.details[page].modules
      })
    const kept0 = await driveViews()
    await drive.getByRole('button', { name: 'Modifier' }).click()
    const tab = footEditor.locator('#modBar .modViews [data-view="sol"]')
    await footEditor.locator('#modBar .modViews [data-view="sol"][aria-pressed="true"]').waitFor()
    await p.waitForTimeout(400)
    assert.equal(await saveFoot.isEnabled(), false)
    await frameOf('Conduite').click({ position: { x: 20, y: 30 } })
    // Un clic droit ouvre les options de la carte sous le cadre.
    await frameOf('Conduite').click({ button: 'right', position: { x: 20, y: 60 } })
    await footEditor.locator('#panelMenu[open]').getByText('Conduite', { exact: true }).waitFor()
    await footEditor.getByRole('button', { name: 'Fermer les options' }).click()
    await frameOf('Conduite').getByRole('button', { name: 'Retirer' }).click()
    await studio.locator('.studioApply:enabled').click()
    await studio.getByText(/Disposition enregistrée sur le poste/).waitFor()
    // Le Studio reste sur cette vue, le tableau garde la sienne et ses autres dispositions.
    assert.equal(await tab.getAttribute('aria-pressed'), 'true')
    await page('studio-vehicule')
    const kept1 = await driveViews()
    assert.equal(kept1.view, kept0.view)
    assert(kept0.views.sol[45] && !kept1.views.sol[45])
    assert.deepEqual({ ...kept1.views, sol: 0 }, { ...kept0.views, sol: 0 })
    await studio.getByRole('button', { name: 'Fermer', exact: true }).click()
    await p.getByRole('heading', { name: 'Mes tableaux' }).waitFor()
    // Le Deck déjà ouvert prend la nouvelle disposition, sans être relancé.
    walking = true
    await foot.waitFor()
    assert.equal(await foot.locator('[data-card="health"]').isVisible(), false)
    assert(await foot.locator('[data-card="pulse"]').isVisible())
    walking = false
    await foot.waitFor({ state: 'hidden' })
    // Un vaisseau trop récent pour la liste est gardé dès qu’il est piloté.
    vessel = 'Essai Nebula'
    const known = () => p.evaluate(() => window.api.starCitizen.seenShips())
    for (let i = 0; i < 40 && !(await known()).length; i++) await p.waitForTimeout(100)
    assert.deepEqual(await known(), ['Essai Nebula'])
    vessel = 'Mustang Alpha'
    await p.waitForFunction(async () => (await window.api.starCitizen.voiceState()).name === 'Mustang Alpha')
    await p.waitForTimeout(1700)
    await click('Nouveau tableau')
    await dialog.getByRole('region', { name: 'Ajoutés en vol' }).getByText('Essai Nebula').waitFor()
    await dialog.getByRole('button', { name: 'Annuler' }).click()
    assert.equal(taps.length, 2)
    assert.deepEqual(failures, [])
    console.log(
      'Tableau de vol · données du jeu, alerte missile, une seule action par appui, écran à pied OK'
    )
  } finally {
    await app.close()
    fleetServer.close()
    server.forceShutdown()
    // Windows garde parfois un fichier ouvert un instant après la fermeture.
    fs.rmSync(temp, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
  }
})().catch((error) => {
  console.error(error)
  process.exit(1)
})
