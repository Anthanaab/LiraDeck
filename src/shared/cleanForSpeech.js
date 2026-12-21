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
