import { VIDEO_STAGES, type Idea } from '../../shared/types'

const HINTS: Record<string, [string, string]> = {
  Roteiro: ['Roteiro final', 'Cole ou escreva aqui o roteiro que você vai gravar.'],
  Gravação: ['Anotações da gravação', 'Local, equipamento, takes, o que lembrar na hora de gravar.'],
  Edição: ['Anotações da edição', 'Cortes, trilha, ajustes. Lembre: pouca edição.'],
  'Legenda e capa': ['Legenda, hashtags e capa', 'Escreva a legenda, as hashtags e a ideia da capa.'],
  Agendado: ['Observações do agendamento', 'Horário, plataforma, lembretes.'],
  Publicado: ['Link e resultado', 'Cole o link do post e anote como foi.']
}

/** Trilho com todas as etapas do vídeo dentro do próprio card. */
export function StageRail({ idea, view, onView, onSet }: { idea: Idea; view: string; onView: (s: string) => void; onSet: (s: string) => void }): JSX.Element {
  const cur = Math.max(0, VIDEO_STAGES.indexOf(idea.stage as (typeof VIDEO_STAGES)[number]))
  const vi = VIDEO_STAGES.indexOf(view as (typeof VIDEO_STAGES)[number])
  const next = VIDEO_STAGES[cur + 1]
  return (
    <div className="rail">
      <div className="rail-row">
        {VIDEO_STAGES.map((s, i) => (
          <button key={s} className={'rail-step' + (i < cur ? ' done' : '') + (i === cur ? ' cur' : '') + (i === vi ? ' view' : '')} onClick={() => onView(s)}>
            <i>{i < cur ? '✓' : i + 1}</i>
            <span>{s}</span>
          </button>
        ))}
      </div>
      <div className="rail-actions">
        {vi !== cur && (
          <button className="btn small" onClick={() => onSet(view)}>
            Definir “{view}” como etapa atual
          </button>
        )}
        {vi === cur && next && (
          <button className="btn small primary" onClick={() => { onSet(next); onView(next) }}>
            Concluir e ir para {next}
          </button>
        )}
      </div>
    </div>
  )
}

export function StageNotes({ idea, stage }: { idea: Idea; stage: string }): JSX.Element | null {
  const h = HINTS[stage]
  if (!h) return null
  return (
    <label className="stage-notes">
      {h[0]}
      <textarea
        key={idea.id + stage}
        defaultValue={idea.stageNotes?.[stage] ?? ''}
        placeholder={h[1]}
        rows={6}
        onBlur={(e) => {
          if (e.target.value === (idea.stageNotes?.[stage] ?? '')) return
          void window.api.updateIdea(idea.id, { stageNotes: { ...(idea.stageNotes ?? {}), [stage]: e.target.value } })
        }}
      />
    </label>
  )
}
