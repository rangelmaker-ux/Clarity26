import { useState } from 'react'
import { VIDEO_STAGES, type Idea } from '../../shared/types'
import { Mic } from '../Mic'
import { Calendario } from './Calendario'

export function Estudio({ ideas, onOpen }: { ideas: Idea[]; onOpen: (id: string) => void }): JSX.Element {
  const [text, setText] = useState('')
  const [view, setView] = useState<'quadro' | 'calendario'>('quadro')
  const videos = ideas.filter((i) => i.destination === 'video' && i.status !== 'discarded')

  const add = async (): Promise<void> => {
    if (!text.trim()) return
    const idea = await window.api.addIdea(text)
    await window.api.updateIdea(idea.id, { destination: 'video', stage: 'Ideia', status: 'active' })
    setText('')
  }

  return (
    <div className="page wide">
      <h1>Estúdio</h1>
      <p className="sub">Cada card é um vídeo e leva todas as etapas dentro: ideia, roteiro, gravação, edição, legenda e capa, agendado e publicado.</p>
      <div className="dump slim">
        <input
          value={text}
          placeholder="Nova ideia de vídeo e Enter"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && void add()}
        />
        <Mic organize onText={(t) => setText((x) => (x ? x + ' ' : '') + t)} />
        <button className="btn primary" onClick={() => void add()} disabled={!text.trim()}>
          Adicionar
        </button>
      </div>

      <div className="seg">
        <button className={view === 'quadro' ? 'on' : ''} onClick={() => setView('quadro')}>Painel</button>
        <button className={view === 'calendario' ? 'on' : ''} onClick={() => setView('calendario')}>Calendário</button>
      </div>
      {view === 'calendario' ? <Calendario videos={videos} onOpen={onOpen} /> : (
      <div className="posters-wrap">
        {[
          ['Em produção', videos.filter((v) => (v.stage ?? 'Ideia') !== 'Publicado')],
          ['Publicados', videos.filter((v) => v.stage === 'Publicado')]
        ].map(([title, list]) => {
          const items = list as Idea[]
          if (items.length === 0 && title === 'Publicados') return null
          return (
            <section key={title as string}>
              <div className="row-title">
                {title as string} <span className="n">{items.length}</span>
              </div>
              <div className="posters">
                {items.map((v) => {
                  const im = v.cover || v.links?.find((l) => l.thumb)?.thumb
                  const cur = Math.max(0, VIDEO_STAGES.indexOf((v.stage ?? 'Ideia') as (typeof VIDEO_STAGES)[number]))
                  return (
                    <div key={v.id} className={'poster' + (im ? ' has-img' : '')} style={im ? { backgroundImage: `url(${im})` } : undefined} onClick={() => onOpen(v.id)}>
                      <div className="poster-shade">
                        <div className="poster-stage">{v.stage ?? 'Ideia'}</div>
                        <div className="poster-title">{v.text}</div>
                        <div className="poster-bar">
                          {VIDEO_STAGES.map((st, i) => (
                            <i key={st} className={i < cur ? 'done' : i === cur ? 'cur' : ''} title={st} />
                          ))}
                        </div>
                        {v.publishDate && <div className="kmeta">📅 {v.publishDate.slice(8)}/{v.publishDate.slice(5, 7)}</div>}
                      </div>
                    </div>
                  )
                })}
                {title === 'Em produção' && items.length === 0 && <span className="status-msg">Nenhum vídeo em produção. Adicione uma ideia acima.</span>}
              </div>
            </section>
          )
        })}
      </div>
      )}
    </div>
  )
}
