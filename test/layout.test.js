import test from 'node:test'
import assert from 'node:assert/strict'
import {
  initialBoxes,
  localLayout,
  prepareLayout,
  transform,
  validBox
} from '../src/renderer/public/deck/layout.js'

test('Les neuf éléments restent dans le cadre pendant le déplacement et le redimensionnement', () => {
  const boxes = initialBoxes()
  assert.equal(boxes.length, 9)
  for (const box of boxes) {
    assert.ok(validBox(box))
    for (const dx of [-500, 0, 500])
      for (const dy of [-500, 0, 500]) {
        const moved = transform(box, dx, dy, false)
        assert.ok(validBox(moved))
        assert.equal(moved.w, box.w)
        const resized = transform(moved, dx, dy, true)
        assert.ok(validBox(resized))
        assert.equal(moved.x, resized.x)
        assert.equal(moved.y, resized.y)
      }
  }
  assert.ok(!validBox({ x: 0, y: 0, w: 101, h: 25 }))
})
test('La migration supprime les raccourcis et sépare les HUD et positions par page', () => {
  const old = {
    pages: [[{ gameAction: 'gear' }], [{ chord: 'N', manualKey: 'G' }]],
    hud: [{ source: 1 }, { source: 0 }]
  }
  const layout = prepareLayout(old, ['Vol', 'Combat'])
  layout.details[1].hud[0].source = 2
  layout.details[1].boxes[0].x = 16
  assert.equal(layout.details[0].hud[0].source, 1)
  assert.equal(layout.details[0].boxes[0].x, 0)
  assert.equal(layout.pages[0][0].gameAction, undefined)
  assert.equal(layout.pages[1][0].chord, undefined)
  assert.equal(layout.pages[1][0].manualKey, undefined)
  layout.pages[1][0].manualKey = 'CTRL+G'
  assert.equal(localLayout(layout).pages[1][0].manualKey, undefined)
  layout.pages[0][0].gameAction = 'v_invoke_ping'
  assert.equal(localLayout(layout).pages[0][0].gameAction, 'v_invoke_ping')
})

test('Migration récursive sans repli clavier, même pour une action API masquée', () => {
  const old = {
    lan: true,
    usb: true,
    entries: [
      {
        layout: {
          pages: [
            [
              {
                method: 'Clavier',
                gameAction: 'v_invoke_ping',
                minus: { chord: 'K' },
                positions: { 0: { key: 'N', mode: 'Clavier' } }
              }
            ]
          ],
          details: [{ shieldBindings: {}, hud: [{ energy: {}, bindings: {} }] }]
        }
      }
    ]
  }
  const migrated = localLayout(old)
  assert.doesNotMatch(
    JSON.stringify(migrated),
    /Clavier|gameAction|chord|key|shieldBindings|energy|bindings|usb|lan/
  )
  assert.deepEqual(localLayout(structuredClone(migrated)), migrated)
})

test('Profils récents · conserve uniquement les affectations API non ambiguës', () => {
  const saved = {
    localActions: 1,
    entries: [
      {
        layout: {
          pages: [
            [
              {
                gameAction: 'v_lights',
                minus: { manualKey: 'N', gameAction: 'v_lights' },
                positions: { 0: { manualKey: 'K' }, 1: { gameAction: '@key:N' } }
              }
            ]
          ]
        }
      }
    ]
  }
  const [pad] = localLayout(saved).entries[0].layout.pages[0]
  assert.deepEqual(pad, { gameAction: 'v_lights', minus: {}, positions: { 0: {}, 1: {} } })
})
