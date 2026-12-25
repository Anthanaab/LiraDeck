import { applySettingsPatch } from '../shared/settingsPatch.js'
import { defaultFoot, footSettings } from '../shared/footKeys.js'
import { onlineStt } from '../shared/stt.js'
import { defaultShipVoice, shipVoice } from '../shared/shipVoice.js'
import { app, safeStorage } from 'electron'
import { join } from 'path'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs'

// Persistance simple en JSON dans le dossier userData de l'app.

// --- Chiffrement des secrets (clés API) au repos ---------------------------
// safeStorage chiffre via le compte Windows (DPAPI) : pas de mot de passe à
// retenir, illisible si le settings.json est copié sur une autre machine/compte.
// On préfixe les valeurs chiffrées pour les distinguer du clair (migration douce).
const ENC_PREFIX = 'enc:v1:'

function canEncrypt() {
  try {
    return safeStorage.isEncryptionAvailable()
  } catch {
    return false
  }
}

function encryptStr(plain) {
  if (!plain || typeof plain !== 'string') return plain
  if (plain.startsWith(ENC_PREFIX)) return plain // déjà chiffré
  if (!canEncrypt()) return plain
  try {
    return ENC_PREFIX + safeStorage.encryptString(plain).toString('base64')
  } catch {
    return plain
  }
}

function decryptStr(val) {
  if (!val || typeof val !== 'string' || !val.startsWith(ENC_PREFIX)) return val
  if (!canEncrypt()) return '' // impossible de déchiffrer (autre compte) : on masque
  try {
    return safeStorage.decryptString(Buffer.from(val.slice(ENC_PREFIX.length), 'base64'))
  } catch {
    return ''
  }
}

// Applique fn à chaque champ secret connu (mute l'objet passé : cloner avant).
function transformSecrets(s, fn) {
  for (const k of Object.keys(s.apiKeys)) s.apiKeys[k] = fn(s.apiKeys[k])
  s.stt.groqKey = fn(s.stt.groqKey)
  s.stt.customKey = fn(s.stt.customKey)
  return s
}

function dataDir() {
  const dir = join(app.getPath('userData'), 'data')
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
  return dir
}

function filePath(name) {
  return join(dataDir(), `${name}.json`)
}

function read(name, fallback) {
  try {
    const p = filePath(name)
    if (!existsSync(p)) return fallback
    return JSON.parse(readFileSync(p, 'utf-8'))
  } catch (err) {
    console.error(`[store] lecture ${name} échouée :`, err)
    return fallback
  }
}

function write(name, value) {
  try {
    writeFileSync(filePath(name), JSON.stringify(value, null, 2), 'utf-8')
    return true
  } catch (err) {
    console.error(`[store] écriture ${name} échouée :`, err)
    return false
  }
}

const DEFAULT_SETTINGS = {
  language: 'fr', // langue de l'interface : 'fr' | 'en'
  // Clés utilisées uniquement pour transcrire la voix (Réglages → Micro).
  apiKeys: {
    openrouter: '',
    openai: ''
  },
  voice: {
    engine: 'ship', // ship (voix livrées avec Lira Deck) | windows (voix installées sur ce PC)
    ship: defaultShipVoice,
    windowsVoice: '',
    windowsRate: 1
  },
  stt: {
    provider: 'windows', // windows (sur ce PC) | groq | openai | openrouter | custom ; vide = à choisir
    language: 'french', // nom anglais minuscule, ou '' pour détection auto
    cloudModel: '', // modèle de transcription ; vide = défaut selon le provider
    groqKey: '', // clé API Groq (Whisper turbo, rapide + niveau gratuit)
    customUrl: '', // (custom) base de l'endpoint compatible OpenAI
    customKey: '', // (custom) clé API
    device: '', // micro choisi ; vide = celui de Windows
    hold: false,
    globalKey: '', // raccourci micro, marche même en jeu — ex. 'Alt+Q'
    beeps: true // bips d'activation/désactivation du micro
  },
  foot: defaultFoot // touches lues à pied pour la posture de la silhouette, coupé par défaut
}

// Ne garde que les réglages connus de Lira Deck.
function known(settings) {
  const pick = (defaults, value) =>
    Object.fromEntries(
      Object.entries(defaults).map(([key, usual]) => [key, typeof value?.[key] === typeof usual ? value[key] : usual])
    )
  const { apiKeys, voice, stt } = DEFAULT_SETTINGS
  const spoken = pick(voice, settings.voice)
  // Avant les voix de vaisseau, le moteur enregistré était « windows » ou « edge » : proposer la nouvelle voix.
  if (!settings.voice?.ship || spoken.engine !== 'windows') spoken.engine = 'ship'
  spoken.ship = shipVoice(spoken.ship)
  return onlineStt({
    language: settings.language === 'en' ? 'en' : 'fr',
    apiKeys: pick(apiKeys, settings.apiKeys),
    voice: spoken,
    stt: pick(stt, settings.stt),
    foot: footSettings(settings.foot)
  })
}

export function getSettings() {
  return transformSecrets(known(read('settings', {})), decryptStr)
}

function store(settings) {
  const merged = known(settings)
  // Clone + chiffre les secrets uniquement pour l'écriture sur disque.
  if (!write('settings', transformSecrets(structuredClone(merged), encryptStr)))
    throw new Error('Enregistrement des réglages impossible sur ce PC.')
  return merged // renvoie le clair pour l'UI
}

export function setSettings(next) {
  return store({ ...getSettings(), ...next })
}

// Session Star Fleet, à part des réglages : ses jetons ne partent jamais vers l'interface.
const STAR_FLEET = { url: '', server: '', account: '', accessToken: '', refreshToken: '' }
const starFleetSecrets = (session, fn) => ({
  ...session,
  accessToken: fn(session.accessToken),
  refreshToken: fn(session.refreshToken)
})
export function getStarFleet() {
  return starFleetSecrets({ ...STAR_FLEET, ...read('starfleet', {}) }, decryptStr)
}
export function patchStarFleet(patch) {
  if (!write('starfleet', starFleetSecrets({ ...getStarFleet(), ...patch }, encryptStr)))
    throw new Error('Enregistrement des réglages impossible sur ce PC.')
}

// Fusionne les seules valeurs changées par un écran (voir settingsPatch.js).
export function patchSettings(patch) {
  return store(applySettingsPatch(getSettings(), patch))
}
