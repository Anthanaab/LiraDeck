import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts'

// Synthèse vocale via le service Edge TTS de Microsoft (gratuit, sans clé).
// On collecte le flux audio en un buffer MP3 renvoyé au renderer pour lecture.

let voicesCache = null

// Retire la mise en forme Markdown pour que la voix ne lise pas « astérisque »,
// « dièse », etc. On garde le texte, on enlève juste les symboles.
export function cleanForSpeech(text) {
  return (text || '')
    .replace(/```[\s\S]*?```/g, ' ') // blocs de code
    .replace(/`([^`]*)`/g, '$1') // code en ligne
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ') // images
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1') // liens -> texte seul
    .replace(/[*_~#>`|]/g, '') // marqueurs markdown (*, _, ~, #, >, `, |)
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{2,}/g, '\n')
    .trim()
}

export async function listVoices() {
  if (voicesCache) return voicesCache
  const tts = new MsEdgeTTS()
  voicesCache = await tts.getVoices()
  return voicesCache
}

// Le service peut refuser l'ouverture du WebSocket alors que la liste des voix fonctionne.
// Un refus interrompt les autres tentatives de la file, sans programmer de renvoi.
export function createSynthesizer(
  client = () => new MsEdgeTTS({ connectionTimeoutMs: 6000, synthesisTimeoutMs: 20000 }),
  now = Date.now
) {
  let blockedUntil = 0
  const refused = 'Edge TTS a refusé la connexion (403). Réessaie dans une minute.'
  return async function synthesize(text, voice) {
    const clean = (text || '').trim()
    if (!clean) throw new Error('Texte vide.')
    if (now() < blockedUntil) throw new Error(refused)
    const tts = client()
    try {
      await tts.setMetadata(voice || 'fr-FR-DeniseNeural', OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3)
      const { audioStream } = tts.toStream(clean)
      const chunks = []
      for await (const chunk of audioStream) chunks.push(chunk)
      const bytes = Buffer.concat(chunks)
      if (!bytes.length) throw Error('Aucun son')
      return bytes
    } catch (error) {
      if (/\b403\b/.test(error?.message) || error?.statusCode === 403) {
        blockedUntil = now() + 60000
        throw new Error(refused)
      }
      throw new Error('Edge TTS est indisponible. Vérifie la voix et la connexion.')
    } finally {
      tts.close()
    }
  }
}

export const synthesize = createSynthesizer()
