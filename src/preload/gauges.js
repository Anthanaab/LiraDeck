// Surface hors écran. Aucune capture du bureau, de la fenêtre ou du jeu.
const instruments = [
  ['hydrogen', 'Hydrogène', '%', '#54e3ff'],
  ['quantum', 'Quantique', '%', '#ffc273'],
  ['boost', 'Boost', '%', '#70efbb'],
  ['speed', 'Vitesse', 'm/s', '#54e3ff'],
  ['heading', 'Cap', '°', '#ffc273'],
  ['altitude', 'Altitude', 'm', '#70efbb']
]
// La page de Lira indique la langue choisie. Les jauges sont dessinées sans DOM.
const english = {
  Hydrogène: 'Hydrogen',
  Quantique: 'Quantum',
  Vitesse: 'Speed',
  Cap: 'Heading',
  'LIRA   /   INSTRUMENTS DE VOL': 'LIRA   /   FLIGHT INSTRUMENTS',
  'LECTURE SEULE': 'READ-ONLY'
}
const say = (text) => (document.documentElement.lang === 'en' && english[text]) || text
// Seule la longueur des arcs est interpolée. Les chiffres restent instantanés.
export function arcFilter() {
  const values = new Map()
  return (key, target, time, reset = false) => {
    const last = values.get(key)
    if (!Number.isFinite(target)) {
      values.delete(key)
      return null
    }
    const elapsed = time - last?.time
    const snap =
      reset ||
      !last ||
      elapsed > 500 ||
      target === 0 ||
      (key === 'heading' && Math.abs(last.value - target) > 0.5)
    const value = snap ? target : target + (last.value - target) * Math.exp(-elapsed / 120)
    values.set(key, { value, time })
    return value
  }
}
const filter = arcFilter()
let canvas
export function drawGauges(data) {
  if (!canvas) {
    canvas = document.createElement('canvas')
    canvas.width = 1280
    canvas.height = 720
  }
  const time = performance.now()
  const reset = data.reset || matchMedia('(prefers-reduced-motion: reduce)').matches
  const c = canvas.getContext('2d', { alpha: false })
  c.fillStyle = '#06101b'
  c.fillRect(0, 0, 1280, 720)
  c.textAlign = 'left'
  c.fillStyle = '#e5faff'
  c.font = 'bold 26px sans-serif'
  c.fillText(say('LIRA   /   INSTRUMENTS DE VOL'), 36, 50)
  c.textAlign = 'right'
  c.fillStyle = data.simulation ? '#ffc273' : '#70efbb'
  c.fillText(data.simulation ? 'SIMULATION' : say('LECTURE SEULE'), 1244, 50)
  c.textAlign = 'center'
  instruments.forEach(([id, label, unit, color], i) => {
    const x = 228 + 412 * (i % 3),
      y = 246 + 314 * Math.floor(i / 3)
    const value = data[id]
    const known = Number.isFinite(value)
    const ratio = filter(
      id,
      unit === '%' ? value : known && id === 'heading' ? value / 360 : null,
      time,
      reset
    )
    c.fillStyle = '#0d2030'
    c.beginPath()
    c.roundRect(x - 197, y - 162, 394, 296, 20)
    c.fill()
    c.fillStyle = color
    c.font = '600 24px sans-serif'
    c.fillText(say(label).toUpperCase(), x, y - 118)
    const arc = (n, stroke) => {
      c.beginPath()
      c.arc(x, y + 21, 104, Math.PI * 0.82, Math.PI * (0.82 + n * 1.36))
      c.strokeStyle = stroke
      c.lineWidth = 10
      c.stroke()
    }
    if (unit === '%' || id === 'heading') arc(1, '#244358')
    if (known && ratio > 0) arc(ratio, color)
    c.fillStyle = '#f3fbff'
    c.font = 'bold 64px sans-serif'
    c.fillText(known ? String(Math.round(value * (unit === '%' ? 100 : 1))) : '—', x, y + 40, 320)
    c.fillStyle = '#c6dcea'
    c.font = '25px sans-serif'
    c.fillText(unit, x, y + 88)
  })
  return canvas.toDataURL('image/jpeg', 0.86).split(',')[1]
}
