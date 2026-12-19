import { useEffect, useRef } from 'react'
import * as PIXI from 'pixi.js'
import { Live2DModel } from 'pixi-live2d-display/cubism4'
import { lipSyncLevel } from '../lib/speech.js'
import { useT } from '../lib/i18n.js'

// pixi-live2d-display a besoin de PIXI exposé globalement + d'un ticker partagé
// pour animer les modèles (respiration, clignement, physique) automatiquement.
// PIXI génère ses shaders via eval : le CSP du renderer autorise 'unsafe-eval'.
window.PIXI = PIXI
if (Live2DModel.registerTicker) Live2DModel.registerTicker(PIXI.Ticker)

// Construit l'URL de chargement d'un modèle. URL web = chargée directement ;
// chemin disque = servi via le protocole liramodel:// (contourne file:// / CORS).
export function modelUrl(absPath) {
  if (!absPath) return ''
  if (/^https?:\/\//i.test(absPath)) return absPath
  const fwd = absPath.replace(/\\/g, '/')
  return 'liramodel://local/' + encodeURI(fwd).replace(/^\/+/, '')
}

// Mots-clés pour relier nos 8 émotions aux noms d'expressions du modèle (variables
// selon les modèles). Meilleur effort : si rien ne matche, on ne change rien.
const EXP_KEYWORDS = {
  neutral: ['neutral', 'normal', 'default'],
  joy: ['happy', 'joy', 'smile', 'fun', 'laugh', 'glad'],
  sad: ['sad', 'cry', 'sorrow', 'tear', 'depress'],
  angry: ['angry', 'anger', 'mad', 'rage'],
  surprised: ['surprise', 'shock', 'astonish'],
  love: ['love', 'blush', 'shy', 'heart'],
  thinking: ['think', 'serious', 'calm'],
  smug: ['smug', 'smirk', 'wink', 'tease', 'evil']
}

function applyEmotion(model, emotion) {
  try {
    const defs = model?.internalModel?.settings?.expressions || []
    if (!defs.length || !emotion) return
    const kws = EXP_KEYWORDS[emotion] || [emotion]
    const found = defs.find((d) => kws.some((k) => (d.Name || '').toLowerCase().includes(k)))
    if (found) model.expression(found.Name)
    else if (emotion === 'neutral') model.expression() // expression par défaut/aléatoire
  } catch {
    /* le modèle n'a pas d'expressions : on ignore */
  }
}

// Cubism 4 : paramètre standard d'ouverture de la bouche.
const MOUTH_PARAM = 'ParamMouthOpenY'

export default function Live2DStage({ modelPath, scale = 1, emotion, className, onError }) {
  const t = useT()
  const containerRef = useRef(null)
  const modelRef = useRef(null)

  useEffect(() => {
    const container = containerRef.current
    if (!modelPath || !container) return
    if (!window.Live2DCubismCore) {
      onError?.(t('Runtime Live2D (Cubism Core) introuvable.'))
      return
    }

    let destroyed = false
    let app = null
    let model = null
    let ro = null
    let mouthTick = null

    const rect = container.getBoundingClientRect()
    const w0 = Math.max(64, Math.round(rect.width) || 240)
    const h0 = Math.max(64, Math.round(rect.height) || 320)
    try {
      app = new PIXI.Application({
        width: w0,
        height: h0,
        backgroundAlpha: 0,
        antialias: true,
        autoDensity: true,
        resolution: window.devicePixelRatio || 1
      })
      app.view.style.width = '100%'
      app.view.style.height = '100%'
      container.appendChild(app.view)
    } catch (e) {
      onError?.(e?.message || String(e))
      return
    }

    const fit = () => {
      if (!model || !app) return
      const W = app.renderer.width / app.renderer.resolution
      const H = app.renderer.height / app.renderer.resolution
      const mw = model.internalModel?.width || model.width || 1
      const mh = model.internalModel?.height || model.height || 1
      const s = Math.min(W / mw, H / mh) * scale
      model.scale.set(s)
      model.x = W / 2
      model.y = H / 2
    }

    // Le regard / la tête suivent la souris (même hors du canvas, pour l'effet).
    const onMove = (e) => {
      if (!model || !app) return
      const r = app.view.getBoundingClientRect()
      model.focus(e.clientX - r.left, e.clientY - r.top)
    }

    Live2DModel.from(modelUrl(modelPath), { autoInteract: false })
      .then((m) => {
        if (destroyed) {
          try {
            m.destroy()
          } catch {
            /* ignore */
          }
          return
        }
        model = m
        modelRef.current = m
        m.anchor.set(0.5, 0.5)
        app.stage.addChild(m)
        fit()
        applyEmotion(m, emotion)
        window.addEventListener('pointermove', onMove)

        // Lip-sync : à chaque frame, ouvre la bouche selon l'amplitude de la voix.
        mouthTick = () => {
          const v = lipSyncLevel()
          try {
            m.internalModel.coreModel.setParameterValueById(MOUTH_PARAM, v)
          } catch {
            /* paramètre absent sur ce modèle */
          }
        }
        PIXI.Ticker.shared.add(mouthTick)
      })
      .catch((e) => {
        console.error('[live2d] échec du chargement', e)
        onError?.(e?.message || String(e))
      })

    ro = new ResizeObserver(() => {
      if (!app) return
      const r = container.getBoundingClientRect()
      if (r.width > 0 && r.height > 0) {
        app.renderer.resize(r.width, r.height)
        fit()
      }
    })
    ro.observe(container)

    return () => {
      destroyed = true
      modelRef.current = null
      window.removeEventListener('pointermove', onMove)
      if (mouthTick) {
        try {
          PIXI.Ticker.shared.remove(mouthTick)
        } catch {
          /* ignore */
        }
      }
      try {
        ro?.disconnect()
      } catch {
        /* ignore */
      }
      try {
        app?.destroy(true, { children: true, texture: true, baseTexture: true })
      } catch {
        /* ignore */
      }
    }
  }, [modelPath, scale])

  // Change l'expression du modèle quand l'émotion classée change.
  useEffect(() => {
    if (modelRef.current) applyEmotion(modelRef.current, emotion)
  }, [emotion])

  return <div ref={containerRef} className={className} />
}
