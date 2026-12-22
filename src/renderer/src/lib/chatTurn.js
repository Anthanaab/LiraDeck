// Réponse de l'IA en cours. Elle vit en dehors de l'écran Chat : quitter le Chat
// ou changer de conversation ne perd ni la question ni la réponse.
//
// Une seule réponse à la fois, comme dans le processus principal. Les messages
// affichés contiennent une bulle marquée `live`, remplie au fil de l'eau et
// jamais enregistrée tant qu'elle est vide.

const stored = (messages) =>
  messages.flatMap(({ live, ...message }) => (live && !message.content ? [] : [message]))

export function createTurns(api) {
  let turn = null
  const listeners = new Set()
  const emit = (type, detail) => listeners.forEach((listener) => listener(type, detail))
  const save = () => api.conv.saveMessages(turn.personaId, turn.convId, stored(turn.messages))
  const mapLive = (change) => {
    turn.messages = turn.messages.map((message) => (message.live ? change(message) : message))
  }

  function finish(type, detail) {
    turn.streaming = false
    turn.messages = stored(turn.messages)
    save()
    emit(type, detail)
  }

  api.chat.onChunk((chunk) => {
    if (!turn?.streaming) return
    mapLive((message) => ({ ...message, content: message.content + chunk }))
    turn.speech?.push(chunk)
    emit('update')
  })
  // `full` vaut null après un arrêt volontaire : on garde le texte déjà reçu.
  api.chat.onDone((full) => {
    if (!turn?.streaming) return
    if (full != null) mapLive((message) => ({ ...message, content: full }))
    turn.speech?.flush()
    if (full) turn.onReply?.(full)
    finish('done', full)
  })
  api.chat.onError((error) => {
    if (!turn?.streaming) return
    turn.error = error
    turn.speech?.cancel()
    finish('error', error)
  })
  api.chat.onImage(({ dataUrl }) => {
    if (!turn || !dataUrl) return
    turn.messages = [...turn.messages, { role: 'image', content: '', image: dataUrl }]
    save()
    emit('update')
  })
  api.chat.onTool((event) => {
    if (!turn) return
    if (event.phase === 'call') turn.tools = [...turn.tools, { name: event.name, done: false }]
    else if (event.phase === 'result') {
      const index = turn.tools.findIndex((tool) => tool.name === event.name && !tool.done)
      if (index < 0) return
      turn.tools = turn.tools.map((tool, i) =>
        i === index ? { ...tool, done: true, error: event.result && event.result.error } : tool
      )
    }
    emit('update')
  })

  return {
    busy: () => !!turn?.streaming,
    // Le tour de cette conversation, y compris terminé : il porte l'erreur et les outils.
    of: (personaId, convId) =>
      turn && turn.personaId === personaId && turn.convId === convId ? turn : null,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    // `messages` : ce qui s'affiche. `prompt` : ce qui part à l'IA.
    start({ personaId, convId, messages, prompt, options, speech = null, onReply }) {
      if (turn?.streaming) return false
      turn = {
        personaId,
        convId,
        messages: [...messages, { role: 'assistant', content: '', live: true }],
        tools: [],
        error: null,
        speech,
        onReply,
        streaming: true
      }
      save()
      emit('update')
      api.chat.send(prompt, options)
      return true
    },
    silence() {
      if (!turn) return
      turn.speech?.cancel()
      turn.speech = null
      turn.onReply = null
    },
    // Modifie une conversation, ouverte ou non, sans écraser la réponse en cours.
    async change(personaId, convId, update) {
      if (turn && turn.personaId === personaId && turn.convId === convId) {
        turn.messages = update(turn.messages)
        save()
        emit('update')
        return turn.messages
      }
      const messages = update(await api.conv.messages(personaId, convId))
      await api.conv.saveMessages(personaId, convId, messages)
      return messages
    }
  }
}

let shared
export const chatTurns = () => (shared ??= createTurns(window.api))
