import { useEffect, useMemo, useRef, useState } from 'react'
import type { Idea } from '../../shared/types'
import { beep, todayStr } from '../lib'

const fmt = (s: number): string => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

export function Foco({ ideas }: { ideas: Idea[] }): JSX.Element {
  const t = todayStr()
  const queue = useMemo(
    () =>
      ideas
        .filter((i) => i.todayDate === t && i.status !== 'done' && i.status !== 'discarded')
        .flatMap((i) => i.steps.filter((s) => !s.done).map((s) => ({ idea: i, step: s }))),
    [ideas, t]
  )
  const current = queue[0]
  const [total, setTotal] = useState(25 * 60)
  const [left, setLeft] = useState(25 * 60)
  const [running, setRunning] = useState(false)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => {
    if (!running) return
    timer.current = window.setInterval(() => setLeft((l) => l - 1), 1000)
    return () => window.clearInterval(timer.current)
  }, [running])

  useEffect(() => {
    if (running && left <= 0) {
      setRunning(false)
      beep()
      void window.api.logFocus(total / 60)
      setMsg('Tempo! Respire. Terminou o passo ou quer mais um pouco?')
    }
  }, [left, running])

  const start = (secs: number): void => {
    setTotal(secs)
    setLeft(secs)
    setMsg('')
    setRunning(true)
  }

  const finish = (): void => {
    if (!current) return
    if (running) void window.api.logFocus((total - left) / 60)
    const steps = current.idea.steps.map((s) => (s.id === current.step.id ? { ...s, done: true } : s))
    void window.api.updateIdea(current.idea.id, { steps })
    beep()
    setRunning(false)
    setLeft(total)
    setMsg('Feito! Bom trabalho.')
  }

  const stuck = async (): Promise<void> => {
    if (!current) return
    setBusy(true)
    setMsg('')
    try {
      await window.api.aiUnstick(current.idea.id, current.step.id)
      setMsg('Quebrei em passos menores. Comece pelo primeiro.')
    } catch {
      const steps = current.idea.steps.flatMap((s) =>
        s.id === current.step.id
          ? [
              { id: crypto.randomUUID(), text: 'Abrir o que é preciso para este passo', done: false },
              { id: crypto.randomUUID(), text: 'Fazer só os primeiros 2 minutos', done: false },
              { id: crypto.randomUUID(), text: `Continuar: ${s.text}`, done: false }
            ]
          : [s]
      )
      void window.api.updateIdea(current.idea.id, { steps })
      setMsg('Dividi em passos menores (conecte uma IA em Configurações para divisões mais inteligentes).')
    } finally {
      setBusy(false)
    }
  }

  if (!current) {
    return (
      <div className="page center">
        <h1>Foco</h1>
        <div className="empty big">
          Nada na fila de hoje.
          <br />
          Escolha ideias em <b>Hoje</b> e gere os passos para começar.
        </div>
        {msg && <div className="ok">{msg}</div>}
      </div>
    )
  }

  const pct = ((total - left) / total) * 100
  return (
    <div className="page center">
      <div className="focus-from">{current.idea.text}</div>
      <div className="focus-step">{current.step.text}</div>

      <div className={'ring' + (running ? ' run' : '')} style={{ ['--p' as string]: `${pct}%` }}>
        <div className="ring-inner">{fmt(Math.max(left, 0))}</div>
      </div>

      <div className="focus-actions">
        {!running ? (
          <>
            <button className="btn primary big" onClick={() => start(2 * 60)}>
              Só 2 minutos
            </button>
            <button className="btn big" onClick={() => start(total === 2 * 60 ? 25 * 60 : total)}>
              Começar {Math.round((total === 2 * 60 ? 25 * 60 : total) / 60)} min
            </button>
          </>
        ) : (
          <button className="btn big" onClick={() => setRunning(false)}>
            Pausar
          </button>
        )}
        <button className="btn big" onClick={finish}>
          Concluí ✓
        </button>
        <button className="btn ghost big" disabled={busy} onClick={() => void stuck()}>
          {busy ? 'Pensando…' : 'Travei'}
        </button>
      </div>

      <div className="durations">
        {[5, 15, 25, 45].map((m) => (
          <button
            key={m}
            className={'chip' + (total === m * 60 ? ' on' : '')}
            onClick={() => {
              setRunning(false)
              setTotal(m * 60)
              setLeft(m * 60)
            }}
          >
            {m} min
          </button>
        ))}
      </div>
      {msg && <div className="ok">{msg}</div>}
      <div className="queue">Na fila: {queue.length - 1} passo(s) depois deste.</div>
    </div>
  )
}
