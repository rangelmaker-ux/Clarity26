import { useState, type ReactNode } from 'react'
import { VIRAL_TIPS } from '../../shared/viral'
import type { ChatMsg, Hook, Idea } from '../../shared/types'
import { Icon } from '../Icon'
import { Mic } from '../Mic'
import { playSfx, startLoading, stopLoading } from '../sfx'

const DURATIONS: [number, string][] = [
  [30, '30 s'],
  [50, '50 s'],
  [60, '1 min'],
  [70, '1 min 10']
]

const clean = (e: unknown): string => (e instanceof Error ? e.message.replace(/^Error invoking remote method '[^']+': (Error: )?/, '') : String(e))

/** Mostra a resposta da IA sem símbolos de markdown: títulos e negrito viram formatação de verdade. */
export function Rich({ text }: { text: string }): JSX.Element {
  const inline = (t: string): ReactNode[] =>
    t.split(/(\*\*[^*]+\*\*)/g).map((part, i) => (part.startsWith('**') && part.endsWith('**') ? <b key={i}>{part.slice(2, -2)}</b> : part.replace(/\*([^*]+)\*/g, '$1')))
  return (
    <>
      {text.split('\n').map((raw, i) => {
        const l = raw.trimEnd()
        if (!l.trim()) return <div key={i} className="rt-gap" />
        if (/^\s*([-*_]\s*){3,}$/.test(l)) return <div key={i} className="rt-hr" />
        const h = l.match(/^#{1,6}\s+(.*)$/)
        if (h) return <div key={i} className="rt-h">{inline(h[1])}</div>
        const li = l.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)$/)
        if (li) return <div key={i} className="rt-li">{inline(li[1])}</div>
        const lab = l.match(/^(Fala|Na tela|Título na tela|Dica)\s*:\s*(.*)$/i)
        if (lab) return <div key={i} className="rt-lab"><span>{lab[1]}</span> {inline(lab[2])}</div>
        return <div key={i}>{inline(l)}</div>
      })}
    </>
  )
}

