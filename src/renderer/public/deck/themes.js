// Palettes originales. Les couleurs des alertes restent indépendantes du constructeur.
export const themes = {
  lira: ['Lira · Cyan', '#5ce8ff', '#ffb752', '#08131e', 'classic'],
  rsi: ['RSI · Orbite', '#67efda', '#a8fff3', '#071c23', 'technical'],
  drake: ['Drake · Atelier', '#ffac40', '#ffce80', '#14120f', 'industrial'],
  origin: ['Origin · Opale', '#a4daff', '#f6d794', '#161a28', 'luxury'],
  anvil: ['Anvil · Tactique', '#8eddef', '#d5ebff', '#101b23', 'industrial'],
  aegis: ['Aegis · Sentinelle', '#90ebc4', '#ff986c', '#0d1d1c', 'technical'],
  misc: ['MISC · Transit', '#ffd976', '#94e9de', '#101c26', 'classic'],
  mirai: ['Mirai · Impulsion', '#95f383', '#d8ff80', '#101e19', 'sport'],
  crusader: ['Crusader · Horizon', '#a2d8ff', '#ffd392', '#101b2c', 'luxury'],
  argo: ['Argo · Fonderie', '#ff962c', '#ffe28a', '#201810', 'industrial'],
  co: ['Consolidated Outland · Frontière', '#ffbe58', '#9ce1ff', '#171c25', 'sport'],
  esperia: ['Esperia · Eclipse', '#ff836d', '#ffb898', '#240f17', 'luxury'],
  banu: ['Banu · Ambre', '#ffac54', '#bded62', '#0b1c1e', 'luxury'],
  gatac: ['Gatac · Prisme', '#d597ff', '#ff85af', '#1e132a', 'sport'],
  tumbril: ['Tumbril · Terrain', '#ffc363', '#98eaff', '#1b1b19', 'industrial'],
  kruger: ['Kruger · Acier', '#5ecbff', '#ffad6e', '#06152b', 'technical'],
  aopoa: ['Aopoa · Spectre', '#52f3b2', '#ff8960', '#1b1226', 'sport']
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
