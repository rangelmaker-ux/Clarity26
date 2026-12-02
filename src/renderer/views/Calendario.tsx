import { useState } from 'react'
import type { Idea } from '../../shared/types'
import { dayKey } from '../period'
import { playSfx } from '../sfx'

const NAMES = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom']

export function Calendario({ videos, onOpen }: { videos: Idea[]; onOpen: (id: string) => void }): JSX.Element {
  const [cur, setCur] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1))
  const [over, setOver] = useState<string | null>(null)
  const today = dayKey()
  const first = new Date(cur.getFullYear(), cur.getMonth(), 1)
  const lead = (first.getDay() + 6) % 7
  const days = new Date(cur.getFullYear(), cur.getMonth() + 1, 0).getDate()
  const cells: (string | null)[] = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => dayKey(new Date(cur.getFullYear(), cur.getMonth(), i + 1)))]
  while (cells.length % 7) cells.push(null)
  const unscheduled = videos.filter((v) => !v.publishDate && v.stage !== 'Publicado')

  const schedule = (id: string, date: string | null): void => {
    const v = videos.find((x) => x.id === id)
    if (!v) return
    const early = ['Ideia', 'Roteiro', 'Gravação', 'Edição', 'Legenda e capa'].includes(v.stage ?? 'Ideia')
    void window.api.updateIdea(id, date ? { publishDate: date, ...(early ? { stage: 'Agendado' } : {}) } : { publishDate: '' })
  }
  const drop = (e: React.DragEvent, date: string | null): void => {
    e.preventDefault()
    setOver(null)
    const id = e.dataTransfer.getData('text/plain')
    if (id) schedule(id, date)
  }
  const isDone = (v: Idea): boolean => v.stage === 'Publicado' || v.status === 'done'
  const rise = (v: Idea): void => {
    playSfx('level')
    void window.api.updateIdea(v.id, { publishDate: today, stage: 'Agendado', status: 'active' })
  }
  const chip = (v: Idea, draggable = true): JSX.Element => {
    const past = !!v.publishDate && v.publishDate < today
    const ok = isDone(v)
    const failed = past && !ok
    const cls = 'cal-chip' + (ok ? ' done' : '') + (past && ok ? ' past ok' : '') + (failed ? ' past fail' : '')
    return (
      <div key={v.id} className={cls} draggable={draggable} onDragStart={(e) => e.dataTransfer.setData('text/plain', v.id)} onClick={() => onOpen(v.id)} title={v.text}>
        <span className="cal-chip-t">
          {(v.cover || v.links?.find((l) => l.thumb)?.thumb) && <span className="cal-thumb" style={{ backgroundImage: `url(${v.cover || v.links?.find((l) => l.thumb)?.thumb})` }} />}
          {past && <i className={'seal ' + (ok ? 'ok' : 'fail')}>{ok ? '✓' : '✕'}</i>}
          {v.text}
        </span>
        {failed && (
          <button
            className="rise"
            onClick={(e) => {
              e.stopPropagation()
              rise(v)
            }}
          >
            Erga-se
          </button>
        )}
      </div>
    )
  }

  return (
    <div>
      <div className="cal-head">
        <button className="btn small" onClick={() => setCur(new Date(cur.getFullYear(), cur.getMonth() - 1, 1))}>‹</button>
        <b className="cal-title">{cur.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</b>
        <button className="btn small" onClick={() => setCur(new Date(cur.getFullYear(), cur.getMonth() + 1, 1))}>›</button>
        <button className="btn small ghost" onClick={() => setCur(new Date(new Date().getFullYear(), new Date().getMonth(), 1))}>Hoje</button>
      </div>
      <div className="cal-grid">
        {NAMES.map((n) => (
          <div key={n} className="cal-dow">{n}</div>
        ))}
        {cells.map((k, i) =>
          k ? (
            <div
              key={k}
              className={'cal-day' + (k === today ? ' today' : '') + (k < today ? ' pastday' : '') + (over === k ? ' over' : '')}
              onDragOver={(e) => { e.preventDefault(); setOver(k) }}
              onDragLeave={() => setOver(null)}
              onDrop={(e) => drop(e, k)}
            >
              <span className="cal-n">{Number(k.slice(8))}</span>
              {videos.filter((v) => v.publishDate === k).map((v) => chip(v))}
            </div>
          ) : (
            <div key={'e' + i} className="cal-day empty" />
          )
        )}
      </div>
      <div className="cal-pool" onDragOver={(e) => e.preventDefault()} onDrop={(e) => drop(e, null)}>
        <div className="col-head">Sem data <span className="n">{unscheduled.length}</span></div>
        <div className="cal-pool-list">
          {unscheduled.length === 0 ? <span className="status-msg">Tudo agendado.</span> : unscheduled.map((v) => chip(v))}
        </div>
        <div className="status-msg">Arraste um vídeo para um dia para agendar. Arraste de volta aqui para tirar a data.</div>
      </div>
    </div>
  )
}
