import { useEffect, useState } from 'react'
import type { Goal, Period } from '../../shared/types'
import { PERIODS, periodKey, periodLabel } from '../period'
import { Icon } from '../Icon'

const ESTIMATES: { v: number; l: string }[] = [
  { v: 0, l: 'Sem tempo' }, { v: 15, l: '15 min' }, { v: 30, l: '30 min' }, { v: 60, l: '1 h' },
  { v: 120, l: '2 h' }, { v: 300, l: '5 h' }, { v: 1440, l: '1 dia' }
]
const fmtMin = (m: number): string => (m >= 1440 ? `${Math.round(m / 1440)} dia` : m >= 60 ? `${Math.round((m / 60) * 10) / 10} h` : `${m} min`)
const fmtClock = (ms: number): string => {
  const s = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(s / 3600), mi = Math.floor((s % 3600) / 60), se = s % 60
  return `${h ? h + ':' : ''}${String(mi).padStart(h ? 2 : 1, '0')}:${String(se).padStart(2, '0')}`
}

const XP: Record<Period, number> = { day: 30, week: 100, month: 300, year: 1000 }

export function Metas({ goals }: { goals: Goal[] }): JSX.Element {
  const [period, setPeriod] = useState<Period>('day')
  const [title, setTitle] = useState('')
  const [target, setTarget] = useState(1)
  const [nego, setNego] = useState<Goal | null>(null)
  const [est, setEst] = useState(0)
  const [now, setNow] = useState(Date.now())

  const running = goals.some((g) => g.startedAt && !g.doneAt && !g.discarded)
  useEffect(() => {
    if (!running) return
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [running])

  const key = periodKey(period)
  const mine = goals.filter((g) => g.period === period && !g.discarded)
  const current = mine.filter((g) => g.periodKey === key)
  const behind = mine.filter((g) => g.periodKey < key && !g.doneAt)
  const done = current.filter((g) => g.doneAt).length
  const pct = current.length ? (done / current.length) * 100 : 0
  const info = PERIODS.find((p) => p.id === period)!

  const add = async (): Promise<void> => {
    if (!title.trim()) return
    await window.api.addGoal({ title, period, periodKey: key, target, estimateMin: est || undefined })
    setTitle('')
    setTarget(1)
  }
  const bump = (g: Goal, d: number): void => void window.api.updateGoal(g.id, { progress: g.progress + d })

  return (
    <div className="page">
      <h1>Metas</h1>
      <p className="sub">O que precisa ser feito, no tamanho certo: hoje, na semana, no mês ou no ano.</p>

      <div className="seg">
        {PERIODS.map((p) => (
          <button key={p.id} className={period === p.id ? 'on' : ''} onClick={() => setPeriod(p.id)}>
            {p.label}
          </button>
        ))}
      </div>

      <div className="goal-head">
        <div>
          <div className="goal-period">{periodLabel(period)}</div>
          <div className="status-msg">
            {current.length === 0 ? 'Nenhuma meta ainda' : `${done} de ${current.length} cumpridas`} · cada meta {info.singular} vale +{XP[period]} XP
          </div>
        </div>
        <div className="goal-ring" style={{ ['--p' as string]: `${pct}%` } as React.CSSProperties}>
          <span>{Math.round(pct)}%</span>
        </div>
      </div>

      <div className="dump slim goal-add">
        <input value={title} placeholder={`Nova meta ${info.singular}…`} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && void add()} />
        <select className="est" value={est} onChange={(e) => setEst(Number(e.target.value))} title="Quanto tempo essa meta vai levar">
          {ESTIMATES.map((o) => (
            <option key={o.v} value={o.v}>{o.l}</option>
          ))}
        </select>
        <label className="times" title="Quantas vezes (ex.: postar 5 vídeos)">
          <input type="number" min={1} max={999} value={target} onChange={(e) => setTarget(Math.max(1, Number(e.target.value) || 1))} />
          <span>vez(es)</span>
        </label>
        <button className="btn primary" disabled={!title.trim()} onClick={() => void add()}>
          <Icon name="plus" size={16} /> Adicionar
        </button>
      </div>

      {current.length === 0 && (
        <div className="empty">
          <Icon name="target" size={22} />
          <div>Defina uma meta pequena e concreta. Melhor uma meta cumprida do que dez no papel.</div>
        </div>
      )}
      <div className="goals">
        {current.map((g, i) => {
          const isDone = Boolean(g.doneAt)
          return (
            <div key={g.id} className={'goal' + (isDone ? ' done' : '')} style={{ ['--i' as string]: i } as React.CSSProperties}>
              {g.target === 1 ? (
                <input type="checkbox" className="gcheck" checked={isDone} onChange={() => bump(g, isDone ? -1 : 1)} />
              ) : (
                <div className="counter">
                  <button onClick={() => bump(g, -1)} disabled={g.progress === 0}>−</button>
                  <b>
                    {g.progress}/{g.target}
                  </b>
                  <button onClick={() => bump(g, 1)} disabled={isDone}>+</button>
                </div>
              )}
              <div className="goal-main">
                <div className="goal-title">{g.title}</div>
                {g.target > 1 && (
                  <div className="mini wide">
                    <div style={{ width: `${(g.progress / g.target) * 100}%` }} />
                  </div>
                )}
              </div>
              {!isDone && (
                g.startedAt ? (
                  <span className={'clock' + (g.estimateMin && now - Date.parse(g.startedAt) > g.estimateMin * 60000 ? ' over' : '')} title="Cronômetro em andamento">
                    {fmtClock(now - Date.parse(g.startedAt))}
                    {g.estimateMin ? ` / ${fmtMin(g.estimateMin)}` : ''}
                  </span>
                ) : (
                  <button className="btn small primary" onClick={() => void window.api.updateGoal(g.id, { startedAt: new Date().toISOString() })}>
                    ▶ Começar{g.estimateMin ? ` · ${fmtMin(g.estimateMin)}` : ''}
                  </button>
                )
              )}
              {isDone && g.spentMin ? <span className="status-msg">levou {fmtMin(g.spentMin)}</span> : null}
              <span className="xp">+{XP[g.period]} XP</span>
              <button className="x show" title="Apagar meta" onClick={() => void window.api.removeGoal(g.id)}>
                <Icon name="x" size={15} />
              </button>
            </div>
          )
        })}
      </div>

      {behind.length > 0 && (
        <>
          <h2 className="h2">Ficaram para trás</h2>
          <p className="hint-line">Sem culpa. Que tal negociar com a procrastinação?</p>
          <div className="goals">
            {behind.map((g) => (
              <div key={g.id} className="goal late">
                <div className="goal-main">
                  <div className="goal-title">{g.title}</div>
                  <div className="status-msg">{g.startedAt ? 'começou e não terminou' : 'nem começou'} · de {g.periodKey}</div>
                </div>
                <button className="btn small primary" onClick={() => setNego(g)}>
                  Negociar
                </button>
              </div>
            ))}
          </div>
        </>
      )}

      {nego && (
        <div className="player-overlay" onClick={() => setNego(null)}>
          <div className="nego" onClick={(e) => e.stopPropagation()}>
            <div className="nego-quote">“{nego.title}”</div>
            <p className="sub">A procrastinação quer essa meta de volta pra ela. Qual é a sua jogada?</p>
            <button
              className="offer win"
              onClick={() => {
                void window.api.completeGoal(nego.id, true)
                setNego(null)
              }}
            >
              <b>Cumprir agora</b>
              <span>Marca como feita e rende +50% de XP de bônus. Ponto pra você.</span>
            </button>
            <button
              className="offer"
              onClick={() => {
                void window.api.delayGoal(nego.id, key)
                setNego(null)
              }}
            >
              <b>Trazer para {info.singular === 'do dia' ? 'hoje' : 'o período atual'}</b>
              <span>Sem bônus, e a procrastinação ganha 1 ponto no placar.</span>
            </button>
            <button
              className="offer"
              onClick={() => {
                void window.api.updateGoal(nego.id, { discarded: true })
                setNego(null)
              }}
            >
              <b>Soltar essa meta</b>
              <span>Nem tudo merece ficar. Some da lista, sem pontos para ninguém.</span>
            </button>
            <button className="btn ghost" onClick={() => setNego(null)}>
              Pensar mais um pouco
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
