import { useState } from 'react'
import { VIDEO_STAGES, type Idea } from '../../shared/types'
import { Calendario } from './Calendario'

export function Estudio({ ideas, onOpen }: { ideas: Idea[]; onOpen: (id: string) => void }): JSX.Element {
  const [text, setText] = useState('')
  const [over, setOver] = useState<string | null>(null)
  const [view, setView] = useState<'quadro' | 'calendario'>('quadro')
  const videos = ideas.filter((i) => i.destination === 'video' && i.status !== 'discarded')

  const add = async (): Promise<void> => {
    if (!text.trim()) return
    const idea = await window.api.addIdea(text)
    await window.api.updateIdea(idea.id, { destination: 'video', stage: 'Ideia', status: 'active' })
    setText('')
  }

  const move = (id: string, stage: string): void => {
    const v = videos.find((x) => x.id === id)
    void window.api.updateIdea(id, { stage, status: stage === 'Publicado' ? 'done' : 'active', ...(stage === 'Publicado' && v && !v.publishDate ? { publishDate: new Date().toISOString().slice(0, 10) } : {}) })
  }

  return (
    <div className="page wide">
      <h1>Estúdio</h1>
      <p className="sub">Da ideia ao vídeo publicado. Arraste os cartões entre as etapas.</p>
      <div className="dump slim">
        <input
          value={text}
          placeholder="Nova ideia de vídeo e Enter"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && void add()}
        />
        <button className="btn primary" onClick={() => void add()} disabled={!text.trim()}>
          Adicionar
        </button>
      </div>

      <div className="seg">
        <button className={view === 'quadro' ? 'on' : ''} onClick={() => setView('quadro')}>Quadro</button>
        <button className={view === 'calendario' ? 'on' : ''} onClick={() => setView('calendario')}>Calendário</button>
      </div>
      {view === 'calendario' ? <Calendario videos={videos} onOpen={onOpen} /> : (
      <div className="kanban">
        {VIDEO_STAGES.map((stage) => {
          const col = videos.filter((v) => (v.stage ?? 'Ideia') === stage)
          return (
            <div
              key={stage}
              className={'col' + (over === stage ? ' over' : '')}
              onDragOver={(e) => {
                e.preventDefault()
                setOver(stage)
              }}
              onDragLeave={() => setOver(null)}
              onDrop={(e) => {
                e.preventDefault()
                setOver(null)
                const id = e.dataTransfer.getData('text/plain')
                if (id) move(id, stage)
              }}
            >
              <div className="col-head">
                {stage} <span className="n">{col.length}</span>
              </div>
              {col.map((v) => (
                <div
                  key={v.id}
                  className={'kcard' + (v.cover || v.links?.some((l) => l.thumb) ? ' img' : '')}
                  style={(() => {
                    const im = v.cover || v.links?.find((l) => l.thumb)?.thumb
                    return im ? { backgroundImage: `url(${im})` } : undefined
                  })()}
                  draggable
                  onDragStart={(e) => e.dataTransfer.setData('text/plain', v.id)}
                  onClick={() => onOpen(v.id)}
                >
                  <div className="kbody">
                    {v.text}
                    {v.publishDate && <div className="kmeta">📅 {v.publishDate.slice(8)}/{v.publishDate.slice(5, 7)}</div>}
                    {v.steps.length > 0 && (
                      <div className="kmeta">
                        {v.steps.filter((s) => s.done).length}/{v.steps.length} passos
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )
        })}
      </div>
      )}
    </div>
  )
}
