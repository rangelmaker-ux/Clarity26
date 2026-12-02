import { app } from 'electron'
import { randomBytes, randomUUID } from 'crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'fs'
import { join } from 'path'
import { EventEmitter } from 'events'
import type { ActivityEvent, Goal, Idea, Period, Settings, Step } from '../shared/types'

interface Data {
  goals: Goal[]
  events: ActivityEvent[]
  ideas: Idea[]
  settings: Settings
  bridgeToken: string
}

const DEFAULT_SETTINGS: Settings = {
  provider: 'none',
  model: '',
  baseUrl: '',
  bridgeEnabled: true,
  bridgePort: 47821,
  captureShortcut: 'Control+Alt+Space',
  launchAtLogin: false,
  nudgeTone: 'heavy',
  sounds: true,
  userName: ''
}

export const todayStr = (): string => {
  const d = new Date()
  const p = (n: number): string => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export const GOAL_POINTS: Record<Period, number> = { day: 30, week: 100, month: 300, year: 1000 }
const STEP_POINTS = 10
const IDEA_POINTS = 50

class Store extends EventEmitter {
  private file = ''
  private data: Data = {
    goals: [],
    events: [],
    ideas: [],
    settings: DEFAULT_SETTINGS,
    bridgeToken: ''
  }

  init(): void {
    const dir = app.getPath('userData')
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
    this.file = join(dir, 'clareza.json')
    if (existsSync(this.file)) {
      try {
        const raw = JSON.parse(readFileSync(this.file, 'utf8')) as Partial<Data>
        this.data = {
          goals: raw.goals ?? [],
          events: raw.events ?? [],
          ideas: raw.ideas ?? [],
          settings: { ...DEFAULT_SETTINGS, ...(raw.settings ?? {}) },
          bridgeToken: raw.bridgeToken ?? ''
        }
      } catch {
        // arquivo corrompido: preserva uma cópia e começa limpo
        try {
          renameSync(this.file, this.file + '.corrompido-' + Date.now())
        } catch {
          /* ignore */
        }
      }
    }
    if (!this.data.bridgeToken) {
      this.data.bridgeToken = randomBytes(24).toString('hex')
      this.save(false)
    }
  }

  private save(notify = true): void {
    const tmp = this.file + '.tmp'
    writeFileSync(tmp, JSON.stringify(this.data, null, 2), 'utf8')
    renameSync(tmp, this.file)
    if (notify) this.emit('changed')
  }

  private addEvent(kind: ActivityEvent['kind'], points: number, label: string, ref?: string): void {
    if (ref && this.data.events.some((e) => e.kind === kind && e.ref === ref)) return
    this.data.events.push({ id: randomUUID(), at: new Date().toISOString(), kind, points, label: label.slice(0, 120), ref })
  }

  private dropEvent(kind: ActivityEvent['kind'], ref: string): void {
    this.data.events = this.data.events.filter((e) => !(e.kind === kind && e.ref === ref))
  }

  activity(): ActivityEvent[] {
    return this.data.events
  }

  logFocus(minutes: number): void {
    const m = Math.round(minutes)
    if (m < 1) return
    this.addEvent('focus', Math.min(40, m), `Foco ${m} min`)
    this.save()
  }

  goals(): Goal[] {
    return this.data.goals
  }

  addGoal(g: { title: string; period: Period; periodKey: string; target: number; estimateMin?: number }): Goal {
    const goal: Goal = {
      id: randomUUID(),
      title: g.title.trim().slice(0, 200),
      period: g.period,
      periodKey: g.periodKey,
      target: Math.max(1, Math.min(999, Math.round(g.target) || 1)),
      progress: 0,
      createdAt: new Date().toISOString(),
      delays: 0,
      ...(g.estimateMin && g.estimateMin > 0 ? { estimateMin: Math.min(100000, Math.round(g.estimateMin)) } : {})
    }
    this.data.goals.unshift(goal)
    this.save()
    return goal
  }

  private syncGoal(goal: Goal, multiplier = 1): void {
    if (goal.progress >= goal.target && !goal.doneAt) {
      goal.doneAt = new Date().toISOString()
      let m = multiplier
      if (goal.startedAt) {
        goal.spentMin = Math.max(1, Math.round((Date.now() - Date.parse(goal.startedAt)) / 60000))
        if (goal.estimateMin && goal.spentMin <= goal.estimateMin) m = Math.max(m, 1.2) // terminou dentro do tempo
      }
      this.addEvent('goal', Math.round(GOAL_POINTS[goal.period] * m), goal.title, goal.id)
    } else if (goal.progress < goal.target && goal.doneAt) {
      delete goal.doneAt
      delete goal.spentMin
      this.dropEvent('goal', goal.id)
    }
  }

  updateGoal(id: string, patch: Partial<Goal>): Goal | null {
    const goal = this.data.goals.find((g) => g.id === id)
    if (!goal) return null
    const { id: _i, doneAt: _d, delays: _l, createdAt: _c, ...rest } = patch
    void _i, void _d, void _l, void _c
    Object.assign(goal, rest)
    goal.target = Math.max(1, goal.target || 1)
    goal.progress = Math.max(0, Math.min(goal.target, goal.progress || 0))
    this.syncGoal(goal)
    this.save()
    return goal
  }

  completeGoal(id: string, bonus: boolean): Goal | null {
    const goal = this.data.goals.find((g) => g.id === id)
    if (!goal) return null
    goal.progress = goal.target
    this.syncGoal(goal, bonus ? 1.5 : 1)
    this.save()
    return goal
  }

  delayGoal(id: string, periodKey: string): Goal | null {
    const goal = this.data.goals.find((g) => g.id === id)
    if (!goal) return null
    goal.periodKey = periodKey
    goal.delays = (goal.delays ?? 0) + 1
    this.addEvent('delay', 0, goal.title, `${goal.id}:${goal.delays}`)
    this.save()
    return goal
  }

  /** Metas do dia de dias anteriores que ficaram sem fazer: marca como notificadas e devolve as novas. */
  markPenalized(todayKey: string): Goal[] {
    const fresh = this.data.goals.filter((g) => g.period === 'day' && g.periodKey < todayKey && !g.doneAt && !g.discarded && !g.penalized)
    if (fresh.length) {
      fresh.forEach((g) => (g.penalized = true))
      this.save()
    }
    return fresh
  }

  removeGoal(id: string): void {
    this.data.goals = this.data.goals.filter((g) => g.id !== id)
    this.dropEvent('goal', id)
    this.save()
  }

  get token(): string {
    return this.data.bridgeToken
  }

  settings(): Settings {
    return this.data.settings
  }

  saveSettings(patch: Partial<Settings>): Settings {
    this.data.settings = { ...this.data.settings, ...patch }
    this.save()
    this.emit('settings')
    return this.data.settings
  }

  list(): Idea[] {
    return this.data.ideas
  }

  get(id: string): Idea | undefined {
    return this.data.ideas.find((i) => i.id === id)
  }

  add(text: string): Idea {
    const idea: Idea = {
      id: randomUUID(),
      text: text.trim(),
      notes: '',
      createdAt: new Date().toISOString(),
      status: 'inbox',
      steps: []
    }
    this.data.ideas.unshift(idea)
    this.save()
    return idea
  }

  update(id: string, patch: Partial<Idea>): Idea | null {
    const idea = this.get(id)
    if (!idea) return null
    const { id: _ignored, ...rest } = patch
    void _ignored
    const before = new Map(idea.steps.map((st) => [st.id, st.done]))
    const wasDone = idea.status === 'done'
    Object.assign(idea, rest)
    if (rest.steps) {
      const now = new Set<string>()
      for (const st of idea.steps) {
        now.add(st.id)
        const was = before.get(st.id) ?? false
        if (st.done && !was) this.addEvent('step', STEP_POINTS, st.text, st.id)
        else if (!st.done && was) this.dropEvent('step', st.id)
      }
      for (const [sid, was] of before) if (was && !now.has(sid)) this.dropEvent('step', sid)
    }
    if (idea.status === 'done' && !wasDone) this.addEvent('idea', IDEA_POINTS, idea.text, idea.id)
    else if (idea.status !== 'done' && wasDone) this.dropEvent('idea', idea.id)
    if (rest.status === 'done' && !idea.doneAt) idea.doneAt = new Date().toISOString()
    if (rest.status && rest.status !== 'done') delete idea.doneAt
    this.save()
    return idea
  }

  remove(id: string): void {
    const gone = this.get(id)
    if (gone) {
      for (const st of gone.steps) if (st.done) this.dropEvent('step', st.id)
      this.dropEvent('idea', id)
    }
    this.data.ideas = this.data.ideas.filter((i) => i.id !== id)
    this.save()
  }

  addSteps(id: string, texts: string[], minutes?: number[]): Step[] {
    const idea = this.get(id)
    if (!idea) return []
    const created = texts
      .map((t) => t.trim())
      .filter(Boolean)
      .map((text, i) => ({ id: randomUUID(), text, done: false, minutes: minutes?.[i] }))
    idea.steps.push(...created)
    this.save()
    return created
  }

  replaceStep(id: string, stepId: string, texts: string[]): Step[] {
    const idea = this.get(id)
    if (!idea) return []
    const idx = idea.steps.findIndex((s) => s.id === stepId)
    if (idx < 0) return []
    const created = texts
      .map((t) => t.trim())
      .filter(Boolean)
      .map((text) => ({ id: randomUUID(), text, done: false }))
    if (created.length === 0) return []
    idea.steps.splice(idx, 1, ...created)
    this.save()
    return created
  }
}

export const store = new Store()
