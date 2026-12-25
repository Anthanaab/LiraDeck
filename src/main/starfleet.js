// Client de l'API Star Fleet (hangar et routes commerciales d'un joueur Star Citizen).
// Lecture seule : la connexion ne demande que ce droit et rien n'est jamais modifié.
//
// L'adresse du serveur est saisie par le joueur, jamais écrite dans l'app.
// `load` / `save` lisent et enregistrent la session ; le mot de passe n'est
// jamais conservé.

const TIMEOUT = 15000
const FRESH = 5 * 60000 // la carte relit le serveur toutes les cinq minutes
const RETRY = 60000
const MAX_ITEMS = 100

const EXPIRED = 'Session Star Fleet expirée. Reconnecte-toi dans Réglages → Star Fleet.'
const ERRORS = {
  INVALID_CREDENTIALS: 'Identifiant ou mot de passe incorrect.',
  MISSING_CREDENTIALS: 'Saisis ton identifiant et ton mot de passe.',
  RATE_LIMITED: 'Trop de tentatives. Réessaie dans quelques minutes.',
  AUTH_REQUIRED: EXPIRED,
  TOKEN_EXPIRED: EXPIRED,
  INVALID_TOKEN: EXPIRED,
  INVALID_REFRESH_TOKEN: EXPIRED
}

// Base de l'API sans barre finale. HTTPS obligatoire, sauf sur ce PC.
export function serverBase(input) {
  let url
  try {
    url = new URL(String(input || '').trim())
  } catch {
    throw new Error('Adresse Star Fleet invalide.')
  }
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  if (url.protocol !== 'https:' && !(local && url.protocol === 'http:'))
    throw new Error('L’adresse Star Fleet doit commencer par https://.')
  return (url.origin + url.pathname).replace(/\/(index\.php|client\.js)?$/, '')
}

const text = (value) =>
  String((value && typeof value === 'object' ? value.name : value) ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120)
const number = (value) => (value === null || value === '' || !Number.isFinite(Number(value)) ? null : Number(value))
const list = (value) => (Array.isArray(value) ? value : [])

// Seulement ce que la carte affiche : ni notes, ni identité d'un autre membre.
export function shipsOf({ entries, kpis } = {}) {
  const ships = list(entries).map((entry) => ({
    name: text(entry.name),
    nickname: text(entry.custom_name),
    quantity: number(entry.quantity) ?? 1,
    scu: number(entry.total_scu)
  }))
  const sum = (key) => ships.reduce((total, ship) => total + (ship[key] ?? 0), 0)
  return {
    ships: ships.filter((ship) => ship.name).slice(0, MAX_ITEMS),
    count: number(kpis?.total_ships) ?? sum('quantity'),
    scu: number(kpis?.total_scu) ?? sum('scu')
  }
}
export function routesOf({ routes } = {}) {
  return list(routes)
    .map((route) => {
      const buy = number(route.buy_price)
      const sell = number(route.sell_price)
      const scu = number(route.scu)
      return {
        commodity: text(route.commodity),
        origin: text(route.origin),
        destination: text(route.destination),
        scu,
        profit: number(route.total_profit) ?? (buy !== null && sell !== null && scu !== null ? (sell - buy) * scu : null),
        shared: route.visibility === 'corpo'
      }
    })
    .filter((route) => route.commodity || route.origin || route.destination)
    .sort((a, b) => a.shared - b.shared)
    .slice(0, MAX_ITEMS)
}

