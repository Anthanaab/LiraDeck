// Génération d'images. Trois backends :
//  - openrouter : chat/completions avec modalities ['image','text']
//  - openai     : API Images (/v1/images/generations)
//  - custom     : endpoint compatible API Images d'OpenAI (URL + clé + modèle)
// Renvoie toujours une data URL (on télécharge+encode si l'API renvoie un lien).

import { getActivePersona } from './store.js'

// Journal (en mémoire) des prompts envoyés à la génération d'images. Utile pour
// vérifier le prompt réellement assemblé (LoRAs, prompt perso, négatif, params).
const imageLog = []
const MAX_LOG = 50
function logImage(entry) {
  imageLog.unshift({ time: Date.now(), ...entry })
  if (imageLog.length > MAX_LOG) imageLog.length = MAX_LOG
}
export function getImageLog() {
  return imageLog
}
export function clearImageLog() {
  imageLog.length = 0
}

async function toDataUrl(urlOrData) {
  if (typeof urlOrData !== 'string') throw new Error('Image invalide.')
  if (urlOrData.startsWith('data:')) return urlOrData
  const res = await fetch(urlOrData)
  if (!res.ok) throw new Error(`Téléchargement image échoué (${res.status}).`)
  const buf = Buffer.from(await res.arrayBuffer())
  const mime = res.headers.get('content-type') || 'image/png'
  return `data:${mime};base64,${buf.toString('base64')}`
}

async function viaOpenRouter(prompt, cfg, settings) {
  const key = settings.apiKeys.openrouter
  if (!key) throw new Error('Clé API OpenRouter manquante.')
  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
      'HTTP-Referer': 'https://liraos.local',
      'X-Title': 'LiraOS'
    },
    body: JSON.stringify({
      model: cfg.model || 'google/gemini-2.5-flash-image-preview',
      messages: [{ role: 'user', content: prompt }],
      modalities: ['image', 'text']
    })
  })
  if (!res.ok) throw new Error(`Erreur ${res.status} : ${await res.text().catch(() => res.statusText)}`)
  const json = await res.json()
  const url = json?.choices?.[0]?.message?.images?.[0]?.image_url?.url
  if (!url) throw new Error("Aucune image renvoyée (ce modèle génère-t-il des images ?).")
  return toDataUrl(url)
}

