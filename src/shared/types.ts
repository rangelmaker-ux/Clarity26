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
}

export interface Settings {
  provider: ProviderId
  model: string
  baseUrl: string
  bridgeEnabled: boolean
  bridgePort: number
  captureShortcut: string
  launchAtLogin: boolean
}

export interface BridgeInfo {
  enabled: boolean
  port: number
  token: string
  execPath: string
  scriptPath: string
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
  bridgeInfo(): Promise<BridgeInfo>
  closeCapture(): Promise<void>
  openExternal(url: string): Promise<void>
  resolveLink(url: string): Promise<RefLink>
  updateState(): Promise<UpdateState>
  updateCheck(): Promise<UpdateState>
  updateInstall(): Promise<void>
  onUpdate(cb: (s: UpdateState) => void): () => void
  onChanged(cb: () => void): () => void
}

declare global {
  interface Window {
    api: Api
  }
}
