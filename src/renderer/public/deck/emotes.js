// Émotes du personnage, rangées par thème. Le jeu reste maître de la liste : une émote qu’il
// ne propose pas n’est pas affichée, une émote inconnue d’ici arrive dans « Autres ».
export const emoteThemes = {
  Saluts: {
    emote_wave: 'Faire coucou',
    emote_greet: 'Dire bonjour',
    emote_salute: 'Salut militaire',
    emote_bow: 'S’incliner',
    emote_attention: 'Garde-à-vous',
    emote_atease: 'Position de repos',
    emote_agree: 'D’accord',
    emote_disagree: 'Pas d’accord'
  },
  Réactions: {
    emote_cheer: 'Acclamer',
    emote_clap: 'Applaudir',
    emote_laugh: 'Rire',
    emote_cry: 'Pleurer',
    emote_gasp: 'Stupeur',
    emote_angry: 'Colère',
    emote_bored: 'Ennui',
    emote_failure: 'Échec'
  },
  Gestes: {
    emote_dance: 'Danser',
    emote_sit: 'S’asseoir',
    emote_sleep: 'Dormir',
    emote_point: 'Montrer du doigt',
    emote_come: 'Viens ici',
    emote_wait: 'Attends',
    emote_flex: 'Montrer ses muscles',
    emote_whistle: 'Siffler',
    emote_launch: 'Lancement'
  },
  Provocations: {
    emote_taunt: 'Provoquer',
    emote_threaten: 'Menacer',
    emote_rude: 'Geste grossier',
    emote_gloat: 'Se vanter',
    emote_chicken: 'Poule mouillée',
    emote_flirt: 'Flirter',
    emote_burp: 'Roter',
    emote_blah: 'Bla-bla',
    emote_smell: 'Ça sent mauvais'
  }
}
const labels = Object.assign({}, ...Object.values(emoteThemes))
export const demoEmotes = Object.keys(labels).map((name) => ({ name }))

export function emoteLabel(name) {
  if (Object.hasOwn(labels, name)) return labels[name]
  const words = name.replace(/^emote_/i, '').replace(/[_.:-]+/g, ' ').trim()
  return words ? words[0].toUpperCase() + words.slice(1) : name
}
export function emoteGroups(actions) {
  const offered = new Set((actions ?? []).map(({ name }) => name))
  const groups = Object.entries(emoteThemes).map(([name, emotes]) => ({
    name,
    items: Object.keys(emotes).filter((emote) => offered.has(emote))
  }))
  groups.push({ name: 'Autres', items: [...offered].filter((name) => !Object.hasOwn(labels, name)) })
  return groups.filter(({ items }) => items.length)
}

// `state` dit ce que le jeu propose, `send` envoie une émote et rend la réponse du jeu.
export function emoteCard(card, { send, enable }) {
  const make = (tag, name, parent) => {
    const el = document.createElement(tag)
    el.className = name
    parent.append(el)
    return el
  }
  const head = card.querySelector('.emoteHead')
  const answer = make('output', 'emoteAnswer', head)
  answer.setAttribute('aria-live', 'polite')
  const tabs = make('div', 'emoteTabs', head)
  const keys = make('div', 'emoteKeys', card)
  const note = make('div', 'emoteNote', card)
  const text = make('p', '', note)
  const start = make('button', 'emoteEnable', note)
  start.type = 'button'
  start.textContent = 'Activer les émotes'
  let theme = '',
    drawn = '',
    list = [],
    busy = false,
    timer
  function say(message) {
    clearTimeout(timer)
    answer.textContent = message
    card.classList.toggle('emoteSaid', !!message)
    if (message) timer = setTimeout(() => say(''), 3500)
  }
  function draw() {
    const groups = emoteGroups(list)
    const current = groups.find(({ name }) => name === theme) ?? groups[0]
    theme = current?.name ?? ''
    tabs.replaceChildren()
    keys.replaceChildren()
    for (const { name } of groups) {
      const tab = make('button', '', tabs)
      tab.type = 'button'
      tab.textContent = name
      tab.setAttribute('aria-pressed', String(name === theme))
      tab.onclick = () => {
        theme = name
        draw()
        tabs.querySelector('[aria-pressed="true"]').focus({ preventScroll: true })
      }
    }
    for (const name of current?.items ?? []) {
      const key = make('button', '', keys)
      key.type = 'button'
      key.dataset.emote = name
      key.textContent = emoteLabel(name)
      key.onclick = (event) => {
        // Le pont n’accepte qu’un appui simple et réel.
        if (event.isTrusted && event.detail === 1) run(name, key)
      }
    }
  }
  // Une seule émote à la fois : la réponse arrive avant le prochain envoi.
  async function run(name, key) {
    if (busy) return
    busy = true
    key.classList.add('sending')
    say('Envoi…')
    try {
      say(await send(name))
    } catch {
      say('Résultat inconnu · vérifie dans le jeu')
    } finally {
      busy = false
      key.classList.remove('sending')
    }
  }
  start.onclick = async () => {
    if (busy) return
    busy = true
    try {
      say((await enable()) || '')
    } catch {
      say('Connexion impossible. Vérifie Game Telemetry Actions dans le jeu.')
    } finally {
      busy = false
    }
  }
  return {
    clear: () => say(''),
    update({ actions, pending, error }) {
      const signature = JSON.stringify(actions?.map(({ name }) => name) ?? null)
      if (signature !== drawn) {
        drawn = signature
        list = actions ?? []
        draw()
      }
      keys.hidden = tabs.hidden = !list.length
      note.hidden = !!list.length
      start.hidden = !!pending
      text.textContent = pending
        ? 'Lecture des émotes proposées par le jeu…'
        : error || 'Les émotes attendent ton accord pour être envoyées au jeu.'
    }
  }
}
