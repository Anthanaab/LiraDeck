// Palettes originales. Les couleurs des alertes restent indépendantes du constructeur.
export const themes = {
  lira: ['Lira · Cyan', '#5ce8ff', '#ffb752', '#08131e', 'classic'],
  rsi: ['RSI · Orbite', '#6ebeff', '#83f4fa', '#07152d', 'technical'],
  drake: ['Drake · Atelier', '#ffae45', '#ff805f', '#211307', 'industrial'],
  origin: ['Origin · Opale', '#f6d794', '#a4daff', '#161a28', 'luxury'],
  anvil: ['Anvil · Tactique', '#c1eb89', '#f0c876', '#101d17', 'industrial'],
  aegis: ['Aegis · Sentinelle', '#71e6cc', '#f58468', '#082023', 'technical'],
  misc: ['MISC · Transit', '#ffcb5c', '#7dd5ff', '#1e1b14', 'classic'],
  mirai: ['Mirai · Impulsion', '#ff7da0', '#92ddff', '#24102a', 'sport'],
  crusader: ['Crusader · Horizon', '#95cdff', '#ffe08c', '#101f37', 'luxury'],
  argo: ['Argo · Fonderie', '#ff8942', '#ffe292', '#261713', 'industrial'],
  co: ['Consolidated Outland · Frontière', '#68e6ea', '#d8fa8f', '#0a1e2b', 'sport'],
  esperia: ['Esperia · Eclipse', '#c1a0ff', '#8aeafc', '#1a1432', 'luxury'],
  banu: ['Banu · Ambre', '#f9d177', '#98efd5', '#211922', 'luxury'],
  gatac: ['Gatac · Prisme', '#ac96ff', '#f2ca84', '#181432', 'sport'],
  tumbril: ['Tumbril · Terrain', '#d2cd83', '#ed9762', '#202017', 'industrial'],
  kruger: ['Kruger · Acier', '#e6e9fa', '#fab57f', '#181927', 'technical'],
  aopoa: ['Aopoa · Spectre', '#cd8bff', '#fb9aab', '#230f32', 'sport']
}
const aliases = {
  rsi: 'rsi',
  roberts: 'rsi',
  drak: 'drake',
  drake: 'drake',
  orig: 'origin',
  origin: 'origin',
  anvl: 'anvil',
  anvil: 'anvil',
  aegis: 'aegis',
  aegs: 'aegis',
  misc: 'misc',
  musashi: 'misc',
  mirai: 'mirai',
  mrai: 'mirai',
  crus: 'crusader',
  crusader: 'crusader',
  argo: 'argo',
  cnou: 'co',
  consolidated: 'co',
  espr: 'esperia',
  esperia: 'esperia',
  banu: 'banu',
  gatac: 'gatac',
  gatc: 'gatac',
  tmbl: 'tumbril',
  tumbril: 'tumbril',
  krig: 'kruger',
  kruger: 'kruger',
  aopo: 'aopoa',
  aopoa: 'aopoa'
}
export function identify(data) {
  for (const field of [data?.manufacturer, data?.model, data?.name]) {
    const key = field
      ?.trim()
      .toLowerCase()
      .split(/[^a-z0-9]+/)[0]
    if (Object.hasOwn(aliases, key)) return aliases[key]
  }
  return 'lira'
}
export function themeChoice(value) {
  return typeof value === 'string' && Object.hasOwn(themes, value) ? value : 'auto'
}
