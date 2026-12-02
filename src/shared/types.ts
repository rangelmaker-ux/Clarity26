export type Status = 'inbox' | 'maturing' | 'active' | 'done' | 'discarded'
export type Destination = 'video' | 'post' | 'project' | 'task' | 'other'
export type ProviderId = 'none' | 'claudecode' | 'anthropic' | 'openai' | 'gemini' | 'ollama' | 'custom'

export const VIDEO_STAGES = [
  'Ideia',
  'Roteiro',
  'Gravação',
  'Edição',
  'Legenda e capa',
  'Agendado',
  'Publicado'
] as const

export const DESTINATIONS: Record<Destination, string> = {
  video: 'Vídeo',
  post: 'Post',
  project: 'Projeto',
  task: 'Tarefa',
  other: 'Outro'
}

export interface Step {
  id: string
  text: string
  done: boolean
  minutes?: number
}

export interface RefLink {
  id: string
  url: string
  platform: 'youtube' | 'tiktok' | 'instagram' | 'other'
  embedUrl?: string
  title?: string
  author?: string
  thumb?: string
  attention?: string
  how?: string
  goal?: string
}

export interface ChatMsg {
  role: 'user' | 'assistant'
  text: string
}

export interface Hook {
  nome: string
  fala: string
  titulo: string
}

export interface Idea {
  id: string
  text: string
  notes: string
  createdAt: string
  status: Status
  destination?: Destination
  stage?: string
  steps: Step[]
  links?: RefLink[]
  todayDate?: string
  doneAt?: string
  publishDate?: string
  cover?: string
  stageNotes?: Record<string, string>
}

export type Period = 'day' | 'week' | 'month' | 'year'

export interface Goal {
  id: string
  title: string
  period: Period
  periodKey: string
  target: number
  progress: number
  createdAt: string
  doneAt?: string
  discarded?: boolean
  delays: number
  estimateMin?: number
  startedAt?: string
  spentMin?: number
  penalized?: boolean
}

export interface ActivityEvent {
  id: string
  at: string
  kind: 'step' | 'goal' | 'idea' | 'focus' | 'delay'
  points: number
  label: string
  ref?: string
}

export interface Settings {
  provider: ProviderId
  model: string
  baseUrl: string
  bridgeEnabled: boolean
  bridgePort: number
  captureShortcut: string
  launchAtLogin: boolean
  nudgeTone: 'off' | 'soft' | 'heavy'
  sounds: boolean
  userName: string
}

export interface BridgeInfo {
  enabled: boolean
  port: number
  token: string
  execPath: string
  scriptPath: string
  lastSeen?: number | null
  calls?: number
  client?: string
}

export interface UpdateState {
  status: 'idle' | 'checking' | 'downloading' | 'ready' | 'none' | 'error' | 'dev'
  message: string
  version: string
}

export interface Api {
  listIdeas(): Promise<Idea[]>
  addIdea(text: string): Promise<Idea>
  updateIdea(id: string, patch: Partial<Idea>): Promise<Idea | null>
  removeIdea(id: string): Promise<void>
  getSettings(): Promise<Settings>
  saveSettings(patch: Partial<Settings>): Promise<Settings>
  setApiKey(provider: ProviderId, key: string): Promise<void>
  hasApiKey(provider: ProviderId): Promise<boolean>
  testAi(): Promise<{ ok: boolean; message: string }>
  aiSteps(id: string): Promise<Step[]>
  aiUnstick(id: string, stepId: string): Promise<Step[]>
  aiRefine(id: string): Promise<string>
  aiAgent(id: string, history: ChatMsg[]): Promise<string>
  aiTranscribe(wavBase64: string): Promise<string>
  aiOrganize(text: string): Promise<string>
  aiHooks(id: string): Promise<Hook[]>
  aiScript(id: string, hooks: Hook[], seconds: number): Promise<string>
  bridgeInfo(): Promise<BridgeInfo>
  closeCapture(): Promise<void>
  openExternal(url: string): Promise<void>
  listGoals(): Promise<Goal[]>
  addGoal(g: { title: string; period: Period; periodKey: string; target: number; estimateMin?: number }): Promise<Goal>
  updateGoal(id: string, patch: Partial<Goal>): Promise<Goal | null>
  completeGoal(id: string, bonus: boolean): Promise<Goal | null>
  delayGoal(id: string, periodKey: string): Promise<Goal | null>
  removeGoal(id: string): Promise<void>
  listActivity(): Promise<ActivityEvent[]>
  logFocus(minutes: number): Promise<void>
  resolveLink(url: string): Promise<RefLink>
  updateState(): Promise<UpdateState>
  updateCheck(): Promise<UpdateState>
  updateInstall(): Promise<void>
  onUpdate(cb: (s: UpdateState) => void): () => void
  onChanged(cb: () => void): () => void
  onGoto(cb: (tab: string) => void): () => void
  onSfx(cb: (kind: 'alert' | 'warn') => void): () => void
}

declare global {
  interface Window {
    api: Api
  }
}