export function createStarFleet({ load, save, now = Date.now }) {
  let refreshing = null
  let loading = null
  let cache = null // dernière lecture réussie
  let tried = -Infinity
  let failure = ''
  let visit = 0

  async function call(server, path, { params = {}, token, body } = {}) {
    const headers = { Accept: 'application/json' }
    if (token) headers.Authorization = `Bearer ${token}`
    if (body) headers['Content-Type'] = 'application/json'
    let res
    try {
      res = await fetch(`${server}/${path}?${new URLSearchParams(params)}`, {
        method: body ? 'POST' : 'GET',
        headers,
        body: body && JSON.stringify(body),
        redirect: 'error', // identifiants et jetons ne suivent jamais une redirection
        signal: AbortSignal.timeout(TIMEOUT)
      })
    } catch {
      throw new Error('Serveur Star Fleet injoignable.')
    }
    const data = await res.json().catch(() => null)
    if (res.ok && data?.ok) return data
    const error = new Error(ERRORS[data?.code] || text(data?.error) || 'Réponse Star Fleet inattendue.')
    error.status = res.status
    throw error
  }

  function forget() {
    save({ accessToken: '', refreshToken: '', account: '' })
    clear()
  }
  function clear() {
    visit++
    loading = cache = null
    tried = -Infinity
    failure = ''
  }

  // Le serveur invalide l'ancienne paire à chaque renouvellement : un seul à la fois.
  function refresh() {
    refreshing ??= (async () => {
      const { server, refreshToken } = load()
      if (!refreshToken) throw new Error(EXPIRED)
      try {
        const data = await call(server, 'auth.php', {
          params: { action: 'refresh' },
          body: { refresh_token: refreshToken }
        })
        if (!data.access_token || !data.refresh_token) throw new Error('Réponse Star Fleet incomplète.')
        // Déconnecté ou reconnecté pendant l'attente : ne pas rétablir l'ancienne session.
        if (load().refreshToken !== refreshToken) return
        save({ accessToken: data.access_token, refreshToken: data.refresh_token })
      } catch (error) {
        if (error.status === 401 && load().refreshToken === refreshToken) forget()
        throw error
      }
    })().finally(() => (refreshing = null))
    return refreshing
  }

  async function get(path, params) {
    if (refreshing) await refreshing.catch(() => {})
    const { server, accessToken } = load()
    if (!server || !accessToken) throw new Error(EXPIRED)
    try {
      return await call(server, path, { params, token: accessToken })
    } catch (error) {
      if (error.status !== 401) throw error
      // Un autre appel a pu renouveler le jeton entre-temps.
      if (load().accessToken === accessToken) await refresh()
      const session = load()
      if (!session.accessToken) throw error
      return call(session.server, path, { params, token: session.accessToken })
    }
  }

  function pull() {
    const mine = visit
    tried = now()
    const job = Promise.all([
      get('fleet.php', { scope: 'mine' }),
      get('trade.php', { action: 'saved_routes', scope: 'all' })
    ])
      .then(([fleet, saved]) => {
        if (mine !== visit) return
        cache = { ...shipsOf(fleet), routes: routesOf(saved), at: now() }
        failure = ''
      })
      .catch((error) => {
        if (mine === visit) failure = error.message
      })
      .finally(() => {
        if (loading === job) loading = null
      })
    return (loading = job)
  }

  async function read(force = false) {
    if (!load().accessToken) return { connected: false }
    if (!loading && (force || now() - tried >= (failure ? RETRY : FRESH))) pull()
    // Une relecture se fait en arrière-plan : la carte garde les données déjà lues.
    if (force || !cache) await loading
    const { accessToken, account } = load()
    if (!accessToken) return { connected: false }
    return { connected: true, account, error: failure, ...cache }
  }

  return {
    async login({ url, identifier, password } = {}) {
      const server = serverBase(url)
      if (!identifier || !password) throw new Error(ERRORS.MISSING_CREDENTIALS)
      const data = await call(server, 'auth.php', {
        params: { action: 'login' },
        body: { identifier, password, remember: true, app_name: 'Lira Deck', device_name: 'PC Windows', scopes: 'read' }
      })
      if (!data.access_token || !data.refresh_token) throw new Error('Réponse Star Fleet incomplète.')
      const account = [data.user?.username, data.corporation?.name].map(text).filter(Boolean).join(' · ')
      clear()
      save({ url: String(url).trim(), server, accessToken: data.access_token, refreshToken: data.refresh_token, account })
    },

    // Oublie la session sur ce PC même si le serveur ne répond pas.
    async logout() {
      const { server, accessToken } = load()
      forget()
      if (!server || !accessToken) return { revoked: true }
      try {
        await call(server, 'auth.php', { params: { action: 'logout' }, token: accessToken, body: {} })
        return { revoked: true }
      } catch {
        return { revoked: false }
      }
    },

    // Pour les réglages : l'adresse déjà saisie, sans jamais transmettre les jetons.
    status: async (force) => ({ url: load().url, ...(await read(force === true)) }),
    card: async () => {
      const { account, ...shown } = await read()
      return shown
    }
  }
}
