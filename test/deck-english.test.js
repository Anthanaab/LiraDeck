import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { parse } from '@babel/parser'
import {
  NAMES,
  TEXTS,
  translateName,
  translateNumbers,
  translateText
} from '../src/renderer/public/cockpit/english.js'
import { DECK_NAMES, makeT } from '../src/renderer/src/lib/i18n.js'
import { catalog } from '../src/renderer/public/deck/catalog.js'
import { readings, symbols } from '../src/renderer/public/deck/profiles.js'
import { careers, indicatorNames, mechanisms, powerNames } from '../src/renderer/public/deck/systems.js'

const root = new URL('../src/', import.meta.url)
const source = (path) => readFileSync(new URL(path, root), 'utf8')
const french = (text) =>
  /[éèêàùçîôâÉÀÊ’…]|(?:^|\s)(?:le|la|les|des?|du|une?|et|ou|pour|sans|sur|en|avec|aucune?|commande|poste)(?:\s|$)/iu.test(
    text
  ) && /\p{L}{3}/u.test(text)

// Fragments assemblés par le code. Les phrases complètes sont vérifiées plus bas.
const fragments = new Set([
  'Hors ligne · données de',
  'Remplacer le profil associé à',
  '· installé et actif sur le cockpit',
  'Supprimer le profil «',
  '» et ses pages ?',
  '. Choisis une action par bouton. Enregistrer ne déclenche rien. Les mécanismes complexes se règlent en Édition.',
  'Copier l’action vers',
  '· Doublon avec',
  'Lecture seule en jeu.',
  'Échanger avec',
  'Activé',
  'Désactivé',
  'en simulation',
  'copié · colle-le sur la page de ton choix',
  '(masqué)',
  'Disposition enregistrée sur le poste',
  'cartes superposées',
  'sélectionné',
  'Confirme l’écran',
  'sur le PC de jeu dans les deux minutes.',
  'STUDIO · APERÇU 0',
  '· associé à',
  'modèles',
  'terminés',
  'ARRIVÉE',
  'Passe avec',
  'Passe à',
  'modèle',
  'Aperçu de',
  'Déjà installé ·',
  'Profil à exporter ·',
  '· Rappel pour',
  'actions disponibles. Règle les boutons dans le Studio.',
  'Simulation · réserve',
  'coupé',
  'coupés',
  'TEST · AUCUN ENVOI /',
  // Identifiants internes, réglages de simulation réservés à Lira.
  'sans',
  'aucun',
  'Réservoirs vides',
  'Sans réservoir quantique',
  'Figer le flux'
])

test('Aucun texte français du Deck n’échappe à la traduction', () => {
  const files = [
    ...readdirSync(new URL('renderer/public/deck/', root))
      .filter((name) => name.endsWith('.js'))
      .map((name) => 'renderer/public/deck/' + name),
    'renderer/public/cockpit/panel.js',
    'renderer/public/cockpit/screen.js',
    // États et réponses transmis tels quels au Deck.
    ...['actions', 'session', 'stream', 'systems'].map((name) => 'main/starcitizen/' + name + '.js')
  ]
  const missing = new Set()
  function check(path, value) {
    for (const piece of value.split(/<[^>]*>/))
      for (const text of piece.split('|')) {
        const plain = text.trim()
        if (french(plain) && !fragments.has(plain) && translateText(plain) === plain)
          missing.add(path + ' · ' + plain)
      }
  }
  function walk(path, node) {
    if (!node || typeof node !== 'object') return
    if (node.type === 'StringLiteral') check(path, node.value)
    if (node.type === 'TemplateElement') check(path, node.value.cooked)
    for (const [key, value] of Object.entries(node)) if (key !== 'loc' && !key.endsWith('omments')) walk(path, value)
  }
  for (const path of files) walk(path, parse(source(path), { sourceType: 'module' }).program)
  assert.deepEqual([...missing], [])
})

test('Les trois pages du Deck sont traduites et chargent la couche anglaise', () => {
  const same = /^(?:LIRA|DECK|ARV–07 \/ ALTAÏR|Simulation|Cockpit|☰ Menu|Rectangle|\d+ × \d+ · .+|Portrait)$/
  for (const path of ['deck/index.html', 'cockpit/index.html', 'cockpit/screen.html']) {
    const html = source('renderer/public/' + path)
    assert.match(html, /<html lang="fr">/)
    assert.match(html, /<script type="module" src="(?:\.\.\/cockpit\/)?english\.js">/)
    const texts = [
      ...html.replace(/<script[^]*?<\/script>/g, '').matchAll(/>([^<]+)</g),
      ...html.matchAll(/(?:title|aria-label|placeholder)="([^"]+)"/g)
    ].map(([, text]) => text.replaceAll('&nbsp;', ' ').replace(/\s+/g, ' ').trim())
    const missing = texts.filter(
      (text) => /\p{L}{2}/u.test(text) && !same.test(text) && translateText(text) === text
    )
    assert.deepEqual(missing, [], path)
  }
})

