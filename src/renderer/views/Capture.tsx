import { useEffect, useRef, useState } from 'react'

export function Capture(): JSX.Element {
  const [text, setText] = useState('')
  const [saved, setSaved] = useState(false)
  const ref = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    ref.current?.focus()
    return window.api.onChanged(() => ref.current?.focus())
  }, [])

  const save = async (): Promise<void> => {
    const t = text.trim()
    if (!t) return
    await window.api.addIdea(t)
    setText('')
    setSaved(true)
    setTimeout(() => {
      setSaved(false)
      void window.api.closeCapture()
    }, 450)
  }

  return (
    <div className="capture">
      <div className="cap-label">{saved ? 'Guardado no depósito ✓' : 'Despeje a ideia. Enter para guardar, Esc para fechar.'}</div>
      <textarea
        ref={ref}
        value={text}
        placeholder="O que está na sua cabeça?"
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            void save()
          }
          if (e.key === 'Escape') void window.api.closeCapture()
        }}
      />
    </div>
  )
}
