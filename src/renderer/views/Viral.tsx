import { useState } from 'react'
import { VIRAL_TIPS } from '../../shared/viral'
import type { ChatMsg, Idea } from '../../shared/types'
import { Icon } from '../Icon'
import { playSfx, startLoading, stopLoading } from '../sfx'

export function Viral({ idea }: { idea: Idea }): JSX.Element {
  const [open, setOpen] = useState(false)
  const [chat, setChat] = useState<ChatMsg[]>([])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const send = async (text: string): Promise<void> => {
    const t = text.trim()
    if (!t || busy) return
    const next: ChatMsg[] = [...chat, { role: 'user', text: t }]
    setChat(next)
    setInput('')
    setBusy(true)
    setErr('')
    startLoading()
    try {
      const r = await window.api.aiAgent(idea.id, next)
      setChat([...next, { role: 'assistant', text: r || '(sem resposta)' }])
    } catch (e) {
      playSfx('warn')
      setErr(e instanceof Error ? e.message.replace(/^Error invoking remote method '[^']+': (Error: )?/, '') : String(e))
    } finally {
      stopLoading()
      setBusy(false)
    }
  }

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
          <Icon name="sparkle" size={15} /> Agente de roteiro
        </div>
        <div className="agent-log">
          {chat.length === 0 && (
            <div className="agent-hint">
              Peça ajuda com o roteiro ou o conteúdo.
              <div className="agent-quick">
                <button className="btn small" disabled={busy} onClick={() => void send('Escreva um roteiro curto para esse vídeo.')}>
                  Escrever roteiro
                </button>
                <button className="btn small" disabled={busy} onClick={() => void send('Sugira 5 ganchos com conflito e um título forte para a tela.')}>
                  Ganchos e título
                </button>
              </div>
            </div>
          )}
          {chat.map((m, i) => (
            <div key={i} className={'msg ' + m.role}>
              {m.text}
            </div>
          ))}
          {busy && <div className="msg assistant">Pensando…</div>}
        </div>
        {err && <div className="err">{err}</div>}
        <div className="inline">
          <input
            className="ref-input"
            placeholder="Converse com o agente"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && void send(input)}
          />
          <button className="btn primary" disabled={busy || !input.trim()} onClick={() => void send(input)}>
            Enviar
          </button>
        </div>
      </div>
    </>
  )
}
