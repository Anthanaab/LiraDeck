// Intégration UEX Corp (données Star Citizen temps réel).
// API : https://api.uexcorp.uk/2.0/ — réponses { status:'ok', data }.
// Chaque utilisateur met sa propre clé (Bearer). Les endpoints publics
// fonctionnent sans clé, mais la clé respecte les quotas par utilisateur.
//
// Les données UEX utilisent des IDs ; on résout les noms de terminaux/systèmes
// pour renvoyer à l'IA des résultats lisibles et concis.

const BASE = 'https://api.uexcorp.uk/2.0'
const TTL = 1000 * 60 * 60 // 1 h de cache pour les tables de référence

const cache = {}
async function cached(key, fetcher) {
  const now = Date.now()
  if (cache[key] && now - cache[key].ts < TTL) return cache[key].data
  const data = await fetcher()
  cache[key] = { data, ts: now }
  return data
}

async function uexGet(path, apiKey) {
  const url = `${BASE}/${path}`
  const doFetch = (withKey) =>
    fetch(url, { headers: withKey && apiKey ? { Authorization: `Bearer ${apiKey}` } : {} })

  let res = await doFetch(true)
  // Si le token est refusé (403), on retombe sur l'accès public (lecture seule) :
  // les endpoints de lecture UEX ne nécessitent pas de clé.
  if (res.status === 403 && apiKey) res = await doFetch(false)

  if (!res.ok) throw new Error(`UEX API erreur HTTP ${res.status}`)
  const json = await res.json()
  if (json.status !== 'ok') throw new Error(`UEX API : ${json.status}`)
  return json.data
}

// Vérifie si une clé est acceptée comme token d'application UEX.
export async function verifyKey(apiKey) {
  if (!apiKey) {
    return { valid: false, message: 'Aucune clé — les outils fonctionnent en mode public (lecture seule).' }
  }
  let res
  try {
    res = await fetch(`${BASE}/vehicles`, { headers: { Authorization: `Bearer ${apiKey}` } })
  } catch (err) {
    return { valid: false, message: 'Réseau injoignable : ' + (err.message || err) }
  }
  if (res.ok) return { valid: true, message: 'Clé valide ✓' }
  if (res.status === 403) {
    return {
      valid: false,
      message:
        "Clé refusée (403). Vérifie que c'est bien un « token d'application » créé sur uexcorp.space/api/apps (pas ta secret key). Les outils marchent quand même en mode public."
    }
  }
  return { valid: false, message: `Réponse inattendue (HTTP ${res.status}).` }
}

const getCommodities = (k) => cached('commodities', () => uexGet('commodities', k))
const getTerminals = (k) => cached('terminals', () => uexGet('terminals?type=commodity', k))
const getVehicles = (k) => cached('vehicles', () => uexGet('vehicles', k))

function norm(s) {
  return (s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // retire les diacritiques (accents)
    .trim()
}

function findCommodity(list, query) {
  const q = norm(query)
  return (
    list.find((c) => norm(c.name) === q || norm(c.code) === q) ||
    list.find((c) => norm(c.name).includes(q) || (q.length >= 3 && norm(c.code).includes(q)))
  )
}

async function terminalMap(apiKey) {
  const terms = await getTerminals(apiKey)
  const m = new Map()
  for (const t of terms) m.set(t.id, t)
  return m
}

function terminalLabel(t) {
  if (!t) return 'Terminal inconnu'
  const loc = [t.star_system_name, t.planet_name].filter(Boolean).join(' / ')
  return `${t.nickname || t.name}${loc ? ` (${loc})` : ''}`
}

// ---- Fonctions exposées comme outils ----

export async function shipSpecs({ name }, apiKey) {
  const vehicles = await getVehicles(apiKey)
  const q = norm(name)
  const matches = vehicles.filter(
    (v) => norm(v.name_full).includes(q) || norm(v.name).includes(q)
  )
  if (!matches.length) return { found: false, message: `Aucun vaisseau trouvé pour « ${name} ».` }
  // Le meilleur match = le nom le plus court qui contient la requête.
  const v = matches.sort((a, b) => a.name_full.length - b.name_full.length)[0]
  const roles = Object.entries(v)
    .filter(([k, val]) => k.startsWith('is_') && val === 1)
    .map(([k]) => k.slice(3))
  return {
    found: true,
    name: v.name_full,
    manufacturer: v.company_name,
    cargo_scu: v.scu,
    crew: v.crew,
    dimensions_m: { length: v.length, width: v.width, height: v.height },
    mass_kg: v.mass,
    pad_type: v.pad_type,
    quantum_capable: !!v.is_quantum_capable,
    roles,
    store_url: v.url_store
  }
}

export async function commodityPrices({ commodity }, apiKey) {
  const commodities = await getCommodities(apiKey)
  const c = findCommodity(commodities, commodity)
  if (!c) return { found: false, message: `Commodité « ${commodity} » introuvable.` }

  const prices = await uexGet(`commodities_prices?id_commodity=${c.id}`, apiKey)
  const terms = await terminalMap(apiKey)
  const buys = prices
    .filter((p) => p.price_buy > 0)
    .sort((a, b) => a.price_buy - b.price_buy)
    .slice(0, 5)
  const sells = prices
    .filter((p) => p.price_sell > 0)
    .sort((a, b) => b.price_sell - a.price_sell)
    .slice(0, 5)

  return {
    found: true,
    commodity: c.name,
    code: c.code,
    unit: 'aUEC / SCU',
    best_buy: buys.map((p) => ({
      terminal: terminalLabel(terms.get(p.id_terminal)),
      price_buy: p.price_buy,
      scu_available: p.scu_buy
    })),
    best_sell: sells.map((p) => ({
      terminal: terminalLabel(terms.get(p.id_terminal)),
      price_sell: p.price_sell,
      scu_demand: p.scu_sell
    }))
  }
}

export async function tradeRoutes({ commodity, limit }, apiKey) {
  const commodities = await getCommodities(apiKey)
  const c = findCommodity(commodities, commodity)
  if (!c) return { found: false, message: `Commodité « ${commodity} » introuvable.` }

  const routes = await uexGet(`commodities_routes?id_commodity=${c.id}`, apiKey)
  const terms = await terminalMap(apiKey)
  const top = routes
    .sort((a, b) => b.profit - a.profit)
    .slice(0, Math.min(Math.max(Number(limit) || 5, 1), 10))

  return {
    found: true,
    commodity: c.name,
    currency: 'aUEC',
    routes: top.map((r) => ({
      from: terminalLabel(terms.get(r.id_terminal_origin)),
      to: terminalLabel(terms.get(r.id_terminal_destination)),
      buy_price: r.price_origin,
      sell_price: r.price_destination,
      margin_pct: r.price_margin,
      profit_per_trip: r.profit,
      investment: r.investment,
      scu: r.scu_origin,
      distance: r.distance
    }))
  }
}
