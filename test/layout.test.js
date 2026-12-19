import test from 'node:test'
import assert from 'node:assert/strict'
import { initialBoxes, prepareLayout, transform, validBox } from '../src/renderer/public/deck/layout.js'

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
test('La migration conserve les affectations et sépare les HUD et positions par page', () => {
  const old = { pages: [[{ gameAction: 'gear' }], [{ chord: 'N' }]], hud: [{ source: 1 }, { source: 0 }] }
  const layout = prepareLayout(old, ['Vol', 'Combat'])
  layout.details[1].hud[0].source = 2
  layout.details[1].boxes[0].x = 16
  assert.equal(layout.details[0].hud[0].source, 1)
  assert.equal(layout.details[0].boxes[0].x, 0)
  assert.equal(layout.pages[0][0].gameAction, 'gear')
  assert.equal(layout.pages[1][0].chord, 'N')
})
