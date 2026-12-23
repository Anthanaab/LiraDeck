// Répliques livrées avec l’ancien profil « Lira », retiré des annonces. Elles servent
// seulement à reconnaître les textes que le joueur avait écrits lui-même.
const shipped = new Set([
  'Nos boucliers reprennent des forces.',
  'On commence à manquer d’hydrogène. Je te conseille une escale.',
  'Il nous reste peu de carburant quantique. On fait le plein avant le prochain saut ?',
  'Attention, le bouclier {face} faiblit !',
  'Train sorti. À toi de poser ce bel oiseau.',
  'Je te retrouve ! La liaison est rétablie.',
  'Commandant, recharge des boucliers engagée.',
  'Commandant, la réserve d’hydrogène est faible.',
  'Commandant, je recommande un ravitaillement en carburant quantique.',
  'Alerte, bouclier {face} sous le seuil de sécurité.',
  'Train d’atterrissage déployé, Commandant.',
  'Télémétrie rétablie, Commandant.',
  'Notre réserve d’hydrogène baisse. Prévoyons une escale.',
  'Pensons au carburant quantique avant le prochain saut.',
  'Le bouclier {face} est faible.',
  'Les boucliers se rechargent.',
  'Le train est sorti. Approche en douceur.',
  'Nous avons retrouvé la liaison.',
  'Hydrogène sous le seuil de réserve.',
  'Carburant quantique sous le seuil de réserve.',
  'Bouclier {face}. Seuil bas atteint.',
  'Charge globale des boucliers en hausse.',
  'Train déployé. Position confirmée.',
  'Flux de télémétrie rétabli.',
  'Boucliers en recharge.',
  'Hydrogène faible.',
  'Réserve quantique faible.',
  'Bouclier {face} faible.',
  'Train sorti.',
  'Liaison rétablie.'
])

// Reprend ces textes dans les annonces restées d’origine. Le reste ne change pas.
export function keepOwnLines(values, defaults, saved) {
  if (saved?.usePersona !== true) return values
  const next = { ...values }
  for (const [key, line] of Object.entries(saved.lines ?? {})) {
    if (typeof line !== 'string' || !line.trim() || shipped.has(line)) continue
    if (Object.hasOwn(defaults, key) && next[key]?.text === defaults[key].text)
      next[key] = { ...next[key], text: line.slice(0, 120) }
  }
  return next
}
