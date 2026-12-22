import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { cleanForSpeech } from '../shared/cleanForSpeech.js'
import { shipClips, shipVoice } from '../shared/shipVoice.js'

// Voix livrées avec l'application : des extraits MP3 enregistrés d'avance, mis bout à bout.
// Aucun appel réseau et aucun calcul de voix sur ce PC.
export function shipReader(folder) {
  const banks = new Map()
  function bank(voice, language) {
    const name = shipVoice(voice) + '-' + (language === 'en' ? 'en' : 'fr')
    if (!banks.has(name))
      banks.set(name, {
        index: new Map(Object.entries(JSON.parse(readFileSync(join(folder, name + '.json'), 'utf8')))),
        sound: readFileSync(join(folder, name + '.mp3s'))
      })
    return banks.get(name)
  }
  // Renvoie null si une des lignes contient un texte qui n'est pas enregistré.
  return function read(lines, voice, language) {
    const { index, sound } = bank(voice, language)
    const clips = lines.map((line) => shipClips(cleanForSpeech(line), (id) => index.has(id)))
    if (!clips.length || !clips.every(Boolean)) return null
    return Buffer.concat(
      clips.flat().map((id) => {
        const [start, length] = index.get(id)
        return sound.subarray(start, start + length)
      })
    )
  }
}
