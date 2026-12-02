import type { Goal, Idea } from '../../shared/types'
import { Missao } from './Missao'
import { beep, todayStr } from '../lib'

const MAX = 3

export function Hoje({ ideas, goals, onOpen, onGoals }: { ideas: Idea[]; goals: Goal[]; onOpen: (id: string) => void; onGoals: () => void }): JSX.Element {
  const t = todayStr()
  const today = ideas.filter((i) => i.todayDate === t && i.status !== 'discarded')
  const open = today.filter((i) => i.status !== 'done')
  const candidates = ideas.filter((i) => i.status === 'active' && i.todayDate !== t)
  const doneSteps = today.reduce((n, i) => n + i.steps.filter((s) => s.done).length, 0)
  const totalSteps = today.reduce((n, i) => n + i.steps.length, 0)

  const toggle = (idea: Idea, id: string): void => {
    const steps = idea.steps.map((s) => (s.id === id ? { ...s, done: !s.done } : s))
    if (steps.find((s) => s.id === id)?.done) beep()
    void window.api.updateIdea(idea.id, { steps })
  }

  return (
    <div className="page">
      <Missao goals={goals} onGoals={onGoals} />
      <h1>Hoje</h1>
      <p className="sub">
        {new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })} — no máximo {MAX} coisas. O resto pode esperar.
      </p>

      {totalSteps > 0 && (
        <div className="progress">
          <div style={{ width: `${(doneSteps / totalSteps) * 100}%` }} />
          <span>
            {doneSteps} de {totalSteps} passos feitos
          </span>
        </div>
      )}

      {open.length === 0 && <div className="empty">Nada escolhido para hoje. Escolha até {MAX} ideias abaixo.</div>}
      {open.map((i) => (
        <div key={i.id} className="card">
          <div className="card-head">
            <b onClick={() => onOpen(i.id)} className="link">
              {i.text}
            </b>
            <button className="btn ghost" onClick={() => void window.api.updateIdea(i.id, { todayDate: undefined })}>
              Tirar de hoje
            </button>
          </div>
          {i.steps.length === 0 && (
            <button className="btn" onClick={() => onOpen(i.id)}>
              Criar passos
            </button>
          )}
          {i.steps.map((s) => (
            <div key={s.id} className={'step' + (s.done ? ' done' : '')}>
              <input type="checkbox" checked={s.done} onChange={() => toggle(i, s.id)} />
              <span>{s.text}</span>
            </div>
          ))}
        </div>
      ))}

      {open.length < MAX && candidates.length > 0 && (
        <>
          <div className="section-title">Escolher para hoje</div>
          <div className="list">
            {candidates.map((i) => (
              <div key={i.id} className="row">
                <div className="row-main" onClick={() => onOpen(i.id)}>
                  <div className="row-text">{i.text}</div>
                </div>
                <button className="btn primary" onClick={() => void window.api.updateIdea(i.id, { todayDate: t })}>
                  ＋ Hoje
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
