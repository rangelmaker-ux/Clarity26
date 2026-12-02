import { useCallback, useEffect, useState } from 'react'
import type { Idea } from '../shared/types'

export const todayStr = (): string => {
  const d = new Date()
  const p = (n: number): string => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function useIdeas(): [Idea[], () => void] {
  const [ideas, setIdeas] = useState<Idea[]>([])
  const reload = useCallback(() => {
    void window.api.listIdeas().then(setIdeas)
  }, [])
  useEffect(() => {
    reload()
    return window.api.onChanged(reload)
  }, [reload])
  return [ideas, reload]
}

export const fmtDate = (iso: string): string =>
  new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })

export function beep(): void {
  try {
    const ctx = new AudioContext()
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = 'sine'
    o.frequency.value = 660
    g.gain.setValueAtTime(0.0001, ctx.currentTime)
    g.gain.exponentialRampToValueAtTime(0.15, ctx.currentTime + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.5)
    o.connect(g).connect(ctx.destination)
    o.start()
    o.stop(ctx.currentTime + 0.5)
  } catch {
    /* sem áudio */
  }
}
