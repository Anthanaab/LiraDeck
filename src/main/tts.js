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

export async function synthesize(text, voice) {
  const clean = (text || '').trim()
  if (!clean) throw new Error('Texte vide.')

  const tts = new MsEdgeTTS()
  await tts.setMetadata(
    voice || 'fr-FR-DeniseNeural',
    OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3
  )
  const { audioStream } = tts.toStream(clean)

  const chunks = []
  return new Promise((resolve, reject) => {
    audioStream.on('data', (c) => chunks.push(c))
    audioStream.on('end', () => resolve(Buffer.concat(chunks)))
    audioStream.on('error', reject)
  })
}
