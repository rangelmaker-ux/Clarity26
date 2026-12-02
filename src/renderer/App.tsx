import { useState } from 'react'
import { Capture } from './views/Capture'
import { Deposito } from './views/Deposito'
import { Hoje } from './views/Hoje'
import { Foco } from './views/Foco'
import { Estudio } from './views/Estudio'
import { Config } from './views/Config'
import { Drawer } from './views/Drawer'
import { useIdeas } from './lib'

type Tab = 'deposito' | 'hoje' | 'foco' | 'estudio' | 'config'

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'deposito', label: 'Depósito', icon: '◎' },
  { id: 'hoje', label: 'Hoje', icon: '☀' },
  { id: 'foco', label: 'Foco', icon: '◉' },
  { id: 'estudio', label: 'Estúdio', icon: '▶' },
  { id: 'config', label: 'Configurações', icon: '⚙' }
]

export function App(): JSX.Element {
  if (window.location.hash === '#capture') return <Capture />
  return <Shell />
}

function Shell(): JSX.Element {
  const [tab, setTab] = useState<Tab>('deposito')
  const [openId, setOpenId] = useState<string | null>(null)
  const [ideas] = useIdeas()
  const open = ideas.find((i) => i.id === openId) ?? null
  const inbox = ideas.filter((i) => i.status === 'inbox').length

  return (
    <div className="shell">
      <nav className="side">
        <div className="brand">Clareza</div>
        {TABS.map((t) => (
          <button key={t.id} className={'nav' + (tab === t.id ? ' on' : '')} onClick={() => setTab(t.id)}>
            <span className="ico">{t.icon}</span>
            {t.label}
            {t.id === 'deposito' && inbox > 0 && <span className="pill">{inbox}</span>}
          </button>
        ))}
        <div className="hint">
          Atalho global
          <br />
          <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>Espaço</kbd>
          <br />
          captura uma ideia de qualquer lugar.
        </div>
      </nav>
      <main className="main">
        {tab === 'deposito' && <Deposito ideas={ideas} onOpen={setOpenId} />}
        {tab === 'hoje' && <Hoje ideas={ideas} onOpen={setOpenId} />}
        {tab === 'foco' && <Foco ideas={ideas} />}
        {tab === 'estudio' && <Estudio ideas={ideas} onOpen={setOpenId} />}
        {tab === 'config' && <Config />}
      </main>
      {open && <Drawer idea={open} onClose={() => setOpenId(null)} />}
    </div>
  )
}
