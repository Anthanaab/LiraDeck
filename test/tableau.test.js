import test from 'node:test'
import assert from 'node:assert/strict'
import protobuf from 'protobufjs'
import { decode } from '../src/main/starcitizen/stream.js'
import { warnings } from '../src/renderer/public/deck/systems.js'
import { createSession } from '../src/main/starcitizen/session.js'
import {
  countdown,
  distanceText,
  flightJournal,
  tableauLayout,
  tableauReadings
} from '../src/renderer/public/deck/tableau.js'
import { actionLabel, arcPoint, demoActions, perPage, wheelGroups } from '../src/renderer/public/deck/wheel.js'
import { commandThemes } from '../src/renderer/public/deck/commands.js'
import { translateText } from '../src/renderer/public/cockpit/english.js'
import { actionName, moreActions, readyActions } from '../src/shared/readyCommands.js'
import { portable } from '../src/renderer/public/deck/systems.js'
import { colors, paths, readings, symbols } from '../src/renderer/public/deck/profiles.js'
import { overlaps } from '../src/renderer/public/deck/studio.js'
import { validBox } from '../src/renderer/public/deck/layout.js'

// Écrit une trame champ par champ, avec les numéros publiés par le jeu.
const { Writer } = protobuf
const block = (fields) => {
  const w = Writer.create()
  for (const [id, type, value] of fields) {
    const wire = { float: 5, double: 1, string: 2, block: 2 }[type] ?? 0
    w.uint32((id << 3) | wire)
    if (type === 'block') w.bytes(block(value))
    else w[type](value)
  }
  return w.finish()
}
let sequence = 0
const frame = ({ state = [], arms, actor }) =>
  decode(
    block([
      [1, 'block', [[1, 'uint64', ++sequence]]],
      [
        3,
        'block',
        [[2, 'block', [[1, 'string', 'TEST'], [8, 'block', [[3, 'block', [[2, 'float', 0.5]]]]], ...state]]]
      ],
      ...(arms ? [[4, 'block', arms]] : []),
      ...(actor ? [[6, 'block', [[2, 'block', actor]]]] : [])
    ])
  )
function setup() {
  let push
  const session = createSession(
    (_, cb) => ((push = cb), () => {}),
    () => 0
  )
  session.start()
  return { session, push: (fields) => push(frame(fields)) }
}

test('Tableau de vol · deux pages sans chevauchement, portables et sans affectation', () => {
  const layout = tableauLayout()
  assert.deepEqual(
    portable(portable(layout, symbols, colors), symbols, colors),
    portable(layout, symbols, colors)
  )
  for (const [i, d] of layout.details.entries()) {
    assert.equal(d.bezel, 'tableau')
    assert.equal(overlaps(d).size, 0)
    assert(d.boxes.every(validBox))
    assert.equal(d.boxes.length, layout.pages[i].length + d.screens.length)
  }
  assert.equal(readings.length, 25 + tableauReadings.length)
  assert.doesNotMatch(JSON.stringify(layout), /gameAction|ticket/)
})

