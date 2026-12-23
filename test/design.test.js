import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  checkedDesign, contrast, designChoices, designRanges, designStyles, inkOn, paintDesign, readable, startDesign
} from '../src/renderer/public/deck/design.js'
import { portable } from '../src/renderer/public/deck/systems.js'
import { colors, symbols } from '../src/renderer/public/deck/profiles.js'
import { tableauLayout } from '../src/renderer/public/deck/tableau.js'

const css = readFileSync(new URL('../src/renderer/public/deck/design.css', import.meta.url), 'utf8')

test('Les six styles n’utilisent que des réglages proposés', () => {
  for (const id of Object.keys(designStyles)) {
    const design = startDesign(id)
    assert.deepEqual(checkedDesign(design), design, id)
    for (const [key, list] of Object.entries(designChoices)) assert(list.includes(design[key]), id + ' ' + key)
    for (const [key, [min, max]] of Object.entries(designRanges)) assert(design[key] >= min && design[key] <= max)
  }
})

test('Un design reçu ne garde que des valeurs connues', () => {
  assert.equal(checkedDesign(null), null)
  assert.equal(checkedDesign({ style: '__proto__' }), null)
  const design = checkedDesign({
    style: 'radar', accent: 'red;}', back: '#ABCDEF', ground: 'url(x)', frame: 'biais', fill: 900, line: 1.5, auto: 1, autre: 1
  })
  assert.deepEqual(design, { ...startDesign('radar'), back: '#abcdef', frame: 'biais' })
})

test('Le design suit le profil exporté, sans rien ajouter aux anciens', () => {
  const layout = tableauLayout()
  assert.equal('design' in portable(layout, symbols, colors), false)
  layout.design = { ...startDesign('course'), halo: 12, image: 'data:' }
  assert.deepEqual(portable(layout, symbols, colors).design, { ...startDesign('course'), halo: 12 })
})

test('La couleur principale reste lisible sur n’importe quel fond', () => {
  for (const back of ['#000000', '#ffffff', '#7f7f7f', '#0f5fd6', '#ffee00'])
    for (const color of ['#000000', '#ffffff', '#5ce8ff', '#ff9d2e', back])
      assert(contrast(readable(color, back), back) >= 3, color + ' sur ' + back)
  assert.equal(readable('#5ce8ff', '#050b13'), '#5ce8ff')
  assert.equal(inkOn('#dfe5ea'), 'dark')
  assert.equal(inkOn('#24211d'), 'light')
})

test('Poser puis retirer un design ne laisse aucune trace', () => {
  const values = new Map()
  const root = {
    dataset: {},
    toggleAttribute: (name, on) => (on ? (root.on = true) : delete root.on),
    style: { setProperty: (k, v) => values.set(k, v), removeProperty: (k) => values.delete(k) }
  }
  const design = { ...startDesign('cabine'), ground: 'image', auto: true }
  assert(contrast(paintDesign(root, design, { themeAccent: '#ffd976' }), design.back) >= 3)
  assert.equal(root.dataset.ground, 'halo')
  assert.equal(values.get('--ship'), '#ffd976')
  paintDesign(root, design, { themeAccent: '#ffd976', wallpaper: 'data:image/webp;base64,AA' })
  assert.equal(root.dataset.ground, 'image')
  assert.match(values.get('--photo'), /^url\("data:image\/webp/)
  assert.equal(paintDesign(root, null), null)
  assert.deepEqual(root.dataset, {})
  assert.equal(values.has('--ship'), false)
})

test('Chaque choix proposé possède son dessin', () => {
  // Valeurs de base, dessinées par les règles communes.
  const base = { frame: ['arrondi'], title: ['simple'], gauge: ['segments'], keys: ['contour'], font: ['lira'] }
  for (const [key, list] of Object.entries(designChoices))
    for (const value of list)
      if (!base[key]?.includes(value)) assert(css.includes(`data-${key}="${value}"`), key + ' ' + value)
})
