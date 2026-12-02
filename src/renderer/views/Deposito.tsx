import { useMemo, useState } from 'react'
import { DESTINATIONS, type Idea, type Status } from '../../shared/types'
import { fmtDate } from '../lib'

const FILTERS: { id: Status; label: string }[] = [
  { id: 'inbox', label: 'Caixa de entrada' },
  { id: 'maturing', label: 'Maturando' },
  { id: 'active', label: 'Em andamento' },
  { id: 'done', label: 'Entregues' },
  { id: 'discarded', label: 'Descartadas' }
]

export function Deposito({ ideas, onOpen }: { ideas: Idea[]; onOpen: (id: string) => void }): JSX.Element {
  const [text, setText] = useState('')
  const [filter, setFilter] = useState<Status>('inbox')
  const [query, setQuery] = useState('')

  const list = useMemo(
    () =>
      ideas.filter(
        (i) => i.status === filter && (!query || i.text.toLowerCase().includes(query.toLowerCase()))
      ),
    [ideas, filter, query]
  )
  const resurface = useMemo(() => {
    const m = ideas.filter((i) => i.status === 'maturing')
    return m.length ? m[Math.floor(Math.random() * m.length)] : null
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ideas.length])

  const add = async (): Promise<void> => {
    if (!text.trim()) return
    await window.api.addIdea(text)
    setText('')
    setFilter('inbox')
  }

  return (
    <div className="page">
      <h1>Depósito</h1>
      <p className="sub">Tire da cabeça agora, organize depois. Nada aqui precisa estar pronto.</p>

      <div className="dump">
        <textarea
          value={text}
          placeholder="Despeje uma ideia… (Ctrl+Enter para guardar)"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) void add()
          }}
        />
        <button className="btn primary" onClick={() => void add()} disabled={!text.trim()}>
          Guardar
        </button>
      </div>

      {resurface && filter !== 'maturing' && (
        <div className="resurface" onClick={() => onOpen(resurface.id)}>
          <b>Lembra dessa?</b> {resurface.text}
        </div>
      )}

      <div className="bar">
        <div className="chips">
          {FILTERS.map((f) => (
            <button key={f.id} className={'chip' + (filter === f.id ? ' on' : '')} onClick={() => setFilter(f.id)}>
              {f.label} <span className="n">{ideas.filter((i) => i.status === f.id).length}</span>
            </button>
          ))}
        </div>
        <input className="search" placeholder="Buscar…" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>

      {list.length === 0 && <div className="empty">Nada por aqui.</div>}
      <div className="list">
        {list.map((i) => (
          <div key={i.id} className="row" onClick={() => onOpen(i.id)}>
            <div className="row-main">
              <div className="row-text">{i.text}</div>
              <div className="row-meta">
                {fmtDate(i.createdAt)}
                {i.destination && <span className="tag">{DESTINATIONS[i.destination]}</span>}
                {i.steps.length > 0 && (
                  <span>
                    {i.steps.filter((s) => s.done).length}/{i.steps.length} passos
                  </span>
                )}
              </div>
            </div>
            <div className="row-actions" onClick={(e) => e.stopPropagation()}>
              {i.status === 'inbox' && (
                <>
                  <button className="btn" onClick={() => void window.api.updateIdea(i.id, { status: 'maturing' })}>
                    Maturar
                  </button>
                  <button className="btn primary" onClick={() => onOpen(i.id)}>
                    Transformar em passos
                  </button>
                </>
              )}
              {i.status === 'maturing' && (
                <button className="btn primary" onClick={() => onOpen(i.id)}>
                  Transformar em passos
                </button>
              )}
              {i.status !== 'discarded' && i.status !== 'done' && (
                <button className="btn ghost" onClick={() => void window.api.updateIdea(i.id, { status: 'discarded' })}>
                  Descartar
                </button>
              )}
              {(i.status === 'discarded' || i.status === 'done') && (
                <button className="btn" onClick={() => void window.api.updateIdea(i.id, { status: 'inbox' })}>
                  Restaurar
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
