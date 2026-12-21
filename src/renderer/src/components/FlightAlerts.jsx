import { useEffect, useState } from 'react'
import { alertTypes, alertSettings, flightAlerts } from '../../../shared/flightAlerts.js'
import { localVoice, speaking } from '../lib/speech.js'
import { micBusy } from '../lib/mic.js'
const store = 'lira-flight-alerts-v1'
function read() {
  try {
    return alertSettings(JSON.parse(localStorage.getItem(store)))
  } catch {
    return alertSettings()
  }
}

// Une seule sortie dans la fenêtre principale, même avec plusieurs cockpits.
export function useFlightAlerts() {
  const [values, set] = useState(read)
  const [status, show] = useState('')
  const [engine] = useState(() => ({ process: flightAlerts(), serial: 0, current: null }))
  function cancel() {
    engine.serial++
    if (engine.current) {
      engine.current = null
      window.speechSynthesis?.cancel()
    }
  }
  async function say(text, test = false) {
    if (engine.current || micBusy() || speaking() || window.speechSynthesis?.speaking) {
      if (test) show('Micro ou voix occupé. Réessaie après la prise.')
      return
    }
    engine.manual = test
    const id = ++engine.serial
    try {
      const voice = await localVoice('fr-FR')
      if (id !== engine.serial || micBusy() || speaking()) return
      if (!voice) return show('Aucune voix française locale disponible sur ce PC.')
      const line = new SpeechSynthesisUtterance(text)
      line.voice = voice
      line.lang = voice.lang
      line.onend = line.onerror = (event) => {
        if (engine.current !== line) return
        engine.current = null
        show(event?.type === 'error' ? 'Lecture locale impossible.' : 'Voix locale · ' + voice.name)
      }
      engine.current = line
      window.speechSynthesis.speak(line)
    } catch {
      engine.current = null
      show('Lecture locale indisponible.')
    }
  }
  useEffect(() => {
    window.addEventListener('lira-mic-start', cancel)
    return () => {
      window.removeEventListener('lira-mic-start', cancel)
      cancel()
    }
  }, [])
  useEffect(() => {
    if (!values.enabled) {
      cancel()
      engine.process = flightAlerts()
      return
    }
    let disposed = false,
      timer
    async function tick() {
      try {
        const data = await window.api.starCitizen.instruments()
        if (disposed || !data) return
        const line = engine.process(data, values, performance.now())
        if (data.status !== 'Flux actif' || data.simulation) {
          if (!engine.manual) cancel()
        } else if (line) void say(line)
      } catch {
        if (!disposed) cancel()
      } finally {
        if (!disposed) timer = setTimeout(tick, 400)
      }
    }
    tick()
    return () => {
      disposed = true
      clearTimeout(timer)
      cancel()
    }
  }, [values])
  return {
    values,
    status,
    change(next) {
      try {
        localStorage.setItem(store, JSON.stringify(next))
        show('')
      } catch {
        show('Stockage indisponible · choix temporaire')
      }
      set(next)
    },
    test: () =>
      say(
        (values.hydrogen.text.trim() || alertTypes.hydrogen[1]).replaceAll(
          '{niveau}',
          String(values.hydrogen.limit)
        ),
        true
      )
  }
}

export function FlightAlerts({ alerts: { values, change, status, test } }) {
  return (
    <details className="module space-y-3 text-sm flight-announcements">
      <summary className="cursor-pointer font-semibold">
        Annonces de vol · {values.enabled ? 'Activées' : 'Désactivées'}
      </summary>
      <p className="text-slate-300">
        Voix française installée sur ce PC. Les annonces restent locales et se taisent pendant la prise micro.
        Aucun envoi au jeu.
      </p>
      <div className="flex flex-wrap gap-3 items-center">
        <label>
          <input
            type="checkbox"
            checked={values.enabled}
            onChange={(e) => change({ ...values, enabled: e.target.checked })}
          />{' '}
          Activer les annonces de vol
        </label>
        <button className="persona-btn" onClick={test}>
          Essayer la voix locale
        </button>
        <span role="status">{status}</span>
      </div>
      {Object.entries(alertTypes).map(([key, [name, sample, limit]]) => {
        const row = values[key]
        const edit = (patch) => change({ ...values, [key]: { ...row, ...patch } })
        return (
          <div key={key} className="flex flex-wrap gap-2 items-center">
            <label className="w-48">
              <input type="checkbox" checked={row.on} onChange={(e) => edit({ on: e.target.checked })} />{' '}
              {name}
            </label>
            {limit && (
              <label className="flex items-center gap-1">
                <input
                  aria-label={'Seuil · ' + name}
                  type="range"
                  min="1"
                  max="95"
                  value={row.limit}
                  onChange={(e) => edit({ limit: Number(e.target.value) })}
                />
                <span className="w-12">{row.limit} %</span>
              </label>
            )}
            <input
              aria-label={'Annonce · ' + name}
              className="input min-w-48 flex-1"
              maxLength={120}
              value={row.text}
              placeholder={sample}
              onChange={(e) => edit({ text: e.target.value })}
            />
          </div>
        )
      })}
      <p className="text-xs text-slate-400">
        Utilise {'{niveau}'} pour le pourcentage et {'{face}'} pour le côté du bouclier. Un seuil se réarme
        après une remontée de 5 points. Délai minimal de 30 secondes entre deux alertes identiques.
      </p>
      <button className="persona-btn" onClick={() => change({ ...alertSettings(), enabled: values.enabled })}>
        Rétablir les annonces par défaut
      </button>
    </details>
  )
}
