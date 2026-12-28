import { approach } from '../../renderer/public/deck/approach.js'
import { warnings } from '../../renderer/public/deck/systems.js'
import { readFileSync, writeFileSync, renameSync } from 'node:fs'

// Rien n'est écrit tant que le pilote n'a pas choisi d'enregistrer.
// Les trames, commandes, noms personnalisés et identifiants réseau restent exclus.
export function flightLog(path, clock = Date.now) {
  let enabled = false,
    limit = 5,
    flights = [],
    current,
    previous,
    flags = [],
    error = '',
    timer
  try {
    const saved = JSON.parse(readFileSync(path, 'utf8'))
    if (
      !Array.isArray(saved.flights) ||
      !saved.flights.every(
        (f) =>
          typeof f?.model === 'string' &&
          Number.isFinite(f.start) &&
          Number.isFinite(f.duration) &&
          Array.isArray(f.samples) &&
          f.samples.length <= 360 &&
          f.samples.every(
            (s) => Number.isFinite(s?.at) && (s.shield === null || Number.isFinite(s.shield))
          ) &&
          Array.isArray(f.events) &&
          f.events.length <= 160 &&
          f.events.every((e) => Number.isFinite(e?.at) && typeof e.label === 'string')
      )
    )
      throw Error('Format')
    flights = saved.flights.slice(0, 20)
    enabled = saved.enabled === true
    if (Number.isInteger(saved.limit) && saved.limit >= 1 && saved.limit <= 20) limit = saved.limit
  } catch (e) {
    if (e.code !== 'ENOENT') error = 'Journal local illisible.'
  }
  function save() {
    clearTimeout(timer)
    timer = null
    try {
      writeFileSync(path + '.new', JSON.stringify({ enabled, limit, flights }), { mode: 0o600 })
      renameSync(path + '.new', path)
      error = ''
    } catch {
      error = 'Sauvegarde locale impossible.'
    }
  }
  function event(at, label) {
    current.events.push({ at, label })
    if (current.events.length > 160) current.events.shift()
  }
  function gap() {
    if (previous && current) event(current.duration, 'Signal interrompu')
    previous = null
    flags = []
  }
  function end() {
    if (!current) return
    current = null
    previous = null
    flags = []
    save()
  }
  function sample(d) {
    if (!enabled) return
    const model = typeof d.model === 'string' ? d.model.slice(0, 72) : ''
    if (current && model !== current.model) end()
    if (!current) {
      current = {
        start: clock(),
        model,
        duration: 0,
        maxSpeed: null,
        hydrogen: null,
        quantum: null,
        damage: null,
        events: [],
        samples: []
      }
      flights.unshift(current)
      flights.length = Math.min(20, flights.length)
    }
    const at = (current.duration = Math.max(current.duration, clock() - current.start))
    if (previous && d.received - previous.received >= 2000) gap()
    if (!previous && current.samples.length) event(at, 'Signal rétabli')
    if (Number.isFinite(d.speed)) current.maxSpeed = Math.max(current.maxSpeed ?? 0, d.speed)
    if (previous) {
      for (const [field, key] of [
        ['hydrogen', 'hydrogen'],
        ['quantum', 'quantum'],
        ['health', 'damage']
      ]) {
        if (!Number.isFinite(previous[field]) || !Number.isFinite(d[field])) continue
        const delta = previous[field] - d[field]
        current[key] = (current[key] ?? 0) + Math.max(0, delta)
        if (key === 'damage' && delta > 0) {
          const last = current.events.at(-1)
          const label = 'Coque · ' + Math.round(100 * d.health) + ' %'
          if (last?.label.startsWith('Coque ·') && at - last.at < 2000) Object.assign(last, { at, label })
          else event(at, label)
        }
      }
    }
    const next = warnings(d)
    // Un véhicule de surface roule toujours près du terrain.
    const landing = d.surface ? null : approach(d, limit)
    if (landing?.near) next.push('Terrain proche')
    if (landing?.rapid) next.push('Descente rapide')
    if (previous?.landed === false && d.landed === true) event(at, 'Posé')

    for (const flag of next) if (!flags.includes(flag)) event(at, 'Alerte · ' + flag)
    flags = next
    const level = d.shield ?? (d.faceCount === 1 ? d.faces?.[0] : null)
    const shield = Number.isFinite(level) ? Math.round(level * 100) : null
    const metrics = { shield, speed: d.speed, altitude: d.altitude }
    for (const [key, field] of [
      ['hydrogen', 'hydrogen'],
      ['quantum', 'quantum'],
      ['damage', 'health']
    ]) {
      metrics[key] = Number.isFinite(d[field]) ? (current[key] ?? 0) * 100 : null
    }
    const keys = Object.keys(metrics)
    for (const key of keys) if (!Number.isFinite(metrics[key])) metrics[key] = null
    const last = current.samples.at(-1)
    if (
      !last ||
      !previous ||
      at - last.at >= 2000 ||
      Math.abs(shield - last.shield) >= 5 ||
      keys.some((k) => (metrics[k] === null) !== (last[k] === null))
    ) {
      current.samples.push({ at, ...metrics, gap: !previous })
      if (current.samples.length > 360) {
        // Conserver toute interruption de courbe lors de la réduction des anciens points.
        current.samples = current.samples.filter((v, i, samples) => {
          if (i % 2 === 0 || i > 238) return true
          const following = samples[i + 1]
          if (v.gap) following.gap = true
          const breaks = new Set([
            ...(following.breaks ?? []),
            ...(v.breaks ?? []),
            ...keys.filter((k) => v[k] === null)
          ])
          if (breaks.size) following.breaks = [...breaks]
          return false
        })
      }
    }
    previous = d
    if (!timer) {
      timer = setTimeout(save, 15000)
      timer.unref?.()
    }
  }
  function manage(change) {
    if (change === 'clear') {
      current = previous = null
      flags = []
      flights = []
      save()
    } else if (typeof change?.enabled === 'boolean') {
      enabled = change.enabled
      if (!enabled) end()
      save()
    } else if (Number.isInteger(change?.limit) && change.limit >= 1 && change.limit <= 20) {
      limit = change.limit
      save()
    }
    return { enabled, limit, error, active: !!current, flights }
  }
  return {
    get limit() {
      return limit
    },
    sample,
    gap,
    end,
    manage
  }
}
