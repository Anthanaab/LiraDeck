// Modifications d'un écran de réglages, réduites aux seules valeurs changées.
// Un écran ouvert depuis longtemps n'écrase donc pas ce qui a changé ailleurs,
// comme un jeton Spotify renouvelé pendant ce temps.

const plain = (value) => !!value && typeof value === 'object' && !Array.isArray(value)
const unsafe = (key) => key === '__proto__' || key === 'constructor' || key === 'prototype'

// Les listes sont remplacées en entier. Renvoie null si rien n'a changé.
export function settingsDiff(before, after) {
  const patch = {}
  for (const key of Object.keys(after)) {
    if (after[key] === before?.[key] || after[key] === undefined) continue
    if (plain(after[key]) && plain(before?.[key])) {
      const nested = settingsDiff(before[key], after[key])
      if (nested) patch[key] = nested
    } else if (JSON.stringify(after[key]) !== JSON.stringify(before?.[key])) patch[key] = after[key]
  }
  return Object.keys(patch).length ? patch : null
}

export function applySettingsPatch(settings, patch) {
  const next = { ...settings }
  for (const key of Object.keys(patch)) {
    if (unsafe(key)) continue
    next[key] =
      plain(patch[key]) && plain(settings?.[key])
        ? applySettingsPatch(settings[key], patch[key])
        : patch[key]
  }
  return next
}
