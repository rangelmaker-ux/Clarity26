import { useMemo, useState } from 'react'
import type { ActivityEvent, Goal } from '../../shared/types'
import { attributes, last7, rankOf, score, streaks, totalXp, totals, type Scope } from '../period'
import { Icon } from '../Icon'

const SCOPES: { id: Scope; label: string }[] = [
  { id: 'day', label: 'Hoje' },
  { id: 'week', label: 'Semana' },
  { id: 'month', label: 'Mês' }
]

export function Placar({ goals, events }: { goals: Goal[]; events: ActivityEvent[] }): JSX.Element {
  const [scope, setScope] = useState<Scope>('week')
  const xp = totalXp(events)
  const rank = rankOf(xp)
  const sc = useMemo(() => score(goals, events, scope), [goals, events, scope])
  const st = useMemo(() => streaks(events), [events])
  const bars = useMemo(() => last7(events), [events])
  const tot = useMemo(() => totals(events), [events])
  const attrs = useMemo(() => attributes(events, st.best), [events, st.best])
  const max = Math.max(10, ...bars.map((b) => b.points))
  const recent = [...events].filter((e) => e.points > 0).slice(-6).reverse()

  const verdict =
    sc.wins === 0 && sc.proc === 0
      ? 'Placar zerado. Cumpra uma meta e abra o jogo.'
      : sc.wins > sc.proc
        ? 'Você está ganhando! Continue assim.'
        : sc.wins === sc.proc
          ? 'Empate. Faça uma meta agora e desempate.'
          : 'A procrastinação está na frente. Negocie: comece só 2 minutos.'

  return (
    <div className="page">
      <h1>Placar</h1>
      <p className="sub">O resultado de tudo o que você tirou da cabeça e executou.</p>

      <div className="rank-card">
        <div className="rank-badge">
          <b>{rank.name}</b>
        </div>
        <div className="rank-main">
          <div className="rank-name">
            Rank {rank.name} <small>{rank.title}</small>
          </div>
          <div className="rank-bar">
            <div style={{ width: `${rank.pct}%` }} />
          </div>
          <div className="status-msg">
            {xp} XP {rank.next ? `· faltam ${rank.toNext} XP para o rank ${rank.next}` : '· rank máximo'}
          </div>
        </div>
        <div className="streak" title="Dias seguidos com pelo menos uma conquista">
          <Icon name="flame" size={22} />
          <b>{st.current}</b>
          <span>dias seguidos</span>
          <small>recorde {st.best}</small>
        </div>
      </div>

      <div className="vs-head">
        <h2 className="h2">Você × Procrastinação</h2>
        <div className="seg small">
          {SCOPES.map((s) => (
            <button key={s.id} className={scope === s.id ? 'on' : ''} onClick={() => setScope(s.id)}>
              {s.label}
            </button>
          ))}
        </div>
      </div>
      <div className="vs">
        <div className={'vs-side you' + (sc.wins >= sc.proc && sc.wins > 0 ? ' lead' : '')}>
          <span>Você</span>
          <b key={sc.wins}>{sc.wins}</b>
          <small>metas cumpridas e ideias entregues</small>
        </div>
        <div className="vs-x">×</div>
        <div className={'vs-side proc' + (sc.proc > sc.wins ? ' lead' : '')}>
          <span>Procrastinação</span>
          <b key={sc.proc}>{sc.proc}</b>
          <small>
            {sc.missed} metas do dia perdidas · {sc.delays} adiamentos
          </small>
        </div>
      </div>
      <div className="verdict">{verdict}</div>

      <h2 className="h2">Atributos</h2>
      <div className="attrs">
        {attrs.map((a) => (
          <div key={a.key} className="attr">
            <span>{a.label}</span>
            <b>{a.value}</b>
            <div className="mini wide">
              <div style={{ width: `${((a.value % 10) / 10) * 100}%` }} />
            </div>
            <small>nv. {Math.floor(a.value / 10) + 1}</small>
          </div>
        ))}
      </div>

      <h2 className="h2">Últimos 7 dias</h2>
      <div className="bars">
        {bars.map((b) => (
          <div key={b.key} className={'bar' + (b.today ? ' today' : '')} title={`${b.points} XP`}>
            <div className="bar-fill" style={{ height: `${Math.max(4, (b.points / max) * 100)}%`, opacity: b.points ? 1 : 0.25 }} />
            <span>{b.label}</span>
          </div>
        ))}
      </div>

      <div className="stats">
        <div><b>{tot.steps}</b><span>passos feitos</span></div>
        <div><b>{tot.goals}</b><span>metas cumpridas</span></div>
        <div><b>{tot.ideas}</b><span>ideias entregues</span></div>
        <div><b>{tot.focusMin}</b><span>min de foco</span></div>
      </div>

      {recent.length > 0 && (
        <>
          <h2 className="h2">Últimas conquistas</h2>
          <div className="list">
            {recent.map((e) => (
              <div key={e.id} className="row static">
                <div className="row-main">
                  <div className="row-text">{e.label}</div>
                </div>
                <span className="xp">+{e.points} XP</span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
