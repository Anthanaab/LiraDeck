// Couche LLM unifiée. Pour le MVP : OpenRouter / OpenAI / Ollama parlent le
// protocole "OpenAI-compatible" ; Anthropic a son propre format. On streame
// les morceaux de réponse via le callback onChunk(text).

function openaiCompatibleBase(settings) {
  switch (settings.provider) {
    case 'openrouter':
      return { url: 'https://openrouter.ai/api/v1/chat/completions', key: settings.apiKeys.openrouter }
    case 'openai':
      return { url: 'https://api.openai.com/v1/chat/completions', key: settings.apiKeys.openai }
    case 'ollama':
      return { url: `${settings.ollamaUrl.replace(/\/$/, '')}/v1/chat/completions`, key: 'ollama' }
    default:
      return null
  }
}

// Parse un flux SSE et appelle onLine pour chaque objet JSON "data:".
async function consumeSSE(response, signal, onLine) {
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  while (true) {
    if (signal?.aborted) {
      await reader.cancel()
      break
    }
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() // garde la ligne incomplète
    for (const raw of lines) {
      const line = raw.trim()
      if (!line.startsWith('data:')) continue
      const data = line.slice(5).trim()
      if (data === '[DONE]') return
      try {
        onLine(JSON.parse(data))
      } catch {
        // ligne partielle ou keep-alive, on ignore
      }
    }
  }
}

function safeJson(str) {
  try {
    return str ? JSON.parse(str) : {}
  } catch {
    return {}
  }
}

