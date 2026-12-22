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
const block = (fields) => {
  const w = Writer.create()
  for (const [id, type, value] of fields) {
    w.uint32((id << 3) | ({ float: 5, double: 1, string: 2, block: 2 }[type] ?? 0))
    if (type === 'block') w.bytes(block(value))
    else w[type](value)
  }
  return Buffer.from(w.finish())
}
let missile = 2,
  walking = false,
  sequence = 0
const taps = []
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
          [6, 'uint32', 4]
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
  const ship = [
    [1, 'string', 'Mustang Alpha'],
    [2, 'string', 'Mustang'],
    [7, 'block', lamps],
    [8, 'block', [[3, 'block', panel]]],
    [10, 'block', [[1, 'float', 0.8]]],
    [11, 'float', 0.9],
    [12, 'block', [[1, 'int32', 2]]],
    [
      13,
      'block',
      [
        [1, 'int32', 4],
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
            ['v_lights', 'Éclairage']
          ].map(([name, group]) => [
            1,
            'block',
            [
              [1, 'string', name],
              [2, 'string', group]
            ]
          ])
        )
      ),
    tap(call, cb) {
      taps.push(call.request.subarray(2).toString())
      cb(null, Buffer.from([8, 1]))
    }
  }
)
;(async () => {
  await new Promise((ok, fail) =>
    server.bindAsync('127.0.0.1:2942', grpc.ServerCredentials.createInsecure(), (e) => (e ? fail(e) : ok()))
  )
  fs.mkdirSync(path.join(temp, 'data'))
  fs.writeFileSync(path.join(temp, 'data', 'settings.json'), JSON.stringify({ onboarded: true }))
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
    await p.locator('textarea').first().waitFor()
    await click('Cockpit')
    const opened = app.waitForEvent('window')
    await click('Ouvrir Lira Deck 1 ↗')
    const deck = await opened
    deck.setDefaultTimeout(8000)
    deck.on('pageerror', (e) => failures.push(e.message))
    const shot = async (name) => {
      if (!process.env.LIRA_SHOTS) return
      await deck.waitForTimeout(400)
      await deck.screenshot({ path: path.join(process.env.LIRA_SHOTS, name + '.png') })
    }
    await deck.locator('#newBoard').click()
    await deck.locator('#board[data-tableau] .tabLamps').waitFor()
    assert.equal(await deck.locator('#newBoard').isVisible(), false)
    // L’essai de l’alerte reste hors jeu et s’arrête seul.
    await deck.locator('button.tabLamp').click()
    await deck.locator('#missileCall').waitFor()
    await deck.locator('#missileCall').waitFor({ state: 'hidden' })
    await p.getByLabel('Phrase de télémétrie').fill(phrase)
    await click('Connecter au jeu')
    await p.getByText('Commandes actives', { exact: true }).first().waitFor()
    for (const text of ['Port Tressler', 'Livraison test', 'Canon test', 'À SURVEILLER', '01:30', '1 / 4'])
      await deck.locator('#hud').getByText(text, { exact: true }).waitFor()
    assert.equal(await deck.locator('#place').innerText(), 'Stanton › Hurston')
    assert.equal(await deck.locator('button.tabLamp').count(), 0)
    await shot('tableau')
    missile = 5
    await deck.locator('#missileCall').waitFor()
    await shot('alerte')
    assert.deepEqual(taps, [])
    missile = 2
    await deck.locator('#missileCall').waitFor({ state: 'hidden' })
    await deck.locator('.tabWheel').click()
    await shot('roue')
    await deck.locator('.wedge.group').nth(1).locator('span').click({ force: true })
    // Un clic fabriqué par la page ne doit rien envoyer.
    await deck.evaluate(() => document.querySelector('.wedge.action').click())
    await deck.waitForTimeout(300)
    assert.deepEqual(taps, [])
    const box = await deck.locator('.wedge.action span').boundingBox()
    await deck.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
    for (let i = 0; i < 20 && !taps.length; i++) await deck.waitForTimeout(100)
    assert.deepEqual(taps, ['v_lights'])
    await deck.locator('.wheelClose').click()
    walking = true
    await deck.locator('#characterHud .bioMission').getByText('Livraison test', { exact: true }).waitFor()
    await shot('a-pied')
    walking = false
    await deck.locator('#characterHud').waitFor({ state: 'hidden' })
    // Le contrat et le lieu ne sortent pas de la fenêtre du Deck.
    const shared = await p.evaluate(async () => JSON.stringify(await window.api.starCitizen.snapshot()))
    assert.doesNotMatch(shared, /Livraison test|Hurston/)
    assert.deepEqual(failures, [])
    console.log(
      'Tableau de vol · données du jeu, alerte missile, une seule action par appui, écran à pied OK'
    )
  } finally {
    await app.close()
    server.forceShutdown()
    fs.rmSync(temp, { recursive: true, force: true })
  }
})().catch((error) => {
  console.error(error)
  process.exit(1)
})
