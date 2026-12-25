import { useEffect, useState } from 'react'
import { Field } from './settingsUI.jsx'
import { useT } from '../lib/i18n.js'

// Connexion au Star Fleet du joueur, pour la carte du tableau de vol. Lecture seule.
export default function StarFleet() {
  const t = useT()
  const [url, setUrl] = useState('')
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [status, setStatus] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function check(force) {
    const result = await window.api.starFleet.status(force)
    setStatus(result)
    setUrl((typed) => typed || result.url)
    setError(result.error || '')
  }
  useEffect(() => void check(), [])

  async function run(action) {
    setBusy(true)
    setError('')
    try {
      await action()
    } finally {
      setBusy(false)
    }
  }
  function connect(event) {
    event.preventDefault()
    return run(async () => {
      const result = await window.api.starFleet.login({ url, identifier, password })
      setPassword('')
      if (!result.ok) return setError(result.error)
      await check()
    })
  }
  const disconnect = () =>
    run(async () => {
      const { revoked } = await window.api.starFleet.logout()
      setStatus({ connected: false })
      if (!revoked)
        setError('Déconnecté de ce PC, mais Star Fleet n’a pas confirmé. Vérifie les appareils connectés dans ton compte Star Fleet.')
    })

  return (
    <>
      {status?.connected ? (
        <div className="space-y-3">
          <p className="text-sm">{status.account ? t('✓ Connecté : {name}', { name: status.account }) : t('✓ Connecté')}</p>
          {status.ships && (
            <p className="text-xs text-lira-muted">
              {t('Vaisseaux : {ships} · Routes : {routes}', { ships: status.count, routes: status.routes.length })}
            </p>
          )}
          <p className="text-xs text-lira-muted">
            {t('Pour l’afficher : ouvre un tableau de vol, touche le nom de la vue en haut à droite, puis Modifier la disposition → Ajouter un module → Star Fleet.')}
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="persona-btn" disabled={busy} onClick={() => run(() => check(true))}>
              {t('Actualiser')}
            </button>
            <button type="button" className="persona-btn" disabled={busy} onClick={disconnect}>
              {t('Déconnecter')}
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={connect} className="space-y-4">
          <Field label={t('Adresse de l’API Star Fleet')}>
            <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…/api/v1" className="input" />
          </Field>
          <p className="text-xs text-lira-muted">
            {t('Demande-la à la personne qui gère Star Fleet dans ta corporation.')}
          </p>
          <Field label={t('Pseudo, e-mail ou handle RSI')}>
            <input value={identifier} onChange={(e) => setIdentifier(e.target.value)} autoComplete="off" className="input" />
          </Field>
          <Field label={t('Mot de passe')}>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="off"
              className="input"
            />
          </Field>
          <p className="text-xs text-lira-muted">{t('Le mot de passe sert une seule fois et n’est pas enregistré.')}</p>
          <button type="submit" className="persona-btn" disabled={busy || !url || !identifier || !password}>
            {busy ? t('Connexion…') : t('Se connecter')}
          </button>
        </form>
      )}
      {error && (
        <p role="alert" className="text-xs text-red-400">
          {t.message(error)}
        </p>
      )}
      <p className="text-xs text-lira-muted">
        {t('Lecture seule : Lira Deck ne modifie rien dans Star Fleet. La carte s’affiche seulement sur ce PC, jamais sur un écran réseau.')}
      </p>
    </>
  )
}
