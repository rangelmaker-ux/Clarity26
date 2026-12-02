import type { ActivityEvent, Goal, Period } from '../shared/types'

const p2 = (n: number): string => String(n).padStart(2, '0')

export const PERIODS: { id: Period; label: string; singular: string }[] = [
  { id: 'day', label: 'Dia', singular: 'do dia' },
  { id: 'week', label: 'Semana', singular: 'da semana' },
  { id: 'month', label: 'Mês', singular: 'do mês' },
  { id: 'year', label: 'Ano', singular: 'do ano' }
]

export const dayKey = (d: Date = new Date()): string => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`

export function isoWeek(d: Date): { year: number; week: number } {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
  const day = t.getUTCDay() || 7
  t.setUTCDate(t.getUTCDate() + 4 - day)
  const year = t.getUTCFullYear()
  const start = new Date(Date.UTC(year, 0, 1))
  return { year, week: Math.ceil(((+t - +start) / 86400000 + 1) / 7) }
}

export function periodKey(p: Period, d: Date = new Date()): string {
  if (p === 'day') return dayKey(d)
  if (p === 'week') {
    const w = isoWeek(d)
    return `${w.year}-W${p2(w.week)}`
  }
  if (p === 'month') return `${d.getFullYear()}-${p2(d.getMonth() + 1)}`
  return String(d.getFullYear())
}

export function mondayOf(d: Date): Date {
  const m = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  m.setDate(m.getDate() - ((m.getDay() + 6) % 7))
  return m
}

const short = (d: Date): string => d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '')

export function periodLabel(p: Period, d: Date = new Date()): string {
  if (p === 'day') return d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
  if (p === 'week') {
    const mon = mondayOf(d)
    const sun = new Date(mon)
    sun.setDate(mon.getDate() + 6)
    return `Semana ${isoWeek(d).week} · ${short(mon)} a ${short(sun)}`
  }
  if (p === 'month') return d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
  return String(d.getFullYear())
}

/* ---------- ranking ---------- */
export const RANKS = [
  { min: 0, name: 'E', title: 'Novato' },
  { min: 100, name: 'D', title: 'Aprendiz' },
  { min: 300, name: 'C', title: 'Caçador' },
  { min: 700, name: 'B', title: 'Veterano' },
  { min: 1500, name: 'A', title: 'Elite' },
  { min: 3000, name: 'S', title: 'Lenda' }
]

export function rankOf(xp: number): { name: string; title: string; next?: string; pct: number; toNext: number; level: number } {
  let i = 0
  RANKS.forEach((r, k) => {
    if (xp >= r.min) i = k
  })
  const cur = RANKS[i]
  const nxt = RANKS[i + 1]
  if (!nxt) return { name: cur.name, title: cur.title, pct: 100, toNext: 0, level: i + 1 }
  return { name: cur.name, title: cur.title, next: nxt.name, pct: ((xp - cur.min) / (nxt.min - cur.min)) * 100, toNext: nxt.min - xp, level: i + 1 }
}

export const totalXp = (events: ActivityEvent[]): number => events.reduce((n, e) => n + e.points, 0)

const evDay = (e: ActivityEvent): string => dayKey(new Date(e.at))

export function streaks(events: ActivityEvent[]): { current: number; best: number } {
  const days = new Set(events.filter((e) => e.kind !== 'delay' && e.points > 0).map(evDay))
  const today = new Date()
  let cur = 0
  const probe = new Date(today)
  if (!days.has(dayKey(probe))) probe.setDate(probe.getDate() - 1)
  while (days.has(dayKey(probe))) {
    cur++
    probe.setDate(probe.getDate() - 1)
  }
  const sorted = [...days].sort()
  let best = 0
  let run = 0
  let prev: Date | null = null
  for (const k of sorted) {
    const d = new Date(k + 'T12:00:00')
    run = prev && Math.round((+d - +prev) / 86400000) === 1 ? run + 1 : 1
    best = Math.max(best, run)
    prev = d
  }
  return { current: cur, best }
}

export function last7(events: ActivityEvent[]): { key: string; label: string; points: number; today: boolean }[] {
  const out = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const key = dayKey(d)
    out.push({
      key,
      label: d.toLocaleDateString('pt-BR', { weekday: 'narrow' }).toUpperCase(),
      points: events.filter((e) => evDay(e) === key).reduce((n, e) => n + e.points, 0),
      today: i === 0
    })
  }
  return out
}

export type Scope = 'day' | 'week' | 'month'

export function score(goals: Goal[], events: ActivityEvent[], scope: Scope): { wins: number; missed: number; delays: number; proc: number } {
  const today = new Date()
  const end = dayKey(today)
  const start = scope === 'day' ? end : scope === 'week' ? dayKey(mondayOf(today)) : `${end.slice(0, 7)}-01`
  const inRange = (k: string): boolean => k >= start && k <= end
  const wins = events.filter((e) => (e.kind === 'goal' || e.kind === 'idea') && inRange(evDay(e))).length
  const delays = events.filter((e) => e.kind === 'delay' && inRange(evDay(e))).length
  const missed = goals.filter((g) => g.period === 'day' && !g.doneAt && !g.discarded && g.periodKey >= start && g.periodKey < end).length
  return { wins, missed, delays, proc: missed + delays }
}

export function totals(events: ActivityEvent[]): { steps: number; goals: number; ideas: number; focusMin: number } {
  let focusMin = 0
  for (const e of events) if (e.kind === 'focus') focusMin += Number(e.label.match(/\d+/)?.[0] ?? 0)
  return {
    steps: events.filter((e) => e.kind === 'step').length,
    goals: events.filter((e) => e.kind === 'goal').length,
    ideas: events.filter((e) => e.kind === 'idea').length,
    focusMin
  }
}

export const msToMidnight = (): number => {
  const n = new Date()
  return new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1).getTime() - n.getTime()
}

export function attributes(events: ActivityEvent[], best: number): { key: string; label: string; value: number }[] {
  const t = totals(events)
  return [
    { key: 'for', label: 'Execução', value: t.steps },
    { key: 'dis', label: 'Disciplina', value: t.goals * 3 },
    { key: 'foc', label: 'Foco', value: Math.floor(t.focusMin / 10) },
    { key: 'cri', label: 'Criação', value: t.ideas * 5 },
    { key: 'con', label: 'Constância', value: best * 4 }
  ]
}
