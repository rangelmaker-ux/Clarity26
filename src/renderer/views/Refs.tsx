import { useState } from 'react'
import type { Idea, RefLink } from '../../shared/types'
import { Icon } from '../Icon'

const NAMES: Record<RefLink['platform'], string> = { youtube: 'YouTube', tiktok: 'TikTok', instagram: 'Instagram', other: 'Link' }

const QUESTIONS: [keyof Pick<RefLink, 'attention' | 'how' | 'goal'>, string][] = [
  ['attention', 'O que te chamou a atenção nesse conteúdo?'],
  ['how', 'Como você pretende fazer?'],
  ['goal', 'Qual é o seu intuito/objetivo final com esse conteúdo?']
]

export function Player({ link, onClose }: { link: RefLink; onClose: () => void }): JSX.Element {
  return (
    <div className="player-overlay" onClick={onClose}>
      <div className="player" onClick={(e) => e.stopPropagation()}>
        <div className="player-bar">
          <span>
            <b>{NAMES[link.platform]}</b> {link.title ?? ''}
          </span>
          <span className="player-btns">
            <button className="btn small" onClick={() => void window.api.openExternal(link.url)}>
              <Icon name="external" size={15} /> Abrir no site
            </button>
            <button className="btn small ghost" onClick={onClose}>
              <Icon name="x" size={15} />
            </button>
          </span>
        </div>
        {link.embedUrl ? (
          <iframe
            className={'frame ' + link.platform}
            src={link.embedUrl}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen; clipboard-write"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            title="Prévia"
          />
        ) : (
          <div className="empty">Este link não tem player embutido. Use “Abrir no site”.</div>
        )}
      </div>
    </div>
  )
}

export function Refs({ idea }: { idea: Idea }): JSX.Element {
  const [url, setUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [play, setPlay] = useState<RefLink | null>(null)
  const links = idea.links ?? []

  const add = async (): Promise<void> => {
    const v = url.trim()
    if (!v) return
    setBusy(true)
    setMsg('')
    try {
      const l = await window.api.resolveLink(v)
      await window.api.updateIdea(idea.id, { links: [...links, l] })
      setUrl('')
      if (l.platform === 'other') setMsg('Salvei o link, mas só YouTube, TikTok e Instagram têm prévia.')
    } catch {
      setMsg('Não consegui ler esse link.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <div className="section-title">Referências</div>
      <div className="refs">
        {links.map((l) => (
          <div key={l.id} className={'ref ' + l.platform}>
            <button className="ref-thumb" onClick={() => setPlay(l)} title="Assistir aqui dentro" style={l.thumb ? { backgroundImage: `url(${l.thumb})` } : undefined}>
              <span className="play">▶</span>
            </button>
            <div className="ref-info">
              <span className="ref-plat">{NAMES[l.platform]}</span>
              <div className="ref-title">{l.title || l.url}</div>
              {l.author && <div className="ref-author">{l.author}</div>}
              {!l.thumb && l.platform === 'instagram' && (
                <div className="ref-author">
                  O Instagram não liberou a miniatura.{' '}
                  <button
                    className="linkbtn"
                    onClick={() =>
                      void window.api.resolveLink(l.url).then((n) => {
                        if (n.thumb || n.title) void window.api.updateIdea(idea.id, { links: links.map((x) => (x.id === l.id ? { ...x, thumb: n.thumb ?? x.thumb, title: n.title ?? x.title } : x)) })
                        else setMsg('Ainda sem miniatura. Use “Escolher print” na imagem do card.')
                      })
                    }
                  >
                    Tentar de novo
                  </button>{' '}
                  ou use “Escolher print”.
                </div>
              )}
            </div>
            <button
              className="x show"
              title="Remover"
              onClick={() => void window.api.updateIdea(idea.id, { links: links.filter((x) => x.id !== l.id) })}
            >
              <Icon name="x" size={15} />
            </button>
            <div className="ref-q">
              {QUESTIONS.map(([key, label]) => (
                <label key={key}>
                  {label}
                  <textarea
                    defaultValue={l[key] ?? ''}
                    rows={2}
                    onBlur={(e) => {
                      if (e.target.value === (l[key] ?? '')) return
                      void window.api.updateIdea(idea.id, { links: links.map((x) => (x.id === l.id ? { ...x, [key]: e.target.value } : x)) })
                    }}
                  />
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="inline ref-add">
        <input
          className="ref-input"
          placeholder="Cole o link do Shorts, Reels ou TikTok"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && void add()}
        />
        <button className="btn primary" disabled={busy || !url.trim()} onClick={() => void add()}>
          <Icon name="plus" size={16} /> {busy ? 'Lendo…' : 'Adicionar'}
        </button>
      </div>
      {msg && <div className="status-msg" style={{ marginTop: 6 }}>{msg}</div>}
      {play && <Player link={play} onClose={() => setPlay(null)} />}
    </>
  )
}
