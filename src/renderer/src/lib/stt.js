// Reconnaissance vocale locale via Whisper (Transformers.js, WASM).
// La transcription tourne dans un Web Worker (stt.worker.js) pour NE PAS geler
// l'interface pendant le calcul. Repli sur le thread principal si le worker
// échoue (ex. environnement restreint), pour ne jamais casser la dictée.
// Le modèle se télécharge une fois puis est mis en cache : hors-ligne ensuite.

let worker = null
let reqId = 0
const pending = new Map()

function getWorker() {
  if (worker) return worker
  worker = new Worker(new URL('./stt.worker.js', import.meta.url), { type: 'module' })
  worker.onmessage = (e) => {
    const { id, type } = e.data
    const p = pending.get(id)
    if (!p) return
    if (type === 'progress') {
      p.onProgress?.(e.data.progress)
    } else if (type === 'result') {
      pending.delete(id)
      p.resolve(e.data.result)
    } else if (type === 'error') {
      pending.delete(id)
      p.reject(new Error(e.data.error))
    }
  }
  worker.onerror = (e) => teardownWorker(new Error(e.message || 'Worker STT en échec'))
  return worker
}

// Détruit le worker et rejette tout ce qui est en attente : repart propre au
// prochain appel (recrée un worker neuf).
function teardownWorker(err) {
  for (const [, p] of pending) p.reject(err)
  pending.clear()
  try {
    worker?.terminate()
  } catch {
    // ignore
  }
  worker = null
}

function callWorker(type, payload, onProgress, transfer) {
  const id = ++reqId
  // Garde-fou anti-blocage : un chargement de modèle (téléchargement) peut être
  // long mais doit PROGRESSER ; la transcription doit être rapide. Si rien ne
  // bouge pendant le délai, on abandonne au lieu de rester coincé à jamais
  // (sinon « transcription en cours » bloque toutes les dictées suivantes).
  const stallMs = type === 'load' ? 120000 : 90000
  return new Promise((resolve, reject) => {
    let timer
    const settleResolve = (v) => {
      clearTimeout(timer)
      resolve(v)
    }
    const settleReject = (e) => {
      clearTimeout(timer)
      reject(e)
    }
    const arm = () => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        if (pending.has(id)) {
          pending.delete(id)
          teardownWorker(new Error('Délai dépassé (modèle vocal). Réessaie.'))
        }
      }, stallMs)
    }
    pending.set(id, {
      resolve: settleResolve,
      reject: settleReject,
      onProgress: (p) => {
        arm() // chaque progrès réarme le minuteur (un téléchargement lent reste OK)
        onProgress?.(p)
      }
    })
    arm()
    getWorker().postMessage({ id, type, ...payload }, transfer || [])
  })
}

// Device réellement utilisé par la dernière opération ('webgpu' | 'wasm' | null).
let activeDevice = null
export function getActiveDevice() {
  return activeDevice
}

// --- Repli sur le thread principal (si le worker est indisponible) ----------
let fallback = false
let fbModel = null
let fbPipe = null
let fbLoading = null

async function fbLoad(model, onProgress) {
  if (fbPipe && fbModel === model) return fbPipe
  if (fbLoading && fbModel === model) return fbLoading
  fbModel = model
  fbLoading = (async () => {
    const { pipeline, env } = await import('@huggingface/transformers')
    env.allowLocalModels = false
    env.useBrowserCache = true
    env.backends.onnx.wasm.numThreads = 1
    env.backends.onnx.wasm.proxy = false
    // Repli = CPU (WASM) : simple et fiable quand le worker est indisponible.
    const p = await pipeline('automatic-speech-recognition', model, { device: 'wasm', dtype: 'q8', progress_callback: onProgress })
    fbPipe = p
    fbLoading = null
    activeDevice = 'wasm'
    return p
  })()
  return fbLoading
}

export async function loadSTT(model = 'Xenova/whisper-base', accel = 'auto', onProgress) {
  if (!fallback) {
    try {
      const res = await callWorker('load', { model, accel }, onProgress)
      activeDevice = res?.device || null
      return res
    } catch (err) {
      console.warn('[stt] worker indisponible, repli sur le thread principal :', err?.message || err)
      fallback = true
    }
  }
  return fbLoad(model, onProgress)
}

export async function transcribe(float32Audio, { model, language, accel = 'auto' } = {}) {
  if (!fallback) {
    try {
      const result = await callWorker(
        'transcribe',
        { model, language, accel, audio: float32Audio },
        undefined,
        [float32Audio.buffer]
      )
      activeDevice = result?.device || activeDevice
      return (result?.text || '').trim()
    } catch (err) {
      console.warn('[stt] transcription worker en échec, repli :', err?.message || err)
      fallback = true
      // float32Audio.buffer a pu être transféré : on ne peut pas le réutiliser ici.
      // L'appelant relancera une dictée ; le repli servira aux suivantes.
      throw err
    }
  }
  const p = await fbLoad(model)
  const out = await p(float32Audio, {
    language: language || undefined,
    task: 'transcribe',
    chunk_length_s: 30
  })
  return (out.text || '').trim()
}