// Boucle agentique pour les providers OpenAI-compatibles : streame la réponse,
// et si le modèle demande des outils, les exécute puis relance jusqu'à la
// réponse finale. `dispatch(name, args)` exécute un outil et renvoie un résultat.
async function runOpenAICompatible({ settings, messages, tools, signal, onChunk, onToolEvent, onUsage, dispatch }) {
  const endpoint = openaiCompatibleBase(settings)
  if (!endpoint) throw new Error(`Provider inconnu : ${settings.provider}`)
  if (settings.provider !== 'ollama' && !endpoint.key) {
    throw new Error('Clé API manquante. Renseigne-la dans les réglages.')
  }

  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${endpoint.key}`
  }
  if (settings.provider === 'openrouter') {
    headers['HTTP-Referer'] = 'https://liraos.local'
    headers['X-Title'] = 'LiraOS'
  }

  const toolSchema = tools?.length
    ? tools.map((t) => ({
        type: 'function',
        function: { name: t.name, description: t.description, parameters: t.parameters }
      }))
    : undefined

  const convo = [...messages]
  let finalText = ''
  const usage = { prompt: 0, completion: 0, cost: 0 }
  // Demande le décompte de tokens (OpenRouter/OpenAI ; Ollama ne le gère pas).
  const wantUsage = settings.provider === 'openrouter' || settings.provider === 'openai'

  for (let iter = 0; iter < 8; iter++) {
    const body = { model: settings.model, messages: convo, stream: true }
    if (Number(settings.maxTokens) > 0) body.max_tokens = Number(settings.maxTokens)
    // Paramètres de génération (curseurs).
    if (settings.temperature != null) body.temperature = Number(settings.temperature)
    if (settings.topP != null) body.top_p = Number(settings.topP)
    if (Number(settings.frequencyPenalty)) body.frequency_penalty = Number(settings.frequencyPenalty)
    if (Number(settings.presencePenalty)) body.presence_penalty = Number(settings.presencePenalty)
    if (wantUsage) body.stream_options = { include_usage: true }
    // OpenRouter renvoie le coût réel (USD) dans usage si on l'active.
    if (settings.provider === 'openrouter') body.usage = { include: true }
    if (toolSchema) {
      body.tools = toolSchema
      body.tool_choice = 'auto'
    }

    const res = await fetch(endpoint.url, {
      method: 'POST',
      headers,
      signal,
      body: JSON.stringify(body)
    })
    if (!res.ok) {
      const text = await res.text().catch(() => '')
      throw new Error(`Erreur ${res.status} : ${text || res.statusText}`)
    }

    let content = ''
    const toolCalls = []
    await consumeSSE(res, signal, (obj) => {
      if (obj?.usage) {
        usage.prompt += obj.usage.prompt_tokens || 0
        usage.completion += obj.usage.completion_tokens || 0
        usage.cost += obj.usage.cost || 0
      }
      const choice = obj?.choices?.[0]
      if (!choice) return
      const delta = choice.delta || {}
      if (delta.content) {
        content += delta.content
        finalText += delta.content
        onChunk(delta.content)
      }
      if (delta.tool_calls) {
        for (const tc of delta.tool_calls) {
          const i = tc.index ?? 0
          toolCalls[i] = toolCalls[i] || { id: '', name: '', args: '' }
          if (tc.id) toolCalls[i].id = tc.id
          if (tc.function?.name) toolCalls[i].name += tc.function.name
          if (tc.function?.arguments) toolCalls[i].args += tc.function.arguments
        }
      }
    })

    const calls = toolCalls.filter(Boolean)
    if (!calls.length) {
      if (usage.prompt || usage.completion) onUsage?.(usage)
      return finalText // réponse finale
    }

    convo.push({
      role: 'assistant',
      content: content || null,
      tool_calls: calls.map((c) => ({
        id: c.id,
        type: 'function',
        function: { name: c.name, arguments: c.args || '{}' }
      }))
    })

    for (const c of calls) {
      const args = safeJson(c.args)
      onToolEvent?.({ phase: 'call', name: c.name, args })
      let result
      try {
        result = await dispatch(c.name, args)
      } catch (err) {
        result = { error: err.message || String(err) }
      }
      onToolEvent?.({ phase: 'result', name: c.name, result })
      convo.push({
        role: 'tool',
        tool_call_id: c.id,
        content: typeof result === 'string' ? result : JSON.stringify(result)
      })
    }
  }
  return finalText
}

// Idem pour Anthropic (format messages + tool_use / tool_result).
async function runAnthropic({ settings, system, messages, tools, signal, onChunk, onToolEvent, onUsage, dispatch }) {
  const key = settings.apiKeys.anthropic
  if (!key) throw new Error('Clé API Anthropic manquante. Renseigne-la dans les réglages.')

  const headers = {
    'Content-Type': 'application/json',
    'x-api-key': key,
    'anthropic-version': '2023-06-01'
  }
  const toolSchema = tools?.length
    ? tools.map((t) => ({ name: t.name, description: t.description, input_schema: t.parameters }))
    : undefined

  const convo = [...messages]
  let finalText = ''
  const usage = { prompt: 0, completion: 0 }

  for (let iter = 0; iter < 8; iter++) {
    const body = {
      model: settings.model,
      max_tokens: Number(settings.maxTokens) > 0 ? Number(settings.maxTokens) : 1024,
      system,
      messages: convo,
      stream: true
    }
    // Anthropic : température plafonnée à 1 ; pas de pénalités fréquence/présence.
    if (settings.temperature != null) body.temperature = Math.min(1, Number(settings.temperature))
    if (settings.topP != null && Number(settings.topP) < 1) body.top_p = Number(settings.topP)
    if (toolSchema) body.tools = toolSchema

    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers,
      signal,
      body: JSON.stringify(body)
    })
    if (!res.ok) {
      const text = await res.text().catch(() => '')
      throw new Error(`Erreur ${res.status} : ${text || res.statusText}`)
    }

    const blocks = [] // blocs de contenu indexés
    await consumeSSE(res, signal, (obj) => {
      if (obj.type === 'message_start') {
        usage.prompt += obj.message?.usage?.input_tokens || 0
      } else if (obj.type === 'message_delta') {
        usage.completion += obj.usage?.output_tokens || 0
      }
      if (obj.type === 'content_block_start') {
        const cb = obj.content_block
        blocks[obj.index] =
          cb.type === 'tool_use'
            ? { type: 'tool_use', id: cb.id, name: cb.name, input: '' }
            : { type: 'text', text: '' }
      } else if (obj.type === 'content_block_delta') {
        const b = blocks[obj.index]
        if (!b) return
        if (obj.delta.type === 'text_delta') {
          b.text += obj.delta.text
          finalText += obj.delta.text
          onChunk(obj.delta.text)
        } else if (obj.delta.type === 'input_json_delta') {
          b.input += obj.delta.partial_json
        }
      }
    })

    const toolUses = blocks.filter((b) => b && b.type === 'tool_use')
    if (!toolUses.length) {
      if (usage.prompt || usage.completion) onUsage?.(usage)
      return finalText
    }

    convo.push({
      role: 'assistant',
      content: blocks.filter(Boolean).map((b) =>
        b.type === 'tool_use'
          ? { type: 'tool_use', id: b.id, name: b.name, input: safeJson(b.input) }
          : { type: 'text', text: b.text }
      )
    })

    const results = []
    for (const tu of toolUses) {
      const args = safeJson(tu.input)
      onToolEvent?.({ phase: 'call', name: tu.name, args })
      let result
      try {
        result = await dispatch(tu.name, args)
      } catch (err) {
        result = { error: err.message || String(err) }
      }
      onToolEvent?.({ phase: 'result', name: tu.name, result })
      results.push({
        type: 'tool_result',
        tool_use_id: tu.id,
        content: typeof result === 'string' ? result : JSON.stringify(result)
      })
    }
    convo.push({ role: 'user', content: results })
  }
  return finalText
}

// Récupère la liste des modèles disponibles en direct chez le fournisseur.
// Évite de coder en dur des slugs qui deviennent vite périmés.
// Renvoie { models: string[], pricing: { [id]: { prompt, completion } } } où
// prompt/completion sont des prix par TOKEN en USD (OpenRouter uniquement).
export async function listModels(settings) {
  switch (settings.provider) {
    case 'openrouter': {
      // Pas besoin de clé pour lister les modèles OpenRouter.
      const res = await fetch('https://openrouter.ai/api/v1/models')
      if (!res.ok) throw new Error(`Erreur ${res.status} : ${await res.text().catch(() => res.statusText)}`)
      const json = await res.json()
      const data = (json.data || []).slice().sort((a, b) => a.id.localeCompare(b.id))
      const pricing = {}
      for (const m of data) {
        const p = Number(m.pricing?.prompt)
        const c = Number(m.pricing?.completion)
        if (p > 0 || c > 0) pricing[m.id] = { prompt: p || 0, completion: c || 0 }
      }
      return { models: data.map((m) => m.id), pricing }
    }
    case 'openai': {
      const key = settings.apiKeys.openai
      if (!key) throw new Error('Clé API OpenAI manquante.')
      const res = await fetch('https://api.openai.com/v1/models', {
        headers: { Authorization: `Bearer ${key}` }
      })
      if (!res.ok) throw new Error(`Erreur ${res.status} : ${await res.text().catch(() => res.statusText)}`)
      const json = await res.json()
      const models = (json.data || [])
        .map((m) => m.id)
        .filter((id) => id.startsWith('gpt') || id.startsWith('o'))
        .sort()
      return { models, pricing: {} }
    }
    case 'anthropic': {
      const key = settings.apiKeys.anthropic
      if (!key) throw new Error('Clé API Anthropic manquante.')
      const res = await fetch('https://api.anthropic.com/v1/models', {
        headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' }
      })
      if (!res.ok) throw new Error(`Erreur ${res.status} : ${await res.text().catch(() => res.statusText)}`)
      const json = await res.json()
      return { models: (json.data || []).map((m) => m.id), pricing: {} }
    }
    case 'ollama': {
      const base = settings.ollamaUrl.replace(/\/$/, '')
      const res = await fetch(`${base}/api/tags`)
      if (!res.ok) throw new Error(`Erreur ${res.status} : Ollama injoignable sur ${base}`)
      const json = await res.json()
      return { models: (json.models || []).map((m) => m.name).sort(), pricing: {} }
    }
    default:
      return { models: [], pricing: {} }
  }
}

// Point d'entrée. `messages` = historique [{role, content}]. `tools` = outils
// disponibles ; `hooks.dispatch(name,args)` exécute un outil, `hooks.onToolEvent`
// notifie l'UI des appels d'outils.
export async function streamChat({ settings, system, messages, tools, signal }, onChunk, hooks = {}) {
  const { onToolEvent, onUsage, dispatch } = hooks
  if (settings.provider === 'anthropic') {
    return runAnthropic({ settings, system, messages, tools, signal, onChunk, onToolEvent, onUsage, dispatch })
  }
  // Pour les providers OpenAI-compatibles, le system prompt est un message.
  const withSystem = system ? [{ role: 'system', content: system }, ...messages] : messages
  return runOpenAICompatible({ settings, messages: withSystem, tools, signal, onChunk, onToolEvent, onUsage, dispatch })
}
