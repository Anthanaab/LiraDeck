import { rigLibrary } from '../lib/rigs.js'
import { useEffect, useState, useRef } from 'react'

export function FlightScenes({ data }) {
  const model = data.status === 'Flux actif' && !data.simulation ? data.model : null
  const deck = useRef(null)
  const [name, setName] = useState('')
  const [state, set] = useState({ items: [] })
  const [remove, ask] = useState('')
  const [busy, wait] = useState(false)
  async function run(op, name) {
    wait(true)
    try {
      const views = op === 'save' ? deck.current?.captureViews() : undefined
      const data = await window.api.starCitizen.scene({ op, name, model, views })
      set(data)
      if (op === 'save' && data.items.some((item) => item.name === name.trim())) setName('')
      ask('')
    } catch {
      set((s) => ({ ...s, message: 'Disposition indisponible.' }))
    } finally {
      wait(false)
    }
  }
  useEffect(() => {
    rigLibrary.then((module) => (deck.current = module))
    run('list')
    const refresh = ({ detail }) =>
      window.api.starCitizen
        .scene({ op: 'list' })
        .then((data) => set({ ...data, message: detail.message || '' }))
    window.addEventListener('lira-rig', refresh)
    window.addEventListener('lira-rigs-changed', refresh)
    return () => {
      window.removeEventListener('lira-rig', refresh)
      window.removeEventListener('lira-rigs-changed', refresh)
    }
  }, [])
  return (
    <section className="module space-y-3">
      <h2 className="font-semibold">Dispositions du simulateur</h2>
      <p className="text-sm text-slate-400">
        Place tes fenêtres et nomme chaque écran réseau connecté au cockpit. Enregistre les positions, le HUD,
        les rôles, les profils et les pages. Le rappel utilise la dernière version de chaque profil et laisse
        les autres fenêtres ouvertes. En jeu, associe une disposition au modèle détecté pour la rappeler à
        chaque changement de vaisseau. Ce choix est prioritaire sur les profils individuels.
      </p>
      <div className="flex flex-wrap gap-2">
        <input
          className="persona-btn flex-1"
          placeholder="Ex. Mustang · double écran"
          aria-label="Nom de la disposition"
          maxLength={48}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button
          className="persona-btn"
          data-sc-scene="save"
          disabled={busy || !name.trim()}
          onClick={() => run('save', name)}
        >
          Enregistrer les écrans
        </button>
      </div>
      {state.items.map((item) => (
        <div key={item.name} className="flex flex-wrap items-center gap-2">
          <div className="flex-1">
            <b>{item.name}</b>{' '}
            <div className="text-sm text-slate-400">
              {'PC × ' + item.local + ' · Réseau × ' + item.remote}
              {item.model && <b className="block text-lira-accent">Automatique · {item.model}</b>}
            </div>
          </div>
          {item.model ? (
            <button
              className="persona-btn"
              disabled={busy}
              data-sc-scene="unlink"
              onClick={() => run('unlink', item.name)}
            >
              Dissocier
            </button>
          ) : (
            model && (
              <button
                className="persona-btn"
                disabled={busy}
                data-sc-scene="link"
                onClick={() => run('link', item.name)}
              >
                {state.items.some((s) => s.model === model) ? 'Remplacer le rappel de ' : 'Associer à '}
                {model}
              </button>
            )
          )}
          <button
            className="persona-btn"
            data-sc-scene="restore"
            disabled={busy}
            onClick={() => run('restore', item.name)}
          >
            Rappeler
          </button>
          {remove === item.name ? (
            <>
              <button
                className="persona-btn"
                data-sc-scene="remove"
                disabled={busy}
                onClick={() => run('remove', item.name)}
              >
                Confirmer la suppression
              </button>
              <button className="persona-btn" onClick={() => ask('')}>
                Annuler
              </button>
            </>
          ) : (
            <button className="persona-btn" onClick={() => ask(item.name)}>
              Retirer
            </button>
          )}
        </div>
      ))}
      <p className="text-xs text-slate-400">
        Le rappel verrouille les commandes réseau. Seuls les écrans déjà connectés et approuvés peuvent
        reprendre leur disposition. Le partage reste sous ton contrôle.
      </p>
      {state.message && (
        <p role="status" className="text-sm text-lira-accent">
          {state.message}
        </p>
      )}
    </section>
  )
}
