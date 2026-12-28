import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { checkedDesign, startDesign } from '../src/renderer/public/deck/design.js'
import { designCode, designFile } from '../src/renderer/public/deck/design-share.js'
import { cardSkinsOf, checkedCardSkins, checkedSkin, readSkin, setCardSkins, skinFile, skinParts } from '../src/renderer/public/deck/skin-file.js'
import { builtinSkins, skinRules } from '../src/renderer/public/deck/skins.js'
import { portable } from '../src/renderer/public/deck/systems.js'
import { tableauLayout } from '../src/renderer/public/deck/tableau.js'
import { colors, symbols } from '../src/renderer/public/deck/profiles.js'

function webp(width, height) {
  const bytes = Buffer.alloc(40)
  bytes.write('RIFF', 0)
  bytes.write('WEBPVP8X', 8)
  bytes.writeUIntLE(width - 1, 24, 3)
  bytes.writeUIntLE(height - 1, 27, 3)
  return 'data:image/webp;base64,' + bytes.toString('base64')
}
const skin = (part) => ({
  name: 'Rouille',
  design: startDesign('atelier'),
  margin: 20,
  lit: '#ffeecc',
  parts: { carte: { image: webp(400, 300), cut: 20, size: 40 } },
  ...part
})
const file = (part) => JSON.stringify({ format: 'lira-deck-skin', version: 1, ...skin(part) })
const refused = (text, reason = 'invalid') => assert.throws(() => readSkin(text), { reason })

test('Un skin exporté se relit à l’identique, aux couleurs près de son fond et de ses cadres', () => {
  const read = readSkin(skinFile(skin()))
  assert.deepEqual(read, checkedSkin(skin()))
  assert.deepEqual(read.parts.carte, { image: webp(400, 300), width: 400, height: 300, cut: 20, size: 40 })
  assert.equal(read.design.accent, startDesign('atelier').accent)
  assert.equal(read.design.ground, 'uni')
})

test('Un skin ne peut contenir ni lien, ni code, ni image démesurée', () => {
  for (const image of ['https://exemple.test/a.webp', 'data:image/svg+xml;base64,PHN2Zz4=', 'data:image/webp;base64,AAAA', webp(9000, 10), 4, null])
    refused(file({ parts: { carte: { image } } }))
  refused(file({ parts: {} }))
  refused(file({ parts: { autre: { image: webp(10, 10) } } }))
  refused(file({ name: ' \u0007 ' }))
  refused(file({ design: { ...startDesign('atelier'), accent: 'red;}' } }))
  refused(file({ design: undefined }))
  refused(file().replace('"version":1', '"version":2'), 'newer')
  refused(file().replace('lira-deck-skin', 'lira-deck-design'))
  for (const text of ['', '{', 'null', 7]) refused(text)
  const odd = readSkin(file({ lit: 'url(x)', margin: 9000, script: 'alert(1)', parts: { carte: { image: webp(9, 9), cut: 99, size: -1, url: 'x' } } }))
  assert.deepEqual(Object.keys(odd).sort(), ['design', 'lit', 'margin', 'name', 'parts'])
  assert.deepEqual([odd.lit, odd.margin, odd.parts.carte.cut, odd.parts.carte.size], ['#ffffff', 18, 15, 40])
})

test('Les skins livrés sont de vrais fichiers de skin, complets', async () => {
  for (const id of builtinSkins) {
    const { default: value } = await import('../src/renderer/public/deck/skins/' + id + '.js')
    const read = readSkin(JSON.stringify(value))
    assert.deepEqual(Object.keys(read.parts), skinParts, id)
  }
})

test('Le tableau garde seulement l’identifiant du skin, et le design partagé ne l’emporte pas', () => {
  const design = { ...startDesign('radar'), skin: 'epave' }
  assert.equal(checkedDesign(design).skin, 'epave')
  for (const id of ['"]{}', 'EPAVE', 'a', 5]) assert.equal('skin' in checkedDesign({ ...design, skin: id }), false)
  assert.doesNotMatch(designFile(design) + designCode(design), /epave/)
})

test('Le skin d’une carte suit la carte, et celui d’une touche suit la touche', () => {
  const layout = portable(tableauLayout(), symbols, colors)
  const cards = { 'card:30': 'nacre', 'pad:0:1': 'abysse' }
  setCardSkins(layout, { ...cards, 'card:x': 'nacre', 'pad:9:9': 'nacre', 'card:33': '"]{' })
  assert.deepEqual(cardSkinsOf(layout), cards)
  const kept = portable(structuredClone(layout), symbols, colors)
  assert.deepEqual(cardSkinsOf(kept), cards)
  setCardSkins(kept, {})
  assert.deepEqual(kept, portable(tableauLayout(), symbols, colors))
  assert.equal(checkedCardSkins([]), null)
})

test('Les règles d’un skin n’utilisent que ses images locales, et une partie absente est effacée', () => {
  const rules = skinRules('essai', checkedSkin(skin()), { carte: 'blob:x' })
  assert.match(rules, /--skin-carte:url\("blob:x"\) 60 fill/)
  assert.match(rules, /--skin-touche:initial/)
  const css = readFileSync(new URL('../src/renderer/public/deck/skin.css', import.meta.url), 'utf8')
  for (const key of skinParts) assert(css.includes('--skin-' + key), key)
})
