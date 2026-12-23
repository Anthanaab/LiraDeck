import test from 'node:test'
import assert from 'node:assert/strict'
import { designChoices, designStyles, startDesign } from '../src/renderer/public/deck/design.js'
import { designCode, designFile, readDesign } from '../src/renderer/public/deck/design-share.js'

const refused = (text, reason = 'invalid') => assert.throws(() => readDesign(text), { reason })
// En-tête WebP étendu, seul lu avant le décodage.
function webp(width, height) {
  const bytes = Buffer.alloc(40)
  bytes.write('RIFF', 0)
  bytes.write('WEBPVP8X', 8)
  bytes.writeUIntLE(width - 1, 24, 3)
  bytes.writeUIntLE(height - 1, 27, 3)
  return 'data:image/webp;base64,' + bytes.toString('base64')
}
const file = (part) => JSON.stringify({ format: 'lira-deck-design', version: 1, design: startDesign('radar'), ...part })

test('Un code rend exactement le design partagé', () => {
  for (const style of Object.keys(designStyles)) {
    const design = { ...startDesign(style), accent: '#12ab9f', halo: 33 }
    assert.deepEqual(readDesign(designCode(design)), { design })
    assert.deepEqual(readDesign('Tiens : `' + designCode({ ...design, auto: true }) + '` !'), { design: { ...design, auto: true } })
  }
  // Un trait d’union dans une valeur casserait le découpage du code.
  for (const value of [...Object.keys(designStyles), ...Object.values(designChoices).flat()]) assert.match(value, /^[a-z]+$/)
})

test('Le format du code publié ne bouge pas', () => {
  assert.equal(
    designCode(startDesign('radar')),
    'LIRA1-radar-56f58e-56f58e-020a05-lignes-equerres-majuscules-pleine-pleine-mono-7-45-1-18-0'
  )
})

test('Un code abîmé, coupé ou trop récent est refusé', () => {
  const code = designCode(startDesign('radar'))
  for (const text of ['', 'bonjour', code.slice(0, -2), code + '-1', code.replace('mono', 'url'), code.replace('-45-', '-450-')])
    refused(text)
  refused(code.replace('LIRA1', 'LIRA0'))
  refused(code.replace('LIRA1', 'LIRA2'), 'newer')
  refused(code.replace('radar', '__proto__'))
})

test('Un fichier emporte l’image seulement si le design l’utilise', () => {
  const image = webp(1280, 720)
  const design = { ...startDesign('course'), ground: 'image' }
  assert.deepEqual(readDesign(designFile(design, image)), { design, image })
  assert.equal(designFile(startDesign('course'), image).includes('data:'), false)
  assert.deepEqual(readDesign(designFile(design)), { design: { ...design, ground: 'halo' } })
  assert.equal(readDesign(designCode(design)).design.ground, 'halo')
})

test('Un fichier reçu ne peut rien glisser d’inconnu', () => {
  const extra = { ...startDesign('radar'), accent: 'red;}', action: 'v_eject' }
  assert.deepEqual(readDesign(file({ design: extra, pages: [1], image: 'https://exemple.test/a.webp' })), { design: startDesign('radar') })
  for (const text of ['{', '{}', file({ format: 'autre' }), file({ design: null }), file({ version: '1' }), ' '.repeat(5e6)]) refused(text)
  refused(file({ version: 2 }), 'newer')
  const design = { ...startDesign('radar'), ground: 'image' }
  for (const image of ['https://exemple.test/a.webp', 'data:image/svg+xml;base64,AAAA', 'data:image/webp;base64,%%', webp(16000, 16000), webp(1281, 10), null])
    refused(file({ design, image }))
})
