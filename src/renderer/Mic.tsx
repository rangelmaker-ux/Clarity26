import { useEffect, useRef, useState } from 'react'
import { playSfx, startLoading, stopLoading } from './sfx'

/** Converte a gravação em WAV mono 16 kHz (formato aceito pelo Gemini). */
async function toWav(blob: Blob): Promise<string> {
  const ctx = new AudioContext()
  const buf = await ctx.decodeAudioData(await blob.arrayBuffer())
  await ctx.close()
  const rate = 16000
  const off = new OfflineAudioContext(1, Math.max(1, Math.ceil(buf.duration * rate)), rate)
  const src = off.createBufferSource()
  src.buffer = buf
  src.connect(off.destination)
  src.start()
  const pcm = (await off.startRendering()).getChannelData(0)
  const out = new DataView(new ArrayBuffer(44 + pcm.length * 2))
  const w = (o: number, s: string): void => [...s].forEach((c, i) => out.setUint8(o + i, c.charCodeAt(0)))
  w(0, 'RIFF'); out.setUint32(4, 36 + pcm.length * 2, true); w(8, 'WAVE'); w(12, 'fmt ')
  out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true)
  out.setUint32(24, rate, true); out.setUint32(28, rate * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true)
  w(36, 'data'); out.setUint32(40, pcm.length * 2, true)
  pcm.forEach((v, i) => out.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 0x7fff, true))
  const bytes = new Uint8Array(out.buffer)
  let bin = ''
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(bin)
}

const clean = (e: unknown): string => (e instanceof Error ? e.message.replace(/^Error invoking remote method '[^']+': (Error: )?/, '') : String(e))

/** Botão de microfone: grava, transcreve e devolve o texto. Com organize, a IA do app limpa a fala solta. */
export function Mic({ onText, organize = false }: { onText: (t: string) => void; organize?: boolean }): JSX.Element {
  const [state, setState] = useState<'idle' | 'rec' | 'busy'>('idle')
  const [secs, setSecs] = useState(0)
  const [err, setErr] = useState('')
  const rec = useRef<MediaRecorder | null>(null)
  const chunks = useRef<Blob[]>([])
  const timer = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(
    () => () => {
      if (timer.current) clearInterval(timer.current)
      rec.current?.stream.getTracks().forEach((t) => t.stop())
    },
    []
  )

  const start = async (): Promise<void> => {
    setErr('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mr = new MediaRecorder(stream)
      chunks.current = []
      mr.ondataavailable = (e) => e.data.size && chunks.current.push(e.data)
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop())
        void finish()
      }
      mr.start()
      rec.current = mr
      setSecs(0)
      timer.current = setInterval(() => setSecs((s) => s + 1), 1000)
      setState('rec')
      playSfx('click')
    } catch {
      setErr('Não consegui acessar o microfone. Confira se ele está ligado e liberado no Windows.')
    }
  }

  const finish = async (): Promise<void> => {
    if (timer.current) clearInterval(timer.current)
    setState('busy')
    startLoading()
    try {
      const wav = await toWav(new Blob(chunks.current))
      let text = await window.api.aiTranscribe(wav)
      if (!text) throw new Error('Não ouvi nada. Tente falar mais perto do microfone.')
      if (organize) {
        try {
          text = (await window.api.aiOrganize(text)) || text
        } catch {
          /* sem IA conectada: usa a fala como veio */
        }
      }
      onText(text)
    } catch (e) {
      playSfx('warn')
      setErr(clean(e))
    } finally {
      stopLoading()
      setState('idle')
    }
  }

  const mm = (n: number): string => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`

  return (
    <span className="mic-wrap">
      <button
        type="button"
        className={'mic' + (state === 'rec' ? ' rec' : '')}
        disabled={state === 'busy'}
        title={state === 'rec' ? 'Parar e transcrever' : 'Falar em vez de digitar'}
        onClick={() => (state === 'rec' ? rec.current?.stop() : void start())}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="9" y="3" width="6" height="11" rx="3" />
          <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
        </svg>
        {state === 'rec' && <span>{mm(secs)}</span>}
        {state === 'busy' && <span>…</span>}
      </button>
      {err && <span className="mic-err">{err}</span>}
    </span>
  )
}
