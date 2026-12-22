// Services de transcription en ligne. Lira ne transcrit plus la voix sur ce PC.
export const sttServices = {
  groq: 'Groq',
  openai: 'OpenAI',
  openrouter: 'OpenRouter',
  custom: 'ton serveur personnalisé'
}

export const micReady = (stt) => Object.hasOwn(sttServices, stt?.provider || '')

// Retire les réglages de l’ancien Whisper local (jusqu’à la 0.1.67). Aucun service
// n’est choisi à la place du joueur : sa voix partirait en ligne sans son accord.
// `sttNotice` affiche alors un bandeau, jusqu’à son choix ou son refus.
export function onlineStt(settings) {
  const { sttPrefetched, ...rest } = settings
  const { model, acceleration, ...stt } = settings.stt || {}
  if (micReady(stt)) return { ...rest, stt }
  const wasLocal = stt.provider === 'local' || !!model
  return { ...rest, stt: { ...stt, provider: '' }, sttNotice: wasLocal || !!rest.sttNotice }
}
