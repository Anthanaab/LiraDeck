import { useEffect, useState } from 'react'

function Gauge({ label, value, color }) {
  const percent = value == null ? null : Math.round(value * 100)
  return (
    <div className="rounded-2xl border border-lira-border bg-lira-panel p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <span>{label}</span>
        <strong className="text-2xl tabular-nums">{percent == null ? '—' : percent + ' %'}</strong>
      </div>
      {percent == null ? (
        <div className="h-3 border-y border-dashed border-lira-muted" aria-label="Indisponible" />
      ) : (
        <div
          role="meter"
          aria-label={label}
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
          className="h-3 overflow-hidden rounded bg-lira-border"
        >
          <div className={'h-full ' + color} style={{ width: percent + '%' }} />
        </div>
      )}
    </div>
  )
}

const api = window.api.starCitizen
const btn = 'persona-btn disabled:opacity-40 aria-pressed:text-lira-accent'
const modes = ['En vol', 'Réservoirs vides', 'Sans réservoir quantique', 'À pied', 'Figer le flux']

export default function Fuel() {
  const [data, setData] = useState({ status: 'Déconnecté' })
  const [code, setCode] = useState(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let alive = true
    async function read() {
      const current = await api.snapshot()
      if (alive && current) setData(current)
    }
    api.usbCode().then(setCode)
    read()
    const timer = setInterval(read, 200)
    return () => {
      alive = false
      clearInterval(timer)
    }
  }, [])

  async function connect(event) {
    event.preventDefault()
    const input = event.currentTarget.elements.phrase
    const request = api.start(input.value)
    input.value = ''
    await request
  }

  async function toggleUsb() {
    if (code) {
      await api.usbStop()
      setCode(null)
    } else {
      const next = await api.usbStart()
      setFailed(!next)
      setCode(next)
    }
  }

  return (
    <section className="mx-auto h-full max-w-4xl space-y-5 overflow-auto p-7 text-lira-text">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs uppercase tracking-widest text-lira-accent">Télémétrie · Lecture seule</div>
          <h1 className="mt-1 text-2xl font-semibold">Lira Star Citizen</h1>
        </div>
        <button
          className="rounded-lg bg-lira-accent px-4 py-2 font-semibold text-lira-bg"
          onClick={api.openPanel}
        >
          Ouvrir le cockpit ↗
        </button>
      </div>
      <div className="space-y-3 rounded-xl border border-lira-border p-4 text-sm">
        <p>
          Dans les options du jeu, sélectionne <b>Local Only</b> et active <b>Game Telemetry</b>. Laisse les
          actions désactivées.
        </p>
        <form onSubmit={connect} autoComplete="off" className="flex flex-wrap items-center gap-2">
          <input
            type="password"
            className="input min-w-48 flex-1"
            name="phrase"
            aria-label="Phrase de télémétrie"
            placeholder="Game Telemetry Passphrase"
            maxLength={128}
            required
            autoComplete="off"
          />
          <button className={btn} type="submit">
            Connecter au jeu
          </button>
          <button className={btn} type="button" disabled={!data.active} onClick={api.disconnect}>
            Déconnecter
          </button>
        </form>
        <p className="text-xs text-slate-400">
          Phrase en mémoire uniquement · 127.0.0.1:2942 · Le flux reste actif en changeant d’onglet.
        </p>
      </div>
      <div role="status" className="flex items-center gap-3 text-sm">
        <span className={data.simulation ? 'text-amber-400' : 'text-lira-accent'}>
          {data.simulation ? 'SIMULATION' : 'JEU LOCAL'}
        </span>
        {data.status}
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <Gauge label="Hydrogène" value={data.hydrogen} color="bg-lira-accent" />
        <Gauge label="Carburant quantique" value={data.quantum} color="bg-lira-accent2" />
      </div>
      <p className="text-sm text-slate-400">
        Ouvre le cockpit pour ajouter la vitesse, le cap, l’altitude et la réserve de boost. Un tiret indique
        une valeur indisponible.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-2 text-sm">Simulation</span>
        {modes.map((name) => (
          <button
            key={name}
            className={btn}
            aria-pressed={data.mode === name}
            disabled={(!data.simulation && data.active) || (!data.simulation && name === 'Figer le flux')}
            onClick={() => api.simulate(name)}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="space-y-3 rounded-xl border border-lira-border p-4 text-sm">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-semibold">Tablette Android · USB</h2>
          <button className={btn} onClick={toggleUsb}>
            {code ? 'Couper le partage' : 'Activer le partage USB'}
          </button>
        </div>
        <p className="text-slate-400">
          Partage uniquement les six mesures et l’état du flux avec un appareil connecté en local. Aucun accès
          Wi-Fi.
        </p>
        {code && (
          <>
            <p>Redirige le port USB avec Android Platform Tools sur le PC.</p>
            <code className="block select-text text-lira-accent">adb reverse tcp:2943 tcp:2943</code>
            <p>
              Sur la tablette, ouvre <b>http://127.0.0.1:2943</b> et saisis le code temporaire{' '}
              <strong className="select-text font-mono tracking-widest text-lira-accent">{code}</strong>.
            </p>
          </>
        )}
        {failed && <p role="alert">Partage impossible. Vérifie que le port local 2943 est libre.</p>}
      </div>
    </section>
  )
}