test('Instruments, boutons et modèles livrés avec Lira ont un nom anglais', () => {
  const names = new Set()
  for (const type of ['brand', 'career', 'ship', 'example'])
    for (const { name, layout } of catalog(type)) {
      names.add(name)
      for (const detail of layout.details) names.add(detail.name)
      for (const button of layout.pages.flat()) names.add(button.label)
    }
  for (const list of Object.values(careers))
    for (const entry of list.slice(2)) names.add(entry.split('|')[0])
  assert.deepEqual([...names].filter((name) => french(name) && translateName(name) === name), [])
  const labels = [
    ...readings.map(([name]) => name),
    ...Object.values(symbols).flat(),
    ...Object.values(powerNames),
    ...Object.values(indicatorNames),
    ...Object.values(mechanisms)
  ].filter((text) => typeof text === 'string' && !/\d.*\d.*\d/.test(text))
  assert.deepEqual(labels.filter((text) => french(text) && translateText(text) === text), [])
})

test('Lira et le Deck partagent les mêmes noms', () => {
  assert.deepEqual(DECK_NAMES, NAMES)
  for (const name of ['Vol', 'Minage (2)', 'Bouton 4', 'Combat · copie', 'Mes phares'])
    assert.equal(makeT('en').deckName(name), translateName(name))
  assert.equal(makeT('fr').deckName('Vol'), 'Vol')
})

test('Les noms choisis par le joueur restent tels quels', () => {
  const own = new Set(['Annuler', 'Phares', 'Fermer'])
  assert.equal(translateName('Annuler'), 'Annuler')
  assert.equal(translateText('Annuler', new Set()), 'Cancel')
  assert.equal(translateText('Fermer · ON · Simulation', own), 'Fermer · ON · Simulation')
  assert.equal(translateText('Phares · Activé en simulation', own), 'Lights · On in simulation')
  assert.equal(translateText('1 · Annuler (masqué)', own), '1 · Annuler (hidden)')
  assert.equal(
    translateText('Supprimer le profil « Annuler » et ses pages ?', own),
    'Delete the profile "Annuler" and its pages?'
  )
  assert.equal(translateText('Mon affichage'), 'Mon affichage')
})

test('Les textes composés sont traduits en entier', () => {
  for (const [text, english] of [
    ['⚠ Boucliers · Hydrogène', '⚠ Shields · Hydrogen'],
    ['✓ Actif · 4 p. · Métier Minage', '✓ Active · 4 p. · Mining career'],
    ['BOUCLIERS 77% · 4 FACES', 'SHIELDS 77% · 4 FACES'],
    ['IMPACT · AVANT ?', 'IMPACT · FRONT ?'],
    ['DÉMONSTRATION · Cockpit 1 / Vol', 'DEMO · Cockpit 1 / Flight'],
    ['Réacteurs ON', 'Power plants ON'],
    ['2 sélectionnés', '2 selected'],
    ['16 modèles', '16 templates'],
    ['Aperçu de Minage', 'Preview of Mining'],
    ['Déjà installé · Minage', 'Already installed · Mining'],
    ['Profil à exporter · Minage', 'Profile to export · Mining'],
    ['Prospector · Rappel pour Prospector', 'Prospector · Recalled for Prospector'],
    ['4 actions disponibles. Règle les boutons dans le Studio.', '4 actions available. Set up the buttons in the Studio.'],
    ['Simulation · réserve 3 / 12', 'Simulation · reserve 3 / 12'],
    ['TEST · AUCUN ENVOI / Cockpit 1 / Vol', 'TEST · NOTHING SENT / Cockpit 1 / Flight'],
    ['3 cartes superposées', '3 overlapping cards'],
    ['Échanger avec Hydrogène', 'Swap with Hydrogen'],
    ['Bouton copié · colle-le sur la page de ton choix', 'Button copied · paste it on the page of your choice'],
    ['Disposition enregistrée sur le poste 3', 'Layout saved on station 3'],
    ['STUDIO · APERÇU 02 · LECTURE SEULE', 'STUDIO · PREVIEW 02 · READ-ONLY'],
    ['Confirme l’écran ab12 sur le PC de jeu dans les deux minutes.', 'Confirm screen ab12 on the gaming PC within two minutes.'],
    ['Remplacer le profil associé à Prospector', 'Replace the profile linked to Prospector'],
    ['2 terminés', '2 done'],
    ['Combat · installé et actif sur le cockpit 1', 'Combat · installed and active on cockpit 1'],
    ['Simulation  ·  SIMULATION    /    12 m/s    CAP 40°', 'Simulation  ·  SIMULATION    /    12 m/s    HDG 40°']
  ])
    assert.equal(translateText(text), english)
  assert.equal(translateNumbers('1\u202f840 m'), '1,840 m')
  assert.equal(translateNumbers('0,012'), '0.012')
})

test('Un texte déjà traduit ne change plus', () => {
  for (const [key, english] of Object.entries({ ...TEXTS, ...NAMES }))
    if (!key.includes('{')) assert.equal(translateText(english), english, key)
})
