import { useEffect, useRef, useState } from 'react'
import { rigLibrary } from '../lib/rigs.js'

const api = window.api.starCitizen
function legacy() {
  try {
    const old = JSON.parse(localStorage.getItem('lira-studio-rigs-v1'))
    if (Array.isArray(old))
      return old
        .filter((v) => typeof v?.name === 'string' && v.views?.length === 8)
        .map((v) => ({ ...v, legacy: true }))
  } catch {}
  return []
}
export function RigControls({ model, draft, notice, reload }) {
  const [rigs, set] = useState([]),
    [name, choose] = useState(''),
    [title, titleTo] = useState('')
  const [file, preview] = useState(null),
    [busy, wait] = useState(false)
  const lib = useRef(null)
  const selected = rigs.find((r) => r.name === name)
  const unavailable = !!draft || busy
  useEffect(() => {
    function recalled({ detail }) {
      if (detail.ok) choose(detail.name)
    }
    window.addEventListener('lira-rig', recalled)
    return () => window.removeEventListener('lira-rig', recalled)
  }, [])
  function refresh(state) {
    const current = state.items
    const all = [...current, ...legacy().filter((old) => !state.items.some((s) => s.name === old.name))]
    set(all)
    choose((prev) =>
      all.some((s) => s.name === prev)
        ? prev
        : all.find((s) => model && s.model === model)?.name || all[0]?.name || ''
    )
  }
  useEffect(() => {
    rigLibrary.then((m) => (lib.current = m))
    api.scene({ op: 'list' }).then(refresh)
  }, [])
  async function run(op) {
    const key = ['store', 'copy', 'import'].includes(op) ? title.trim() : name
    if (unavailable || !key) return
    if (op === 'restore' && selected.legacy) {
      try {
        lib.current.applyViews(selected.views)
        reload()
        notice('Ancienne configuration rappelée. Mémorise-la pour associer les écrans.')
      } catch {
        notice('Profil ou page introuvable.')
      }
      return
    }
    const replace = op === 'store' && rigs.some((x) => x.name === key && !x.legacy)
    if (replace && !confirm('Remplacer « ' + key + ' » par les postes actuels ?')) return
    if (op === 'remove' && !confirm('Retirer « ' + name + ' » et conserver les profils ?')) return
    if (
      op === 'link' &&
      rigs.some((x) => x.model === model) &&
      !confirm('Remplacer le rappel actuel de ' + model + ' ?')
    )
      return
    let created
    wait(true)
    try {
      if (op === 'copy' || op === 'import') {
        if (rigs.some((x) => x.name === key)) return notice('Choisis un nouveau nom pour la copie.')
        created = lib.current.makeCopy(key, op === 'import' ? file : selected, op === 'import')
      }
      const views = op === 'store' ? lib.current.captureViews() : created?.views
      const state = await api.scene({
        op,
        name: key,
        views,
        from: name,
        model,
        replace,
        placement: op === 'import' ? file.placement : undefined
      })
      if (!state?.items) throw Error()
      if (created && !state.items.some((r) => r.name === key)) created.rollback()
      refresh(state)
      if (state.items.some((r) => r.name === key)) {
        choose(key)
        if (op === 'import') preview(null)
        if (views) titleTo('')
      }
      if (op !== 'restore' || state.message !== 'Rappel en cours…') notice(state.message)
      reload()
    } catch {
      created?.rollback()
      notice('Opération impossible. Vérifie le stockage et les profils.')
    } finally {
      wait(false)
    }
  }
  async function exportFile() {
    try {
      const text = lib.current.archive(selected)
      const blob = new Blob([text], { type: 'application/json' })
      if (blob.size > 8 * 1024 * 1024) throw Error()
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = 'Lira-Deck-Configuration.json'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 30000)
    } catch {
      notice('Export impossible. Vérifie la taille et la présence des huit profils.')
    }
  }
  async function read(event) {
    const input = event.target,
      chosen = input.files?.[0]
    input.value = ''
    if (!chosen) return
    preview(null)
    try {
      if (chosen.size > 8 * 1024 * 1024) throw Error()
      preview(lib.current.unpack(await chosen.text()))
      titleTo('Configuration importée')
    } catch {
      notice('Fichier de configuration invalide ou trop volumineux.')
    }
  }
  return (
    <details name="deck-options" className="rigControls">
      <summary>Mes configurations</summary>
      <div>
        <b>Configurations par vaisseau</b>
        <p>
          {model ? 'En vol · ' + model : 'Connecte le jeu pour associer un vaisseau.'} Les huit postes, les
          fenêtres et les écrans réseau nommés sont regroupés ici.
        </p>
        <select
          aria-label="Configurations enregistrées"
          value={name}
          onChange={(e) => choose(e.target.value)}
        >
          {!rigs.length && <option value="">Aucune configuration</option>}
          {rigs.map((r) => (
            <option key={r.name} value={r.name}>
              {r.name}
              {r.model ? ' · ' + r.model : ''}
            </option>
          ))}
        </select>
        <button data-sc-scene="restore" disabled={!selected || unavailable} onClick={() => run('restore')}>
          Rappeler
        </button>
        {selected && (
          <>
            <p>
              {selected.legacy
                ? 'Ancienne configuration du Studio'
                : selected.local + ' fenêtres · ' + selected.remote + ' écrans réseau'}
              {selected.model ? ' · Automatique pour ' + selected.model : ''}
            </p>
            {!selected.legacy && (
              <>
                <button
                  data-sc-scene={selected.model ? 'unlink' : 'link'}
                  disabled={unavailable || (!model && !selected.model)}
                  onClick={() => run(selected.model ? 'unlink' : 'link')}
                >
                  {selected.model
                    ? 'Dissocier le vaisseau'
                    : model
                      ? 'Associer à ' + model
                      : 'Associer en jeu'}
                </button>
                <button data-sc-scene="remove" disabled={unavailable} onClick={() => run('remove')}>
                  Retirer
                </button>
              </>
            )}
          </>
        )}
        {selected && !selected.views && (
          <p>Ancienne disposition. Rappelle-la et mémorise-la à nouveau pour inclure les huit profils.</p>
        )}
        <b>{file ? 'Importer une copie' : 'Créer ou actualiser'}</b>
        <input
          aria-label="Nom de la configuration"
          placeholder="Nom de la configuration"
          maxLength={40}
          value={title}
          onChange={(e) => titleTo(e.target.value)}
        />
        {file ? (
          <>
            <button
              data-sc-scene="import"
              disabled={unavailable || !title.trim()}
              onClick={() => run('import')}
            >
              Importer
            </button>
            <p>
              8 nouveaux profils · {file.placement.windows.length} fenêtres · {file.placement.clients.length}{' '}
              navigateurs. Vérifie l’ordre des écrans avant de rappeler cette copie. Les actions sont exclues.
            </p>
            <button onClick={() => preview(null)}>Abandonner</button>
          </>
        ) : (
          <>
            <button
              data-sc-scene="store"
              disabled={unavailable || !title.trim()}
              onClick={() => run('store')}
            >
              Mémoriser
            </button>
            <button
              data-sc-scene="copy"
              disabled={unavailable || !selected?.views || selected.legacy || !title.trim()}
              onClick={() => run('copy')}
            >
              Dupliquer les 8 profils
            </button>
            <button disabled={unavailable || !selected?.views || selected.legacy} onClick={exportFile}>
              Exporter
            </button>
            <p>
              Copie indépendante sous un nouveau nom. Le fichier contient les dispositions et les libellés,
              sans actions ni autorisations.
            </p>
            <label>
              Importer un fichier
              <input type="file" accept=".json,application/json" onChange={read} />
            </label>
          </>
        )}
      </div>
    </details>
  )
}
