import { useMemo, useState } from 'react'
import type { Idea } from '../../shared/types'
import { IdeaCard, Row } from '../components'
import { Mic } from '../Mic'
import { Icon } from '../Icon'

export function Deposito({ ideas, onOpen }: { ideas: Idea[]; onOpen: (id: string) => void }): JSX.Element {
  const [text, setText] = useState('')
  const [query, setQuery] = useState('')
  const [archive, setArchive] = useState(false)
  const [saved, setSaved] = useState(false)

  const by = (status: Idea['status']): Idea[] =>
    ideas.filter((i) => i.status === status && (!query || i.text.toLowerCase().includes(query.toLowerCase())))
  const inbox = by('inbox')
  const maturing = by('maturing')
  const active = by('active')
  const done = by('done')
  const discarded = by('discarded')

  const resurface = useMemo(() => {
    const m = ideas.filter((i) => i.status === 'maturing')
    return m.length ? m[Math.floor(Math.random() * m.length)] : null
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ideas.length])

  const add = async (): Promise<void> => {
    if (!text.trim()) return
    await window.api.addIdea(text)
    setText('')
    setSaved(true)
    setTimeout(() => setSaved(false), 1400)
  }

  const upd = (id: string, p: Partial<Idea>): void => void window.api.updateIdea(id, p)
  const empty = ideas.length === 0

  return (
    <div className="page wide">
      <header className="hero">
        <div className="orb o1" />
        <div className="orb o2" />
        <div className="hero-in">
          <h1>O que está na sua cabeça?</h1>
          <p className="sub">Despeje agora, organize depois. Nada aqui precisa estar pronto.</p>
          <div className="dump">
            <textarea
              value={text}
              placeholder="Escreva uma ideia, do jeito que vier…"
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  void add()
                }
              }}
            />
            <Mic organize onText={(t) => setText((x) => (x ? x + '\n' : '') + t)} />
            <button className={'btn primary glow' + (saved ? ' ok' : '')} onClick={() => void add()} disabled={!text.trim()}>
              <Icon name={saved ? 'check' : 'send'} /> {saved ? 'Guardado' : 'Guardar'}
            </button>
          </div>
          <div className="dump-hint">Enter guarda · Shift+Enter quebra linha</div>
        </div>
      </header>

      {resurface && (
        <div className="resurface" onClick={() => onOpen(resurface.id)}>
          <Icon name="bulb" size={20} />
          <div>
            <b>Lembra dessa?</b>
            <span>{resurface.text}</span>
          </div>
        </div>
      )}

      <div className="toolbar">
        <input className="search" placeholder="Buscar nas ideias…" value={query} onChange={(e) => setQuery(e.target.value)} />
        <button className="btn ghost" onClick={() => setArchive((a) => !a)}>
          <Icon name="archive" /> {archive ? 'Esconder arquivo' : 'Ver arquivo'}
        </button>
      </div>

      {empty && (
        <div className="empty-hero">
          <Icon name="sparkle" size={28} />
          <p>Seu depósito está vazio. Comece despejando a primeira ideia acima.</p>
        </div>
      )}

      {inbox.length > 0 && (
        <Row title="Caixa de entrada" count={inbox.length} hint="ideias novas esperando você">
          {inbox.map((i, k) => (
            <IdeaCard
              key={i.id}
              idea={i}
              index={k}
              onOpen={onOpen}
              actions={
                <>
                  <button className="btn small primary" onClick={() => onOpen(i.id)}>
                    <Icon name="sparkle" size={15} /> Passos
                  </button>
                  <button className="btn small" onClick={() => upd(i.id, { status: 'maturing' })}>
                    <Icon name="moon" size={15} /> Maturar
                  </button>
                  <button className="btn small ghost" title="Descartar" onClick={() => upd(i.id, { status: 'discarded' })}>
                    <Icon name="trash" size={15} />
                  </button>
                </>
              }
            />
          ))}
        </Row>
      )}
      {maturing.length > 0 && (
        <Row title="Maturando" count={maturing.length} hint="deixe descansar, sem pressa">
          {maturing.map((i, k) => (
            <IdeaCard
              key={i.id}
              idea={i}
              index={k}
              onOpen={onOpen}
              actions={
                <button className="btn small primary" onClick={() => onOpen(i.id)}>
                  <Icon name="sparkle" size={15} /> Transformar em passos
                </button>
              }
            />
          ))}
        </Row>
      )}
      {active.length > 0 && (
        <Row title="Em andamento" count={active.length}>
          {active.map((i, k) => (
            <IdeaCard key={i.id} idea={i} index={k} onOpen={onOpen} />
          ))}
        </Row>
      )}
      {archive && done.length > 0 && (
        <Row title="Entregues" count={done.length} hint="o que já saiu da cabeça e virou realidade">
          {done.map((i, k) => (
            <IdeaCard key={i.id} idea={i} index={k} onOpen={onOpen} />
          ))}
        </Row>
      )}
      {archive && discarded.length > 0 && (
        <Row title="Descartadas" count={discarded.length}>
          {discarded.map((i, k) => (
            <IdeaCard
              key={i.id}
              idea={i}
              index={k}
              onOpen={onOpen}
              actions={
                <button className="btn small" onClick={() => upd(i.id, { status: 'inbox' })}>
                  <Icon name="refresh" size={15} /> Restaurar
                </button>
              }
            />
          ))}
        </Row>
      )}
    </div>
  )
}
