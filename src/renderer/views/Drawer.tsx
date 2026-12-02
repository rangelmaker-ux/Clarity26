import { useEffect, useState } from 'react'
import { DESTINATIONS, VIDEO_STAGES, type Destination, type Idea, type Step } from '../../shared/types'
import { beep, todayStr } from '../lib'
import { playSfx, startLoading, stopLoading } from '../sfx'
import { Icon } from '../Icon'
import { Mic } from '../Mic'
import { Refs } from './Refs'
import { Rich, Viral } from './Viral'
import { StageNotes, StageRail } from './StagePanel'

function setCoverFromFile(id: string, file: File | undefined): void {
  if (!file || !file.type.startsWith('image/')) return
  // createImageBitmap lê o arquivo direto (blob: URLs são bloqueadas pela política de segurança do app)
  void createImageBitmap(file)
    .then((bmp) => {
      const k = Math.min(1, 640 / bmp.width)
      const c = document.createElement('canvas')
      c.width = Math.round(bmp.width * k)
      c.height = Math.round(bmp.height * k)
      c.getContext('2d')?.drawImage(bmp, 0, 0, c.width, c.height)
      void window.api.updateIdea(id, { cover: c.toDataURL('image/jpeg', 0.82) })
    })
    .catch(() => undefined)
}

