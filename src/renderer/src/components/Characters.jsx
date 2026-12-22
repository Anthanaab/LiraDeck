import { useState } from 'react'
import Personas from './Personas.jsx'
import Lore from './Lore.jsx'
import { useT } from '../lib/i18n.js'

const TABS = [
  ['personas', 'Personnalités'],
  ['lore', 'Bibliothèques de lore']
]

export default function Characters({ settings, onSave }) {
  const t = useT()
  const [tab, setTab] = useState('personas')
  const tabs = (
    <nav className="work-tabs" aria-label={t('Personnages')}>
      {TABS.map(([key, label]) => (
        <button key={key} type="button" aria-pressed={tab === key} onClick={() => setTab(key)}>
          {t(label)}
        </button>
      ))}
    </nav>
  )
  return tab === 'lore' ? (
    <Lore settings={settings} onSave={onSave} tabs={tabs} onPersonas={() => setTab('personas')} />
  ) : (
    <Personas settings={settings} onSave={onSave} tabs={tabs} />
  )
}
