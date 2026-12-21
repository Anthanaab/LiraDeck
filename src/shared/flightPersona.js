// Ce catalogue ne reçoit aucune mesure. Les cinq variantes du bouclier
// sont toujours préparées ensemble, y compris si aucun vaisseau n'est connecté.
export const styles = {
  friendly: {
    name: 'Complice',
    hydrogen: 'On commence à manquer d’hydrogène. Je te conseille une escale.',
    quantum: 'Il nous reste peu de carburant quantique. On fait le plein avant le prochain saut ?',
    shield: 'Attention, le bouclier {face} faiblit !',
    gear: 'Train sorti. À toi de poser ce bel oiseau.',
    link: 'Je te retrouve ! La liaison est rétablie.'
  },
  officer: {
    name: 'Officier de bord',
    hydrogen: 'Commandant, la réserve d’hydrogène est faible.',
    quantum: 'Commandant, je recommande un ravitaillement en carburant quantique.',
    shield: 'Alerte, bouclier {face} sous le seuil de sécurité.',
    gear: 'Train d’atterrissage déployé, Commandant.',
    link: 'Télémétrie rétablie, Commandant.'
  },
  brief: {
    name: 'Concise',
    hydrogen: 'Hydrogène faible.',
    quantum: 'Réserve quantique faible.',
    shield: 'Bouclier {face} faible.',
    gear: 'Train sorti.',
    link: 'Liaison rétablie.'
  }
}

export const shieldFaces = ['avant', 'arrière', 'gauche', 'droit', 'global']
const keys = ['hydrogen', 'quantum', 'shield', 'gear', 'link']

export function personaOptions(saved) {
  const style = Object.hasOwn(styles, saved?.style) ? saved.style : 'friendly'
  const lines = Object.fromEntries(
    keys.map((key) => [
      key,
      typeof saved?.lines?.[key] === 'string' ? saved.lines[key].slice(0, 120) : styles[style][key]
    ])
  )
  const variants = Object.fromEntries(
    keys.map((key) => {
      const savedLines = saved?.variants?.[key]
      return [
        key,
        Array.isArray(savedLines)
          ? savedLines
              .filter((v) => typeof v === 'string')
              .slice(0, 5)
              .map((v) => v.slice(0, 120))
          : []
      ]
    })
  )
  return {
    usePersona: saved?.usePersona === true,
    includeLevel: saved?.includeLevel === true,
    style,
    lines,
    variants
  }
}

export function clipKey(key, face, index = 0) {
  const name = key === 'shield' ? 'shield-' + face : key
  return index ? name + '-v' + index : name
}

// Chaque type d'alerte avance indépendamment. Les essais ne touchent pas au compteur.
export function pickClip(options, positions, notice, preview) {
  const { key, face } = notice
  const index = preview ?? positions.get(key) ?? 0
  if (preview == null) positions.set(key, (index + 1) % (1 + options.variants[key].length))
  return clipKey(key, face, index)
}

export function scriptFor(options) {
  const lines = {}
  for (const key of keys) {
    const primary = options.lines[key].trim() || styles[options.style][key]
    const phrases = [primary, ...options.variants[key].map((v) => v.trim())]
    const unique = new Set(phrases.map((v) => v.normalize('NFC').toLowerCase()))
    if (unique.has('') || unique.size !== phrases.length) return null
    for (const [index, text] of phrases.entries()) {
      for (const face of key === 'shield' ? shieldFaces : ['']) {
        const line = key === 'shield' ? text.replaceAll('{face}', face) : text
        if (/[{}]/.test(line)) return null
        lines[clipKey(key, face, index)] = line
      }
    }
  }
  return lines
}
const validAudio = (url) =>
  typeof url === 'string' && /^data:audio\/(?:mp3|mpeg|wav);base64,[a-z0-9+/]+=*$/i.test(url)
export function matchingPack(pack, voice, script, clean) {
  if (!script || !pack || pack.voice !== voice || pack.clean !== clean) return false
  if (Object.keys(pack.script || {}).length !== Object.keys(script).length) return false
  return Object.entries(script).every(
    ([key, text]) => pack.script?.[key] === text && validAudio(pack.clips?.[key])
  )
}

// Uniquement à la demande depuis le bouton de préparation. Aucune synthèse en vol.
export async function makePack({ voice, script, clean, previous }, speak, signal, progress) {
  if (typeof voice !== 'string' || !voice || !script) throw Error('Préparation Edge indisponible.')
  const clips = {}
  const audio = new Map()
  // Un changement de réplique ne renvoie pas les textes déjà enregistrés.
  if (previous?.voice === voice && previous.clean === clean) {
    const requested = new Set(Object.values(script))
    for (const [key, text] of Object.entries(previous.script || {})) {
      if (requested.has(text) && validAudio(previous.clips?.[key])) audio.set(text, previous.clips[key])
    }
  }
  const total = new Set(Object.values(script)).size
  for (const [key, text] of Object.entries(script)) {
    signal.throwIfAborted()
    if (!audio.has(text)) {
      const result = await speak(text, voice)
      signal.throwIfAborted()
      if (!result?.ok || !validAudio(result.dataUrl)) {
        throw Error(
          result?.error?.includes('403')
            ? 'Edge TTS a refusé la connexion (403). Réessaie dans une minute.'
            : 'Préparation impossible. Vérifie la voix et la connexion.'
        )
      }
      audio.set(text, result.dataUrl)
      progress(audio.size, total)
    }
    clips[key] = audio.get(text)
  }
  return { voice, script, clean, clips }
}