function Cover({ idea }: { idea: Idea }): JSX.Element {
  const pick = (file: File | undefined): void => setCoverFromFile(idea.id, file)
  return (
    <div className="cover-row">
      {idea.cover ? <div className="cover-prev" style={{ backgroundImage: `url(${idea.cover})` }} /> : <div className="cover-prev empty">sem imagem</div>}
      <div className="cover-info">
        <div className="cover-t">Imagem do card</div>
        <div className="cover-s">Um print do vídeo para você bater o olho e lembrar. Aparece no quadro do Estúdio. Dica: copie o print e aperte Ctrl+V aqui na ideia.</div>
        <div className="actions">
          <label className="btn small">
            Escolher print
            <input type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
          </label>
          {idea.cover && (
            <button className="btn small ghost" onClick={() => void window.api.updateIdea(idea.id, { cover: undefined })}>
              Remover
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export function Drawer({ idea, onClose }: { idea: Idea; onClose: () => void }): JSX.Element {
  const [text, setText] = useState(idea.text)
  const [notes, setNotes] = useState(idea.notes)
  const [newStep, setNewStep] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [refined, setRefined] = useState('')
  const [refining, setRefining] = useState(false)
  const [view, setView] = useState(idea.stage ?? 'Ideia')

  useEffect(() => {
    setText(idea.text)
    setNotes(idea.notes)
    setRefined('')
    setView(idea.stage ?? 'Ideia')
  }, [idea.id]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (idea.destination !== 'video') return
    const onPaste = (e: ClipboardEvent): void => {
      const f = Array.from(e.clipboardData?.files ?? []).find((x) => x.type.startsWith('image/'))
      if (f) {
        e.preventDefault()
        setCoverFromFile(idea.id, f)
      }
    }
    document.addEventListener('paste', onPaste)
    return () => document.removeEventListener('paste', onPaste)
  }, [idea.id, idea.destination])

  const patch = (p: Partial<Idea>): void => void window.api.updateIdea(idea.id, p)
  const setSteps = (steps: Step[]): void => patch({ steps })

  const run = async (fn: () => Promise<unknown>): Promise<void> => {
    setBusy(true)
    setMsg('')
    startLoading()
    try {
      await fn()
    } catch (e) {
      playSfx('warn')
      setMsg(e instanceof Error ? e.message.replace(/^Error invoking remote method '[^']+': (Error: )?/, '') : String(e))
    } finally {
      stopLoading()
      setBusy(false)
    }
  }

  const toggle = (id: string): void => {
    const steps = idea.steps.map((s) => (s.id === id ? { ...s, done: !s.done } : s))
    if (steps.find((s) => s.id === id)?.done) beep()
    setSteps(steps)
  }

  const chooseDestination = (d: Destination | ''): void => {
    if (!d) return patch({ destination: undefined, stage: undefined })
    patch({ destination: d, stage: d === 'video' ? idea.stage ?? 'Ideia' : undefined })
  }

  const isVideo = idea.destination === 'video'
  const setStage = (stage: string): void =>
    patch({
      stage,
      status: stage === 'Publicado' ? 'done' : 'active',
      ...(stage === 'Publicado' && !idea.publishDate ? { publishDate: todayStr() } : {})
    })

  const allDone = idea.steps.length > 0 && idea.steps.every((s) => s.done)

  return (
    <div className="overlay" onClick={onClose}>
      <aside className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-head">
          <span className="status">{idea.status}</span>
          <button className="btn ghost" onClick={onClose}>
            <Icon name="x" size={16} /> Fechar
          </button>
        </div>

        <textarea className="title" value={text} onChange={(e) => setText(e.target.value)} onBlur={() => text !== idea.text && patch({ text })} />
        {isVideo ? (
          <>
            <div className="field-row">
          <label>
            Vai virar
            <select value={idea.destination ?? ''} onChange={(e) => chooseDestination(e.target.value as Destination | '')}>
              <option value="">— escolher —</option>
              {Object.entries(DESTINATIONS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
        </div>

            <StageRail idea={idea} view={view} onView={setView} onSet={setStage} />
            {refined && (
            <div className="refined">
              <div className="refined-head">
                <b>Lapidado com IA</b>
                <button className="btn small ghost" onClick={() => setRefined('')}>
                  Fechar
                </button>
              </div>
              <div className="refined-body"><Rich text={refined} /></div>
              <div className="refined-foot">Também foi adicionado ao fim das suas Notas.</div>
            </div>
          )}


            {view === 'Ideia' && (
              <>
            <textarea
              className="notes"
              placeholder={idea.destination === 'video' ? 'Notas: que tipo de vídeo é e sobre o que fala…' : 'Notas, referências, links…'}
              value={notes}
              ref={(el) => {
                if (el) {
                  el.style.height = 'auto'
                  el.style.height = Math.min(el.scrollHeight + 4, 420) + 'px'
                }
              }}
              onChange={(e) => setNotes(e.target.value)}
              onBlur={() => notes !== idea.notes && patch({ notes })}
            />


                <div className="mic-line">
                  <Mic organize onText={(t) => { const m = notes + (notes ? '\n' : '') + t; setNotes(m); patch({ notes: m }) }} />
                  <span>Falar em vez de digitar: a fala vira texto organizado nas notas.</span>
                </div>
                <Cover idea={idea} />
                <Refs idea={idea} />
              </>
            )}
            {view === 'Roteiro' && (
              <>
                <Viral idea={idea} />
                <StageNotes idea={idea} stage="Roteiro" />
              </>
            )}
            {view === 'Agendado' && (
              <>
                <label className="stage-notes">
                  Publicar em
                  <input type="date" value={idea.publishDate ?? ''} onChange={(ev) => patch({ publishDate: ev.target.value })} />
                </label>
                <StageNotes idea={idea} stage="Agendado" />
              </>
            )}
            {['Gravação', 'Edição', 'Legenda e capa', 'Publicado'].includes(view) && <StageNotes idea={idea} stage={view} />}
          </>
        ) : (
          <>
        <textarea
          className="notes"
          placeholder={idea.destination === 'video' ? 'Notas: que tipo de vídeo é e sobre o que fala…' : 'Notas, referências, links…'}
          value={notes}
          ref={(el) => {
            if (el) {
              el.style.height = 'auto'
              el.style.height = Math.min(el.scrollHeight + 4, 420) + 'px'
            }
          }}
          onChange={(e) => setNotes(e.target.value)}
          onBlur={() => notes !== idea.notes && patch({ notes })}
        />

        {refined && (
          <div className="refined">
            <div className="refined-head">
              <b>Lapidado com IA</b>
              <button className="btn small ghost" onClick={() => setRefined('')}>
                Fechar
              </button>
            </div>
            <div className="refined-body"><Rich text={refined} /></div>
            <div className="refined-foot">Também foi adicionado ao fim das suas Notas.</div>
          </div>
        )}

        <div className="field-row">
          <label>
            Vai virar
            <select value={idea.destination ?? ''} onChange={(e) => chooseDestination(e.target.value as Destination | '')}>
              <option value="">— escolher —</option>
              {Object.entries(DESTINATIONS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
        </div>
            <Refs idea={idea} />
          </>
        )}

        <div className="section-title">
          Passos
          <span className="actions">
            <button
              className="btn"
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  await window.api.aiSteps(idea.id)
                  if (idea.status === 'inbox' || idea.status === 'maturing') patch({ status: 'active' })
                })
              }
            >
              <Icon name="sparkle" size={16} /> {busy ? 'Gerando…' : idea.steps.length ? 'Mais passos com IA' : 'Gerar passos'}
            </button>
          </span>
        </div>
        {msg && <div className="err">{msg}</div>}

        <div className="steps">
          {idea.steps.map((s) => (
            <div key={s.id} className={'step' + (s.done ? ' done' : '')}>
              <input type="checkbox" checked={s.done} onChange={() => toggle(s.id)} />
              <span>{s.text}</span>
              <button className="x" title="Remover" onClick={() => setSteps(idea.steps.filter((x) => x.id !== s.id))}>
                ✕
              </button>
            </div>
          ))}
          <input
            className="add-step"
            placeholder="Adicionar passo e Enter"
            value={newStep}
            onChange={(e) => setNewStep(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && newStep.trim()) {
                setSteps([...idea.steps, { id: crypto.randomUUID(), text: newStep.trim(), done: false }])
                setNewStep('')
              }
            }}
          />
        </div>

        <div className="drawer-foot">
          <button className="btn" disabled={busy} onClick={() =>
              void run(async () => {
                setRefining(true)
                try {
                  const r = (await window.api.aiRefine(idea.id)).trim()
                  if (!r) throw new Error('A IA não devolveu nada. Tente de novo.')
                  const merged = notes + (notes ? '\n\n' : '') + r
                  setNotes(merged)
                  patch({ notes: merged })
                  setRefined(r)
                } finally {
                  setRefining(false)
                }
              })
            }>
            {refining ? 'Lapidando…' : 'Lapidar com IA'}
          </button>
          {msg && <div className="err" style={{ flexBasis: '100%' }}>{msg}</div>}
          {idea.todayDate === todayStr() ? (
            <button className="btn" onClick={() => patch({ todayDate: undefined })}>
              Tirar de Hoje
            </button>
          ) : (
            <button
              className="btn"
              onClick={() => patch({ todayDate: todayStr(), status: idea.status === 'inbox' || idea.status === 'maturing' ? 'active' : idea.status })}
            >
              Colocar em Hoje
            </button>
          )}
          {idea.status !== 'done' ? (
            <button className={'btn' + (allDone ? ' primary' : '')} onClick={() => patch({ status: 'done', stage: idea.destination === 'video' ? 'Publicado' : idea.stage, ...(idea.destination === 'video' && !idea.publishDate ? { publishDate: todayStr() } : {}) })}>
              <Icon name="check" size={16} /> Marcar como entregue
            </button>
          ) : (
            <button className="btn" onClick={() => patch({ status: 'active' })}>
              Reabrir
            </button>
          )}
          <button
            className="btn ghost danger"
            onClick={() => {
              if (confirm('Apagar esta ideia para sempre?')) {
                void window.api.removeIdea(idea.id)
                onClose()
              }
            }}
          >
            Apagar
          </button>
        </div>
      </aside>
    </div>
  )
}
