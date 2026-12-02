import { app } from 'electron'
import { randomBytes, randomUUID } from 'crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'fs'
import { join } from 'path'
import { EventEmitter } from 'events'
import type { Idea, Settings, Step } from '../shared/types'

interface Data {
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
  launchAtLogin: false
}

export const todayStr = (): string => {
  const d = new Date()
  const p = (n: number): string => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

class Store extends EventEmitter {
  private file = ''
  private data: Data = {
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
    Object.assign(idea, rest)
    if (rest.status === 'done' && !idea.doneAt) idea.doneAt = new Date().toISOString()
    if (rest.status && rest.status !== 'done') delete idea.doneAt
    this.save()
    return idea
  }

  remove(id: string): void {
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
