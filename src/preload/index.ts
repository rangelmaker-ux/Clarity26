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
  bridgeInfo: () => ipcRenderer.invoke('bridge:info'),
  closeCapture: () => ipcRenderer.invoke('capture:close'),
  openExternal: (url) => ipcRenderer.invoke('open:external', url),
  resolveLink: (url) => ipcRenderer.invoke('links:resolve', url),
  updateState: () => ipcRenderer.invoke('update:state'),
  updateCheck: () => ipcRenderer.invoke('update:check'),
  updateInstall: () => ipcRenderer.invoke('update:install'),
  onUpdate: (cb) => {
    const fn = (_e: unknown, s: Parameters<typeof cb>[0]): void => cb(s)
    ipcRenderer.on('update:state', fn)
    return () => ipcRenderer.removeListener('update:state', fn)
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
