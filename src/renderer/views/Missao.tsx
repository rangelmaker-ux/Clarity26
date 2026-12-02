import { useEffect, useState } from 'react'
import type { Goal } from '../../shared/types'
import { dayKey, msToMidnight } from '../period'

const clock = (ms: number): string => {
  const s = Math.max(0, Math.floor(ms / 1000))
  const p = (n: number): string => String(n).padStart(2, '0')
  return `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`
}

export function Missao({ goals, onGoals }: { goals: Goal[]; onGoals: () => void }): JSX.Element {
  const [left, setLeft] = useState(msToMidnight())
  useEffect(() => {
    const t = setInterval(() => setLeft(msToMidnight()), 1000)
    return () => clearInterval(t)
  }, [])
  const today = dayKey()
  const list = goals.filter((g) => g.period === 'day' && g.periodKey === today && !g.discarded)
  const done = list.filter((g) => g.doneAt).length
  const pending = list.length - done
  const urgent = left < 3 * 3600 * 1000 && pending > 0

  return (
    <div className={'quest' + (urgent ? ' urgent' : '')}>
      <div className="quest-head">
        <span className="quest-tag">[ MISSÃO DIÁRIA ]</span>
        <span className="quest-time" title="Tempo até a virada do dia">{clock(left)}</span>
      </div>
      {list.length === 0 ? (
        <div className="quest-empty">
          Nenhuma missão definida para hoje.
          <button className="btn small primary" onClick={onGoals}>Criar metas do dia</button>
        </div>
      ) : (
        <>
          <ul className="quest-list">
            {list.map((g) => (
              <li key={g.id} className={g.doneAt ? 'ok' : g.startedAt ? 'run' : ''}>
                <span className="quest-box">{g.doneAt ? '✓' : g.startedAt ? '▶' : ''}</span>
                <span className="quest-name">{g.title}</span>
                <span className="quest-meta">{g.target > 1 ? `${g.progress}/${g.target}` : g.doneAt ? 'concluída' : g.startedAt ? 'em andamento' : 'pendente'}</span>
              </li>
            ))}
          </ul>
          <div className="quest-foot">
            <span>{done}/{list.length} concluídas</span>
            <span className="quest-penalty">Falha: +{pending || 1} ponto{pending > 1 ? 's' : ''} para a Procrastinação</span>
          </div>
        </>
      )}
    </div>
  )
}
