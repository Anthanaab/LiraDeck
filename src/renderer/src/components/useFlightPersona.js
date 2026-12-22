import { useState, useEffect, useMemo } from 'react'
import { personaOptions, scriptFor, styles } from '../../../shared/flightPersona.js'
import { forgetOldClips } from '../lib/flightAudio.js'
import { personaVoice } from '../lib/copilot.js'
import { makeT } from '../lib/i18n.js'

// Les répliques livrées suivent la langue. Celles du joueur restent intactes.
function localized(t, options) {
  const lines = Object.entries(options.lines).map(([key, line]) => {
    const standard = styles[options.style][key]
    return [key, !line.trim() || line === standard ? t(standard) : line]
  })
  return { ...options, lines: Object.fromEntries(lines) }
}

function load(key) {
  try {
    return personaOptions(JSON.parse(localStorage.getItem(key)))
  } catch {
    return personaOptions()
  }
}

export function useFlightPersona(settings) {
  const persona = settings?.personas?.find((p) => p.id === settings.activePersonaId)
  const id = persona?.id
  const voice = useMemo(() => (id ? personaVoice(settings) : null), [id, settings])
  const key = 'lira-flight-persona-v1-' + id
  const saved = useMemo(() => load(key), [key])
  const [draft, setDraft] = useState(null)
  const options = draft?.key === key ? draft.options : saved
  const language = settings?.language
  const t = useMemo(() => makeT(language), [language])
  const script = useMemo(() => scriptFor(localized(t, options), t), [t, options])
  const [notice, show] = useState('')
  useEffect(forgetOldClips, [])

  function update(patch) {
    const value = { ...options, ...patch }
    show('')
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      show(t('Stockage indisponible. Réglage temporaire.'))
    }
    setDraft({ key, options: value })
  }
  return { persona, voice, options, update, script, notice }
}
