// Worker de reconnaissance vocale (Whisper / Transformers.js v3+).
// Tourne hors du thread principal. Peut utiliser le GPU via WebGPU si dispo,
// avec repli automatique sur le CPU (WASM) en cas d'absence ou d'échec.
import { pipeline, env } from '@huggingface/transformers'

env.allowLocalModels = false
env.useBrowserCache = true
env.backends.onnx.wasm.numThreads = 1
env.backends.onnx.wasm.proxy = false

let current = null // { model, device }
let pipe = null
let loading = null

function pickDevice(accel) {
  if (accel === 'cpu') return 'wasm'
  if (accel === 'gpu') return 'webgpu'
  // 'auto' : GPU si WebGPU est exposé, sinon CPU
  return typeof navigator !== 'undefined' && navigator.gpu ? 'webgpu' : 'wasm'
}

async function build(model, device, onProgress) {
  const dtype = device === 'webgpu' ? 'fp32' : 'q8'
  return pipeline('automatic-speech-recognition', model, { device, dtype, progress_callback: onProgress })
}

async function load(model, accel, onProgress) {
  const device = pickDevice(accel)
  if (pipe && current && current.model === model && current.device === device) return pipe
  current = { model, device }
  pipe = null
  try {
    loading = build(model, device, onProgress)
    pipe = await loading
  } catch (err) {
    // Le GPU a échoué (driver, modèle, mémoire…) : on retombe proprement sur le CPU.
    if (device === 'webgpu') {
      current = { model, device: 'wasm' }
      loading = build(model, 'wasm', onProgress)
      pipe = await loading
    } else {
      loading = null
      throw err
    }
  }
  loading = null
  return pipe
}

self.onmessage = async (e) => {
  const { id, type, model, language, audio, accel } = e.data
  try {
    if (type === 'load') {
      await load(model, accel, (p) => self.postMessage({ id, type: 'progress', progress: p }))
      self.postMessage({ id, type: 'result', result: { device: current.device } })
    } else if (type === 'transcribe') {
      const p = await load(model, accel)
      const out = await p(audio, {
        language: language || undefined,
        task: 'transcribe',
        chunk_length_s: 30
      })
      self.postMessage({ id, type: 'result', result: { text: (out.text || '').trim(), device: current.device } })
    }
  } catch (err) {
    self.postMessage({ id, type: 'error', error: err?.message || String(err) })
  }
}
