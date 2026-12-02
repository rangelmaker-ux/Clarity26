/* Sons originais do app (sintetizados, sem arquivos). Estilo "sistema": cristalino, curto, futurista. */
import notifyUrl from './assets/sfx/notify.mp3'
import warnUrl from './assets/sfx/warn.mp3'
import loadingUrl from './assets/sfx/loading.mp3'

let ctx: AudioContext | null = null
let enabled = true
let lastClick = 0

export const setSfxEnabled = (v: boolean): void => {
  enabled = v
}

function ac(): AudioContext | null {
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
    return ctx
  } catch {
    return null
  }
}

function tone(c: AudioContext, out: AudioNode, freq: number, t0: number, dur: number, vol: number, type: OscillatorType = 'sine'): void {
  const o = c.createOscillator()
  const g = c.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, t0)
  g.gain.setValueAtTime(0.0001, t0)
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.006)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  o.connect(g).connect(out)
  o.start(t0)
  o.stop(t0 + dur + 0.05)
}

/** saída com eco curto, dá o ar de "janela holográfica" */
function bus(c: AudioContext, master: number): GainNode {
  const out = c.createGain()
  out.gain.value = master
  const d = c.createDelay()
  d.delayTime.value = 0.11
  const fb = c.createGain()
  fb.gain.value = 0.3
  const wet = c.createGain()
  wet.gain.value = 0.35
  out.connect(c.destination)
  out.connect(d)
  d.connect(fb).connect(d)
  d.connect(wet).connect(c.destination)
  return out
}

type Kind = 'alert' | 'level' | 'click' | 'warn' | 'done'

function playFile(url: string, vol = 0.8): void {
  try {
    const a = new Audio(url)
    a.volume = vol
    void a.play().catch(() => undefined)
  } catch {
    /* sem áudio */
  }
}

let loadingAudio: HTMLAudioElement | null = null
/** Som de "analisando" enquanto a IA trabalha; chame stopLoading() ao terminar. */
export function startLoading(): void {
  if (!enabled || loadingAudio) return
  try {
    loadingAudio = new Audio(loadingUrl)
    loadingAudio.loop = true
    loadingAudio.volume = 0.55
    void loadingAudio.play().catch(() => undefined)
  } catch {
    loadingAudio = null
  }
}
export function stopLoading(): void {
  if (!loadingAudio) return
  loadingAudio.pause()
  loadingAudio = null
}

export function playSfx(kind: Kind): void {
  if (!enabled) return
  if (kind === 'alert') return playFile(notifyUrl)
  if (kind === 'warn') return playFile(warnUrl)
  const c = ac()
  if (!c) return
  const t = c.currentTime
  if (kind === 'click') {
    if (performance.now() - lastClick < 45) return
    lastClick = performance.now()
    const o = bus(c, 0.5)
    tone(c, o, 2300, t, 0.05, 0.07, 'triangle')
    tone(c, o, 1150, t, 0.07, 0.05)
  } else if (kind === 'done') {
    // fechando uma aba: clique seco e curto + um "toc" grave suave, sem melodia
    const o = bus(c, 0.35)
    tone(c, o, 1900, t, 0.03, 0.06, 'triangle')
    tone(c, o, 520, t + 0.035, 0.09, 0.09)
    tone(c, o, 260, t + 0.035, 0.12, 0.07)
  } else {
    // subida de nível: arpejo ascendente
    const o = bus(c, 0.6)
    ;[1047, 1319, 1568, 2093].forEach((f, i) => {
      tone(c, o, f, t + i * 0.07, 0.8, 0.13)
      tone(c, o, f * 2, t + i * 0.07, 0.35, 0.03)
    })
  }
}

export function installClickSounds(): () => void {
  const h = (e: PointerEvent): void => {
    const el = e.target as HTMLElement | null
    if (el?.closest('button, a, select, input[type=checkbox], .nav, .offer, .poster, .row')) playSfx('click')
  }
  document.addEventListener('pointerdown', h, true)
  return () => document.removeEventListener('pointerdown', h, true)
}
