import { useEffect, useRef, useState } from 'react'
const api = window.api.starCitizen
const value = (n, unit) =>
  Number.isFinite(n) ? Number(n.toFixed(1)).toLocaleString('fr-FR') + ' ' + unit : '—'
const points = (n) => value(n == null ? null : 100 * n, 'pts')
function elapsed(ms) {
  return [Math.floor(ms / 3600000), Math.floor(ms / 60000) % 60, Math.floor(ms / 1000) % 60]
    .map((n) => String(n).padStart(2, '0'))
    .join(':')
}
function ShieldPlot({ flight }) {
  let path = '',
    gap = true
  for (const s of flight.samples) {
    if (s.shield === null) {
      gap = true
      continue
    }
    const x = (s.at / Math.max(1, flight.duration)) * 600,
      y = 100 - s.shield
    path += (gap || s.gap ? 'M' : 'L') + x + ' ' + y + 'h.1'
    gap = false
  }
  return (
    <div>
      <div className="flex items-center justify-between text-xs text-lira-muted">
        <span>Bouclier global · 0 à 100 %</span>
        <span>{elapsed(flight.duration)}</span>
      </div>
      {path ? (
        <svg
          viewBox="0 -3 600 106"
          preserveAspectRatio="none"
          role="img"
          aria-label="Évolution du bouclier global"
          className="mt-1 h-24 w-full rounded-lg bg-lira-bg"
        >
          <path stroke="currentColor" opacity=".17" d="M0 0H600 M0 50H600 M0 100H600" />
          <path
            d={path}
            fill="none"
            stroke="currentColor"
            className="text-lira-accent"
            vectorEffect="non-scaling-stroke"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      ) : (
        <p>Aucune mesure globale</p>
      )}
    </div>
  )
}
export function FlightJournal({ data }) {
  const [state, set] = useState(null),
    [selected, select] = useState(null),
    [opened, toggle] = useState(false)
  const [confirm, ask] = useState(false)
  const serial = useRef(0)
  async function refresh(command) {
    const token = ++serial.current
    const next = await api.flightLog(command).catch(() => null)
    if (token === serial.current) set(next)
  }
  useEffect(() => {
    if (!api.flightLog) return
    refresh()
    const timer = opened && setInterval(() => refresh(), 2000)
    return () => {
      ++serial.current
      clearInterval(timer)
    }
  }, [opened])
  if (!state) return null
  const { limit, flights, active, enabled, error } = state
  const chosen = flights.find((item) => item.start === selected) ?? flights[0]
  const a = data.approach
  return (
    <div className="module space-y-3 text-sm">
      <div className="flex flex-wrap gap-3 justify-between items-center">
        <h2 className="font-semibold text-base">Approche</h2>
        <span className={a?.rapid || a?.near ? 'text-amber-300' : 'text-lira-accent'}>
          {data.simulation ? 'Simulation · ' : ''}
          {a?.label ?? 'En attente'}
          {a?.near ? ' · Terrain proche' : ''}
        </span>
      </div>
      <div className="flex gap-x-6 flex-wrap tabular-nums">
        <span>
          Radar <b>{value(a?.radar, 'm')}</b>
        </span>
        <span>
          Altitude mer <b>{value(data.altitude, 'm')}</b>
        </span>
        <span>
          Vitesse verticale <b>{value(data.verticalSpeed, 'm/s')}</b>
        </span>
        <span>
          Train <b>{a?.gear ?? '—'}</b>
        </span>
      </div>
      <label className="flex flex-wrap items-center gap-3">
        Descente rapide au-delà de
        <select
          className="input !w-auto"
          value={limit}
          onChange={(e) => refresh({ limit: Number(e.target.value) })}
        >
          {Array.from({ length: 20 }, (_, i) => (
            <option key={i} value={i + 1}>
              {i + 1} m/s
            </option>
          ))}
        </select>
        <span className="text-lira-muted text-xs">
          Le radar mesure le terrain sous le vaisseau. Une plateforme peut être plus haute.
        </span>
      </label>
      <details
        onToggle={(e) => toggle(e.currentTarget.open)}
        className="pt-3 border-t border-lira-border space-y-3"
      >
        <summary className="cursor-pointer font-semibold">
          Boîte noire · {enabled ? 'Activée' : 'Désactivée'}
        </summary>
        <label className="block">
          <input type="checkbox" checked={enabled} onChange={(e) => refresh({ enabled: e.target.checked })} />{' '}
          Conserver mes 20 derniers vols sur ce PC
        </label>
        <p className="text-xs text-lira-muted">
          Jeu local uniquement. Les coupures interrompent les courbes. Consommation et dégâts en points de
          pourcentage cumulés, hors pleins et réparations.
        </p>
        {error && <p role="alert">{error}</p>}
        {chosen ? (
          <>
            <div className="flex items-center gap-3 flex-wrap">
              <select
                className="input !w-auto max-w-full"
                aria-label="Vol archivé"
                value={chosen.start}
                onChange={(e) => select(Number(e.target.value))}
              >
                {flights.map((f, i) => (
                  <option key={f.start} value={f.start}>
                    {new Date(f.start).toLocaleString('fr-FR')} · {f.model || 'Vaisseau'}
                    {i === 0 && active ? ' · En cours' : ''}
                  </option>
                ))}
              </select>
              <button className="persona-btn" onClick={() => ask(!confirm)}>
                {confirm ? 'Annuler' : 'Effacer les vols'}
              </button>
              {confirm && (
                <button
                  className="persona-btn"
                  onClick={() => {
                    ask(false)
                    refresh('clear')
                  }}
                >
                  Confirmer la suppression
                </button>
              )}
            </div>
            <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
              {[
                ['Pic de vitesse', value(chosen.maxSpeed, 'm/s')],
                ['Hydrogène', points(chosen.hydrogen)],
                ['Quantique', points(chosen.quantum)],
                ['Dégâts', points(chosen.damage)]
              ].map(([label, v]) => (
                <div key={label} className="rounded-lg bg-lira-bg p-3">
                  <span className="block text-xs text-lira-muted">{label}</span>
                  <b className="text-lg tabular-nums">{v}</b>
                </div>
              ))}
            </div>
            <ShieldPlot flight={chosen} />
            <div className="max-h-44 overflow-auto">
              {chosen.events.length === 0
                ? 'Aucune alerte'
                : chosen.events
                    .slice()
                    .reverse()
                    .map(({ at, label }, i) => (
                      <div key={i}>
                        <time className="text-lira-accent font-mono mr-3">{elapsed(at)}</time>
                        {label}
                      </div>
                    ))}
            </div>
          </>
        ) : (
          <p>Aucun vol enregistré</p>
        )}
      </details>
    </div>
  )
}
