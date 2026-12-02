import { useEffect, useRef, useState } from 'react'
import { Capture } from './views/Capture'
import { Deposito } from './views/Deposito'
import { Hoje } from './views/Hoje'
import { Foco } from './views/Foco'
import { Estudio } from './views/Estudio'
import { Config } from './views/Config'
import { Drawer } from './views/Drawer'
import { useActivity, useGoals, useIdeas } from './lib'
import { Metas } from './views/Metas'
import { Placar } from './views/Placar'
import { Icon, Logo, type IconName } from './Icon'

type Tab = 'deposito' | 'hoje' | 'metas' | 'foco' | 'estudio' | 'placar' | 'config'

const TABS: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'deposito', label: 'Depósito', icon: 'deposito' },
  { id: 'hoje', label: 'Hoje', icon: 'hoje' },
  { id: 'metas', label: 'Metas', icon: 'target' },
  { id: 'foco', label: 'Foco', icon: 'foco' },
  { id: 'estudio', label: 'Estúdio', icon: 'estudio' },
  { id: 'placar', label: 'Placar', icon: 'trophy' },
  { id: 'config', label: 'Ajustes', icon: 'config' }
]

export function App(): JSX.Element {
  if (window.location.hash === '#capture') return <Capture />
  return <Shell />
}

function Shell(): JSX.Element {
  const [tab, setTab] = useState<Tab>('deposito')
  const [openId, setOpenId] = useState<string | null>(null)
  const [ideas] = useIdeas()
  const [goals] = useGoals()
  const [events] = useActivity()
  const prev = useRef<number | null>(null)
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null)

  useEffect(() => {
    if (!events) return
    if (prev.current !== null && events.length > prev.current) {
      const fresh = events.slice(prev.current)
      const pts = fresh.reduce((n, e) => n + e.points, 0)
      if (pts > 0) {
        setToast({ id: Date.now(), text: `+${pts} XP · ${fresh[fresh.length - 1].label}` })
        setTimeout(() => setToast(null), 2600)
      }
    }
    prev.current = events.length
  }, [events])
  const open = ideas.find((i) => i.id === openId) ?? null
  const inbox = ideas.filter((i) => i.status === 'inbox').length

  return (
    <div className="shell">
      <nav className="side">
        <div className="brand">
          <Logo size={34} />
          <span>Clareza</span>
        </div>
        {TABS.map((t) => (
          <button key={t.id} className={'nav' + (tab === t.id ? ' on' : '')} onClick={() => setTab(t.id)}>
            <span className="ico">
              <Icon name={t.icon} />
            </span>
            {t.label}
            {t.id === 'deposito' && inbox > 0 && <span className="pill">{inbox}</span>}
          </button>
        ))}
        <div className="hint">
          <b>Captura rápida</b>
          <div>
            <kbd>Ctrl</kbd> <kbd>Alt</kbd> <kbd>Espaço</kbd>
          </div>
          de qualquer lugar do Windows
        </div>
      </nav>
      <main className="main" key={tab}>
        {tab === 'deposito' && <Deposito ideas={ideas} onOpen={setOpenId} />}
        {tab === 'hoje' && <Hoje ideas={ideas} onOpen={setOpenId} />}
        {tab === 'metas' && <Metas goals={goals} />}
        {tab === 'foco' && <Foco ideas={ideas} />}
        {tab === 'estudio' && <Estudio ideas={ideas} onOpen={setOpenId} />}
        {tab === 'placar' && <Placar goals={goals} events={events ?? []} />}
        {tab === 'config' && <Config />}
      </main>
      {toast && (
        <div className="toast" key={toast.id}>
          <span className="toast-star">✦</span> {toast.text}
        </div>
      )}
      {open && <Drawer idea={open} onClose={() => setOpenId(null)} />}
    </div>
  )
}