test('Voyants, saut et armes décodés sur le fil, absences conservées', () => {
  const { session, push } = setup()
  push({})
  const empty = session.snapshot().systems
  assert.deepEqual(
    [empty.signals, empty.master, empty.gforce, empty.quantum, empty.arms],
    [null, null, null, null, null]
  )
  const drive = (state) => [
    13,
    'block',
    [
      [1, 'int32', state],
      [2, 'float', 1],
      [3, 'float', 0.5],
      [4, 'block', [[2, 'string', 'Port Test']]],
      [5, 'float', 134],
      [6, 'double', 18.4e9]
    ]
  ]
  push({
    state: [
      [
        7,
        'block',
        [
          [1, 'int32', 1],
          [2, 'int32', 2],
          [4, 'int32', 4],
          [10, 'int32', 5]
        ]
      ],
      [12, 'block', [[1, 'int32', 2]]],
      drive(4)
    ],
    arms: [
      [3, 'string', 'Groupe 1'],
      [
        4,
        'block',
        [
          [1, 'string', 'Canon'],
          [2, 'bool', true],
          [3, 'bool', true],
          [4, 'bool', true]
        ]
      ],
      [
        4,
        'block',
        [
          [1, 'string', 'Éteint'],
          [3, 'bool', true]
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
  })
  const { signals, master, quantum, arms } = session.snapshot().systems
  assert.deepEqual(
    [signals.power, signals.weapons, signals.shields, signals.missile, signals.radar],
    ['ok', 'off', 'minor', 'major', null]
  )
  assert.equal(master, 'SCM')
  assert.deepEqual(quantum, { state: 'travel', spool: 1, calibration: 0.5, eta: 134, distance: 18.4e9 })
  assert.deepEqual(
    arms.items.map((a) => a.ready),
    [true, false]
  )
  assert.deepEqual([arms.decoys, arms.noise], [24, null])
  push({ state: [drive(2)] })
  assert.equal(session.snapshot().systems.quantum.eta, null)
  session.disconnect()
  assert.equal(session.snapshot().systems, null)
})

test('Décrochage, boost, aides et serveur décodés, serveur et loi gardés sur le PC', () => {
  let push
  let time = 0
  const session = createSession(
    (_, cb) => ((push = cb), () => {}),
    () => time
  )
  session.start()
  const settings = [
    [1, 'block', [[1, 'bool', true], [2, 'bool', true]]],
    [4, 'block', [[1, 'bool', true]]]
  ]
  const send = (shaker, critical) =>
    push(
      decode(
        block([
          [1, 'block', [[1, 'uint64', ++sequence]]],
          [
            3,
            'block',
            [
              [
                2,
                'block',
                [
                  [1, 'string', 'TEST'],
                  [
                    8,
                    'block',
                    [
                      [2, 'block', settings],
                      [3, 'block', [[2, 'float', 0.5], [5, 'block', [[3, 'float', 0.1], [4, 'bool', critical]]]]]
                    ]
                  ]
                ]
              ]
            ]
          ],
          [
            6,
            'block',
            [[2, 'block', [[6, 'block', [[1, 'block', [[2, 'string', 'Stanton']]], [2, 'block', [[2, 'string', 'UEE']]]]], [8, 'uint32', 2]]]]
          ],
          [7, 'block', [[5, 'float', shaker]]],
          [
            9,
            'block',
            [[5, 'block', [[7, 'block', [[1, 'float', 41]]], [8, 'block', [[1, 'float', 28]]], [11, 'string', 'EU 010']]]]
          ]
        ])
      )
    )
  send(0.5, true)
  const view = session.snapshot()
  assert.equal(view.stalling, true)
  assert.deepEqual(warnings(view), ['Risque de décrochage', 'Boost critique'])
  assert.deepEqual(
    [view.systems.assists.coupled, view.systems.assists.gsafe, view.systems.assists.cruise],
    [true, false, null]
  )
  const { mission } = session.deck('desktop')
  assert.deepEqual([mission.law, mission.crime], ['UEE', 2])
  assert.deepEqual(mission.server, { fps: 28, ping: 41, loss: 0, shard: 'EU 010' })
  for (const other of [session.snapshot(), session.deck('lan'), session.deck()])
    assert.doesNotMatch(JSON.stringify(other, (_, v) => (typeof v === 'bigint' ? String(v) : v)), /UEE|EU 010|crime/)
  // L’alerte tient deux secondes après la dernière vibration.
  time = 1500
  send(0, false)
  assert.equal(session.snapshot().stalling, true)
  time = 2500
  send(0, false)
  assert.deepEqual(warnings(session.snapshot()), [])
  session.disconnect()
})

test('Lieu et contrat · retenus entre deux révisions, jamais sortis du PC', () => {
  const { session, push } = setup()
  const place = [
    6,
    'block',
    [
      [1, 'block', [[2, 'string', 'Stanton']]],
      [1, 'block', [[2, 'string', 'Hurston']]],
      [3, 'bool', true]
    ]
  ]
  const details = [
    2,
    'block',
    [
      [2, 'string', 'Livraison secrète'],
      [4, 'block', [[1, 'string', 'Objectif secret']]],
      [5, 'uint32', 1],
      [6, 'uint32', 3],
      [7, 'int64', 1800000000000]
    ]
  ]
  const contract = (revision, ...more) => [7, 'block', [[1, 'uint32', revision], ...more]]
  // Le solde et le nom du joueur sont transmis par le jeu mais ne doivent jamais être lus.
  const secret = [
    [4, 'int64', 987654321],
    [9, 'string', 'PiloteSecret']
  ]
  push({ actor: [place, contract(1, details), ...secret] })
  push({ actor: [place, contract(1), ...secret] })
  const { mission } = session.deck('desktop')
  assert.equal(mission.place, 'Stanton › Hurston')
  assert.equal(mission.armistice, true)
  assert.deepEqual(mission.contract, {
    title: 'Livraison secrète',
    objective: 'Objectif secret',
    completed: 1,
    total: 3,
    endsAt: 1800000000000
  })
  // Les annonces vocales ne reçoivent que l’heure de fin et la zone.
  assert.deepEqual(session.cues(), { endsAt: 1800000000000, armistice: true })
  const text = (value) => JSON.stringify(value, (_, v) => (typeof v === 'bigint' ? String(v) : v))
  for (const view of [session.snapshot(), session.deck('lan'), session.deck()])
    assert.doesNotMatch(text(view), /secr|Hurston|987654321|PiloteSecret/i)
  assert.doesNotMatch(text(session.deck('desktop')), /987654321|PiloteSecret/)
  push({ actor: [place, contract(2)] })
  assert.equal(session.deck('desktop').mission.contract, null)
  push({ actor: [place] })
  assert.equal(session.deck('desktop').mission.contract, null)
  session.disconnect()
  assert.equal(session.deck('desktop').mission, undefined)
  assert.equal(session.cues(), null)
})

test('Journal · transitions observées seulement, rien d’inventé après une coupure', () => {
  const journal = flightJournal(() => new Date(2026, 0, 1, 9, 5))
  const flying = (gear, missile = 'off') => ({
    status: 'Flux actif',
    model: 'TEST',
    indicators: { gear },
    systems: { signals: { missile } }
  })
  journal.push(flying(true))
  journal.push(flying(null))
  journal.push(flying(false))
  assert.deepEqual(
    journal.entries.map((e) => e.label),
    ['À bord']
  )
  // Un verrouillage n’est pas un missile tiré.
  journal.push(flying(true, 'minor'))
  assert.equal(journal.entries.length, 2)
  journal.push(flying(true, 'major'))
  journal.push(flying(true, 'major'))
  assert.deepEqual(
    journal.entries.map((e) => e.time + ' ' + e.label),
    ['09:05 Missile en approche', '09:05 Train sorti', '09:05 À bord']
  )
  journal.push({ status: 'Flux figé' })
  journal.push(flying(false))
  assert.equal(journal.entries[0].label, 'À bord')
  for (let i = 0; i < 99; i++) journal.push(flying(i % 2 === 0))
  assert.equal(journal.entries.length, 30)
})

test('Roue · toutes les actions restent accessibles, huit par page', () => {
  const names = [...demoActions.map((a) => a.name), 'v_deploy_probe']
  const groups = wheelGroups(names.map((name) => ({ name, group: 'spaceship' })))
  assert.deepEqual(groups.flatMap((g) => g.pages.flat()).sort(), [...names].sort())
  assert(groups.every((g) => g.pages.every((p) => p.length && p.length <= perPage)))
  assert.deepEqual(groups.at(-1).pages, [['v_deploy_probe']])
  assert.equal(groups.at(-1).name, 'Autres')
  assert.deepEqual(
    wheelGroups([{ name: 'v_lights' }]).map((g) => [g.name, g.pages]),
    [['Éclairage', [['v_lights']]]]
  )
  assert.deepEqual(wheelGroups(undefined), [])
})

test('Roue · mêmes noms que « Boutons et voix », en français et en anglais', () => {
  assert.deepEqual(demoActions.map((a) => a.name).sort(), [...readyActions, ...moreActions].sort())
  for (const { name } of demoActions) {
    assert.equal(actionLabel(name), actionName(name))
    assert.equal(translateText(actionLabel(name)), actionName(name, 'en'))
  }
  assert.equal(actionLabel('v_deploy_probe'), 'Deploy probe')
  for (const { symbol, actions } of Object.values(commandThemes))
    for (const used of [symbol, ...Object.values(actions).map((a) => a[1])]) assert(paths[used], used)
})

test('Roue · les pastilles descendent sur l’arc sans se toucher', () => {
  for (let count = 1; count <= perPage; count++) {
    const points = Array.from({ length: count }, (_, i) => arcPoint(i, count))
    for (const [i, { x, y }] of points.entries()) {
      assert(Math.abs(x * x + y * y - 1) < 1e-9)
      // Rayon 39, pastille 6,4 : voir #wheel dans tableau.css.
      if (i) assert((y - points[i - 1].y) * 39 > 6.4 + 1, count + ' · ' + i)
    }
  }
})

test('Durées et distances · unités du jeu et valeurs absentes', () => {
  assert.deepEqual(
    [countdown(134), countdown(3725), countdown(null), countdown(-1)],
    ['02:14', '1:02:05', '—', '—']
  )
  assert.deepEqual([distanceText(18.4e9), distanceText(1500), distanceText(null)], ['18,4 Gm', '1,5 km', '—'])
})
