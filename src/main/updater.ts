import { app, BrowserWindow } from 'electron'
import { autoUpdater } from 'electron-updater'
import type { UpdateState } from '../shared/types'
import { notifyUser } from './reminders'

let openUpdates: () => void = () => {}
const told = new Set<string>()
const tell = (key: string, title: string, body: string): void => {
  if (told.has(key)) return
  told.add(key)
  notifyUser(title, body, openUpdates, 'alert')
}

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
    set({ status: 'dev', message: 'Upgrade automático só funciona no app instalado.' })
    return state
  }
  try {
    set({ status: 'checking', message: 'Procurando upgrades do sistema…' })
    await autoUpdater.checkForUpdates()
  } catch (e) {
    set({ status: 'error', message: e instanceof Error ? e.message.slice(0, 200) : String(e) })
  }
  return state
}

export function installNow(): void {
  autoUpdater.quitAndInstall(false, true)
}

export function initUpdater(onOpen: () => void = () => {}): void {
  openUpdates = onOpen
  if (!app.isPackaged) {
    set({ status: 'dev', message: 'Upgrade automático só funciona no app instalado.' })
    return
  }
  autoUpdater.autoDownload = true
  autoUpdater.autoInstallOnAppQuit = true
  autoUpdater.on('update-available', (i) => {
    set({ status: 'downloading', message: `Baixando o upgrade ${i.version}…` })
    tell('avail-' + i.version, 'Upgrade do sistema disponível', `A versão ${i.version} está sendo baixada. Clique para acompanhar.`)
  })
  autoUpdater.on('update-not-available', () => set({ status: 'none', message: 'Você está na versão mais recente.' }))
  autoUpdater.on('update-downloaded', (i) => {
    set({ status: 'ready', message: `Upgrade ${i.version} pronto. Reinicie para instalar.` })
    tell('ready-' + i.version, 'Upgrade do sistema pronto', `Versão ${i.version} baixada. Clique para abrir e instalar.`)
  })
  autoUpdater.on('error', (e) => set({ status: 'error', message: String(e.message ?? e).slice(0, 200) }))
  setTimeout(() => void checkNow(), 15_000)
  setInterval(() => void checkNow(), 6 * 60 * 60 * 1000)
}
