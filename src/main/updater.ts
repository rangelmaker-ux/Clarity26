import { app, BrowserWindow } from 'electron'
import { autoUpdater } from 'electron-updater'
import type { UpdateState } from '../shared/types'

let state: UpdateState = { status: 'idle', message: '', version: app.getVersion() }

function set(patch: Partial<UpdateState>): void {
  state = { ...state, ...patch, version: app.getVersion() }
  for (const w of BrowserWindow.getAllWindows()) {
    if (!w.isDestroyed()) w.webContents.send('update:state', state)
  }
}

export const getState = (): UpdateState => state

export async function checkNow(): Promise<UpdateState> {
  if (!app.isPackaged) {
    set({ status: 'dev', message: 'Atualização automática só funciona no app instalado.' })
    return state
  }
  try {
    set({ status: 'checking', message: 'Procurando atualizações…' })
    await autoUpdater.checkForUpdates()
  } catch (e) {
    set({ status: 'error', message: e instanceof Error ? e.message.slice(0, 200) : String(e) })
  }
  return state
}

export function installNow(): void {
  autoUpdater.quitAndInstall(false, true)
}

export function initUpdater(): void {
  if (!app.isPackaged) {
    set({ status: 'dev', message: 'Atualização automática só funciona no app instalado.' })
    return
  }
  autoUpdater.autoDownload = true
  autoUpdater.autoInstallOnAppQuit = true
  autoUpdater.on('update-available', (i) => set({ status: 'downloading', message: `Baixando a versão ${i.version}…` }))
  autoUpdater.on('update-not-available', () => set({ status: 'none', message: 'Você está na versão mais recente.' }))
  autoUpdater.on('update-downloaded', (i) =>
    set({ status: 'ready', message: `Versão ${i.version} pronta. Reinicie para atualizar.` })
  )
  autoUpdater.on('error', (e) => set({ status: 'error', message: String(e.message ?? e).slice(0, 200) }))
  setTimeout(() => void checkNow(), 15_000)
  setInterval(() => void checkNow(), 6 * 60 * 60 * 1000)
}
