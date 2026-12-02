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
import { Onboarding } from './views/Onboarding'
import type { UpdateState } from '../shared/types'
import { installClickSounds, playSfx, setSfxEnabled } from './sfx'
import { Icon, Logo, type IconName } from './Icon'

type Tab = 'deposito' | 'hoje' | 'metas' | 'foco' | 'estudio' | 'placar' | 'config'

const TABS: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'deposito', label: 'Depósito', icon: 'deposito' },
  { id: 'hoje', label: 'Hoje', icon: 'hoje' },
  { id: 'metas', label: 'Metas', icon: 'metas' },
  { id: 'foco', label: 'Foco', icon: 'foco' },
  { id: 'estudio', label: 'Estúdio', icon: 'estudio' },
  { id: 'placar', label: 'Placar', icon: 'placar' },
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
  const [needName, setNeedName] = useState(false)
  const [upd, setUpd] = useState<UpdateState | null>(null)
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null)

  useEffect(() => {
    void window.api.getSettings().then((s) => setNeedName(!s.userName))
    void window.api.updateState().then(setUpd)
    const offUpd = window.api.onUpdate(setUpd)
    void window.api.getSettings().then((s) => setSfxEnabled(s.sounds !== false))
    const off = [installClickSounds(), window.api.onGoto((t) => setTab(t as Tab)), window.api.onSfx((k) => playSfx(k)), window.api.onChanged(() => void window.api.getSettings().then((s) => setSfxEnabled(s.sounds !== false)))]
    return () => [...off, offUpd].forEach((f) => f())
  }, [])

  useEffect(() => {
    if (!events) return
    if (prev.current !== null && events.length > prev.current) {
      const fresh = events.slice(prev.current)
      const pts = fresh.reduce((n, e) => n + e.points, 0)
      if (pts > 0) {
        playSfx('level')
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
      <div className="dragbar" />
      {needName && (
        <Onboarding
          onDone={(n) => {
            void window.api.saveSettings({ userName: n })
            setNeedName(false)
          }}
        />
      )}
      <nav className="side">
        <div className="brand">
          <Logo size={34} />
          <span>Clareza</span>
        </div>
        {TABS.map((t) => (
          <button key={t.id} className={'nav' + (tab === t.id ? ' on' : '')} onClick={() => setTab(t.id)}>
            <span className="ico">
              <Icon name={t.icon} size={20} />
            </span>
            {t.label}
            {t.id === 'deposito' && inbox > 0 && <span className="pill">{inbox}</span>}
          </button>
        ))}
        {upd?.status === 'ready' && (
          <button className="upd" onClick={() => void window.api.updateInstall()}>
            <b>Upgrade do sistema pronto</b>
            <span>Clique para reiniciar e instalar</span>
          </button>
        )}
      </nav>
      <main className="main" key={tab}>
        {tab === 'deposito' && <Deposito ideas={ideas} onOpen={setOpenId} />}
        {tab === 'hoje' && <Hoje ideas={ideas} goals={goals} onOpen={setOpenId} onGoals={() => setTab('metas')} />}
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
