import { useEffect, useState } from 'react'

export function FlightScenes() {
  const [name, setName] = useState('')
  const [state, set] = useState({ items: [] })
  const [remove, ask] = useState('')
  const [busy, wait] = useState(false)
  async function run(op, name) {
    wait(true)
    try {
      const data = await window.api.starCitizen.scene({ op, name })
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
    run('list')
  }, [])
  return (
    <section className="module space-y-3">
      <h2 className="font-semibold">Dispositions du simulateur</h2>
      <p className="text-sm text-slate-400">
        Place tes fenêtres et nomme chaque écran réseau connecté au cockpit. Enregistre les positions, le HUD,
        les rôles, les profils et les pages. Le rappel utilise la dernière version de chaque profil et laisse
        les autres fenêtres ouvertes.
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
            </div>
          </div>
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