export function Viral({ idea }: { idea: Idea }): JSX.Element {
  const [open, setOpen] = useState(false)
  const [hooks, setHooks] = useState<Hook[]>([])
  const [picked, setPicked] = useState<number[]>([])
  const [secs, setSecs] = useState(50)
  const [script, setScript] = useState('')
  const [chat, setChat] = useState<ChatMsg[]>([])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [copied, setCopied] = useState(false)

  const run = async (fn: () => Promise<void>): Promise<void> => {
    if (busy) return
    setBusy(true)
    setErr('')
    startLoading()
    try {
      await fn()
    } catch (e) {
      playSfx('warn')
      setErr(clean(e))
    } finally {
      stopLoading()
      setBusy(false)
    }
  }

  const genHooks = (): Promise<void> =>
    run(async () => {
      setHooks(await window.api.aiHooks(idea.id))
      setPicked([])
      setScript('')
    })

  const genScript = (): Promise<void> =>
    run(async () => {
      setScript(await window.api.aiScript(idea.id, picked.map((i) => hooks[i]), secs))
    })

  const send = (text: string): Promise<void> => {
    const t = text.trim()
    if (!t) return Promise.resolve()
    const next: ChatMsg[] = [...chat, { role: 'user', text: t }]
    setChat(next)
    setInput('')
    return run(async () => {
      const r = await window.api.aiAgent(idea.id, next)
      setChat([...next, { role: 'assistant', text: r || '(sem resposta)' }])
    })
  }

  const toggle = (i: number): void => setPicked(picked.includes(i) ? picked.filter((x) => x !== i) : [...picked, i])

  return (
    <>
      <div className="section-title">
        Vídeo viral
        <span className="actions">
          <button className="btn small ghost" onClick={() => setOpen(!open)}>
            {open ? 'Esconder dicas' : 'Ver dicas'}
          </button>
        </span>
      </div>
      {open && (
        <div className="viral-tips">
          {VIRAL_TIPS.map((t) => (
            <div key={t.title} className="viral-tip">
              <div className="vt-row">
                <span className="vt-flop">{t.flop}</span>
                <span className="vt-arrow">→</span>
                <span className="vt-viral">{t.viral}</span>
              </div>
              <div className="vt-how">{t.how}</div>
            </div>
          ))}
        </div>
      )}

      <div className="agent">
        <div className="agent-title">
          <Icon name="sparkle" size={15} /> Roteiro com IA
        </div>

        {hooks.length === 0 ? (
          <div className="agent-hint">
            Comece pelos ganchos: a IA sugere 5 aberturas com título para a tela. Você escolhe e ela monta o roteiro completo.
            <div className="agent-quick">
              <button className="btn primary small" disabled={busy} onClick={() => void genHooks()}>
                {busy ? 'Gerando…' : 'Gerar ganchos'}
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="hook-list">
              {hooks.map((h, i) => (
                <label key={i} className={'hook' + (picked.includes(i) ? ' on' : '')}>
                  <input type="checkbox" checked={picked.includes(i)} onChange={() => toggle(i)} />
                  <div>
                    <div className="hook-name">{h.nome}</div>
                    <div className="hook-say">“{h.fala}”</div>
                    <div className="hook-title">{h.titulo}</div>
                  </div>
                </label>
              ))}
            </div>
            <div className="dur-row">
              <span>Duração</span>
              {DURATIONS.map(([v, label]) => (
                <button key={v} className={'chip' + (secs === v ? ' on' : '')} onClick={() => setSecs(v)}>
                  {label}
                </button>
              ))}
            </div>
            <div className="agent-quick">
              <button className="btn primary" disabled={busy || picked.length === 0} onClick={() => void genScript()}>
                {busy ? 'Escrevendo…' : 'Gerar roteiro completo'}
              </button>
              <button className="btn small ghost" disabled={busy} onClick={() => void genHooks()}>
                Outros ganchos
              </button>
            </div>
            {picked.length === 0 && <div className="agent-hint small">Marque um ou mais ganchos para liberar o roteiro.</div>}
          </>
        )}

        {script && (
          <div className="script">
            <div className="script-head">
              <b>Roteiro · {DURATIONS.find((d) => d[0] === secs)?.[1]}</b>
              <span>
                <button
                  className="btn small"
                  onClick={() => {
                    void navigator.clipboard.writeText(script)
                    setCopied(true)
                    setTimeout(() => setCopied(false), 1500)
                  }}
                >
                  {copied ? 'Copiado' : 'Copiar'}
                </button>
                <button
                  className="btn small"
                  onClick={() => {
                    const stamp = `Roteiro (${DURATIONS.find((d) => d[0] === secs)?.[1]})\n\n${script}`
                    void window.api.updateIdea(idea.id, { notes: idea.notes ? `${idea.notes}\n\n${stamp}` : stamp })
                  }}
                >
                  Salvar nas notas
                </button>
              </span>
            </div>
            <div className="script-body"><Rich text={script} /></div>
          </div>
        )}

        {err && <div className="err">{err}</div>}

        <div className="agent-sep">Conversar com o agente</div>
        <div className="agent-log">
          {chat.map((m, i) => (
            <div key={i} className={'msg ' + m.role}>
              {m.role === 'assistant' ? <Rich text={m.text} /> : m.text}
            </div>
          ))}
          {busy && chat.length > 0 && chat[chat.length - 1].role === 'user' && <div className="msg assistant">Pensando…</div>}
        </div>
        <div className="inline">
          <input
            className="ref-input"
            placeholder="Peça ajustes ou tire dúvidas"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && void send(input)}
          />
          <Mic onText={(t) => setInput((x) => (x ? x + ' ' : '') + t)} />
          <button className="btn primary" disabled={busy || !input.trim()} onClick={() => void send(input)}>
            Enviar
          </button>
        </div>
      </div>
    </>
  )
}
