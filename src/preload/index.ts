import { contextBridge, ipcRenderer } from 'electron'
import type { Api } from '../shared/types'

const api: Api = {
  listIdeas: () => ipcRenderer.invoke('ideas:list'),
  addIdea: (text) => ipcRenderer.invoke('ideas:add', text),
  updateIdea: (id, patch) => ipcRenderer.invoke('ideas:update', id, patch),
  removeIdea: (id) => ipcRenderer.invoke('ideas:remove', id),
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (patch) => ipcRenderer.invoke('settings:save', patch),
  setApiKey: (p, key) => ipcRenderer.invoke('ai:setKey', p, key),
  hasApiKey: (p) => ipcRenderer.invoke('ai:hasKey', p),
  testAi: () => ipcRenderer.invoke('ai:test'),
  aiSteps: (id) => ipcRenderer.invoke('ai:steps', id),
  aiUnstick: (id, stepId) => ipcRenderer.invoke('ai:unstick', id, stepId),
  aiRefine: (id) => ipcRenderer.invoke('ai:refine', id),
  aiTranscribe: (wav) => ipcRenderer.invoke('ai:transcribe', wav),
  aiOrganize: (text) => ipcRenderer.invoke('ai:organize', text),
  aiHooks: (id) => ipcRenderer.invoke('ai:hooks', id),
  aiScript: (id, hooks, seconds) => ipcRenderer.invoke('ai:script', id, hooks, seconds),
  aiAgent: (id, history) => ipcRenderer.invoke('ai:agent', id, history),
  bridgeInfo: () => ipcRenderer.invoke('bridge:info'),
  closeCapture: () => ipcRenderer.invoke('capture:close'),
  openExternal: (url) => ipcRenderer.invoke('open:external', url),
  listGoals: () => ipcRenderer.invoke('goals:list'),
  addGoal: (g) => ipcRenderer.invoke('goals:add', g),
  updateGoal: (id, patch) => ipcRenderer.invoke('goals:update', id, patch),
  completeGoal: (id, bonus) => ipcRenderer.invoke('goals:complete', id, bonus),
  delayGoal: (id, key) => ipcRenderer.invoke('goals:delay', id, key),
  removeGoal: (id) => ipcRenderer.invoke('goals:remove', id),
  listActivity: () => ipcRenderer.invoke('activity:list'),
  logFocus: (m) => ipcRenderer.invoke('activity:focus', m),
  resolveLink: (url) => ipcRenderer.invoke('links:resolve', url),
  updateState: () => ipcRenderer.invoke('update:state'),
  updateCheck: () => ipcRenderer.invoke('update:check'),
  updateInstall: () => ipcRenderer.invoke('update:install'),
  onUpdate: (cb) => {
    const fn = (_e: unknown, s: Parameters<typeof cb>[0]): void => cb(s)
    ipcRenderer.on('update:state', fn)
    return () => ipcRenderer.removeListener('update:state', fn)
  },
  onGoto: (cb) => {
    const fn = (_e: unknown, t: string): void => cb(t)
    ipcRenderer.on('goto', fn)
    return () => ipcRenderer.removeListener('goto', fn)
  },
  onSfx: (cb) => {
    const fn = (_e: unknown, k: 'alert' | 'warn'): void => cb(k)
    ipcRenderer.on('sfx', fn)
    return () => ipcRenderer.removeListener('sfx', fn)
  },
  onChanged: (cb) => {
    const fn = (): void => cb()
    ipcRenderer.on('store:changed', fn)
    ipcRenderer.on('capture:focus', fn)
    return () => {
      ipcRenderer.removeListener('store:changed', fn)
      ipcRenderer.removeListener('capture:focus', fn)
    }
  }
}

contextBridge.exposeInMainWorld('api', api)