async function viaOpenAICompatible(prompt, cfg, settings, isOpenAI) {
  const base = isOpenAI ? 'https://api.openai.com/v1' : (cfg.customUrl || '').replace(/\/$/, '')
  const key = isOpenAI ? settings.apiKeys.openai : cfg.customKey
  if (!base) throw new Error("URL de l'endpoint personnalisé manquante.")
  if (!key) throw new Error('Clé API images manquante.')

  const res = await fetch(`${base}/images/generations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: cfg.model || (isOpenAI ? 'dall-e-3' : undefined),
      prompt,
      n: 1,
      size: cfg.size || '1024x1024'
    })
  })
  if (!res.ok) throw new Error(`Erreur ${res.status} : ${await res.text().catch(() => res.statusText)}`)
  const json = await res.json()
  const d = json?.data?.[0]
  if (d?.b64_json) return `data:image/png;base64,${d.b64_json}`
  if (d?.url) return toDataUrl(d.url)
  throw new Error('Format de réponse image inconnu.')
}

// Liste les modèles OpenRouter capables de générer des images (sortie image).
export async function listImageModels() {
  const res = await fetch('https://openrouter.ai/api/v1/models')
  if (!res.ok) throw new Error(`Erreur ${res.status}`)
  const json = await res.json()
  return (json.data || [])
    .filter((m) => (m.architecture?.output_modalities || []).includes('image'))
    .map((m) => m.id)
    .filter((id) => id !== 'openrouter/auto')
    .sort()
}

// Stable Diffusion WebUI (AUTOMATIC1111 / Forge / reForge / SD.Next).
// API /sdapi/v1/txt2img. Les LoRAs s'activent dans le prompt (<lora:nom:poids>).
async function viaAutomatic1111(prompt, cfg) {
  const base = (cfg.sdUrl || '').replace(/\/$/, '')
  if (!base) throw new Error('URL Stable Diffusion manquante (ex. http://localhost:7860).')

  const [w, h] = (cfg.size || '512x512').split('x').map((n) => parseInt(n, 10) || 512)
  // L'ajout de prompt (pile de LoRAs / tags de qualité) est appliqué à chaque image.
  const fullPrompt = cfg.sdExtraPrompt ? `${prompt}, ${cfg.sdExtraPrompt}` : prompt

  const headers = { 'Content-Type': 'application/json' }
  if (cfg.sdAuth) headers.Authorization = 'Basic ' + Buffer.from(cfg.sdAuth).toString('base64')

  const body = {
    prompt: fullPrompt,
    negative_prompt: cfg.sdNegative || '',
    steps: Number(cfg.sdSteps) || 25,
    cfg_scale: Number(cfg.sdCfg) || 7,
    sampler_name: cfg.sdSampler || 'Euler a',
    ...(cfg.sdScheduler ? { scheduler: cfg.sdScheduler } : {}),
    width: w,
    height: h
  }

  // Journalise le prompt réellement envoyé (avant l'appel, pour avoir la trace
  // même si la génération échoue ensuite).
  const entry = {
    provider: 'sd',
    prompt: fullPrompt,
    negative: body.negative_prompt,
    params: {
      sampler: body.sampler_name,
      scheduler: cfg.sdScheduler || '(défaut)',
      steps: body.steps,
      cfg: body.cfg_scale,
      size: `${w}x${h}`
    },
    status: 'ok'
  }

  const res = await fetch(`${base}/sdapi/v1/txt2img`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body)
  })
  if (!res.ok) {
    const t = await res.text().catch(() => res.statusText)
    entry.status = 'erreur ' + res.status
    logImage(entry)
    throw new Error(`Erreur ${res.status} : ${t}. (API activée avec --api ? URL correcte ?)`)
  }
  const json = await res.json()
  const b64 = json?.images?.[0]
  if (!b64) {
    entry.status = 'aucune image'
    logImage(entry)
    throw new Error('Aucune image renvoyée par Stable Diffusion.')
  }
  logImage(entry)
  return `data:image/png;base64,${b64}`
}

// Liste les samplers et schedulers disponibles sur le backend Stable Diffusion.
export async function listSdOptions(settings) {
  const base = (settings.image?.sdUrl || '').replace(/\/$/, '')
  if (!base) throw new Error('URL Stable Diffusion manquante.')
  const headers = {}
  if (settings.image?.sdAuth) {
    headers.Authorization = 'Basic ' + Buffer.from(settings.image.sdAuth).toString('base64')
  }
  async function get(path) {
    const res = await fetch(`${base}${path}`, { headers })
    if (!res.ok) throw new Error(`Erreur ${res.status} sur ${path}`)
    return res.json()
  }
  const samplers = (await get('/sdapi/v1/samplers')).map((s) => s.name)
  // /schedulers n'existe que sur Forge / versions récentes : on tolère l'absence.
  let schedulers = []
  try {
    schedulers = (await get('/sdapi/v1/schedulers')).map((s) => s.label || s.name)
  } catch {
    schedulers = []
  }
  return { samplers, schedulers }
}

export async function generateImage(prompt, settings) {
  if (!prompt || !prompt.trim()) throw new Error('Description vide.')
  const cfg = { ...(settings.image || {}) }
  // Le perso actif peut enrichir le prompt SD (positif/négatif) — utile pour un
  // LoRA propre à un personnage. On AJOUTE aux réglages globaux (tags qualité + LoRA perso).
  const persona = getActivePersona(settings)
  if (persona?.imagePositive) {
    cfg.sdExtraPrompt = [cfg.sdExtraPrompt, persona.imagePositive].filter(Boolean).join(', ')
  }
  if (persona?.imageNegative) {
    cfg.sdNegative = [cfg.sdNegative, persona.imageNegative].filter(Boolean).join(', ')
  }
  // SD se journalise lui-même (en détail). Pour les autres backends, on logue ici.
  if (cfg.provider !== 'sd') {
    logImage({
      provider: cfg.provider || 'openrouter',
      prompt,
      negative: '',
      params: { model: cfg.model || '', size: cfg.size || '' },
      status: 'envoyé'
    })
  }
  switch (cfg.provider) {
    case 'openai':
      return viaOpenAICompatible(prompt, cfg, settings, true)
    case 'custom':
      return viaOpenAICompatible(prompt, cfg, settings, false)
    case 'sd':
      return viaAutomatic1111(prompt, cfg)
    case 'openrouter':
    default:
      return viaOpenRouter(prompt, cfg, settings)
  }
}
