import { useRef, type CSSProperties, type ReactNode } from 'react'
import { DESTINATIONS, type Idea } from '../shared/types'
import { fmtDate } from './lib'
import { Icon } from './Icon'

export function Row({ title, count, children, hint }: { title: string; count: number; children: ReactNode; hint?: string }): JSX.Element {
  const ref = useRef<HTMLDivElement>(null)
  const scroll = (d: number): void => ref.current?.scrollBy({ left: d * 520, behavior: 'smooth' })
  return (
    <section className="rail">
      <div className="rail-head">
        <h2>
          {title} <span className="n">{count}</span>
        </h2>
        {hint && <span className="rail-hint">{hint}</span>}
      </div>
      <div className="rail-wrap">
        <button className="arrow left" onClick={() => scroll(-1)} aria-label="Anterior">
          <Icon name="left" />
        </button>
        <div className="rail-track" ref={ref}>
          {children}
        </div>
        <button className="arrow right" onClick={() => scroll(1)} aria-label="Próximo">
          <Icon name="right" />
        </button>
      </div>
    </section>
  )
}

export function IdeaCard({
  idea,
  index,
  onOpen,
  actions
}: {
  idea: Idea
  index: number
  onOpen: (id: string) => void
  actions?: ReactNode
}): JSX.Element {
  const done = idea.steps.filter((s) => s.done).length
  const pct = idea.steps.length ? (done / idea.steps.length) * 100 : 0
  return (
    <article
      className={'poster g-' + (idea.destination ?? 'none')}
      style={{ ['--i' as string]: Math.min(index, 8) } as CSSProperties}
      onClick={() => onOpen(idea.id)}
    >
      <div className="poster-top">
        <span className="poster-tag">{idea.destination ? DESTINATIONS[idea.destination] : 'Ideia solta'}</span>
        <span className="poster-date">{fmtDate(idea.createdAt)}</span>
      </div>
      <p className="poster-text">{idea.text}</p>
      <div className="poster-foot">
        {idea.steps.length > 0 ? (
          <div className="mini">
            <div style={{ width: `${pct}%` }} />
          </div>
        ) : (
          <span className="poster-hint">sem passos ainda</span>
        )}
        {idea.steps.length > 0 && (
          <span className="poster-steps">
            {done}/{idea.steps.length}
          </span>
        )}
      </div>
      {actions && (
        <div className="poster-actions" onClick={(e) => e.stopPropagation()}>
          {actions}
        </div>
      )}
    </article>
  )
}
