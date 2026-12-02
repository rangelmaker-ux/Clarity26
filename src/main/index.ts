import { app, BrowserWindow, globalShortcut, ipcMain, Menu, nativeImage, session, shell, Tray } from 'electron'
import { join } from 'path'
import { store } from './store'
import { bridgeStatus, startBridge, stopBridge } from './bridge'
import { hasKey, setKey } from './secrets'
import * as ai from './ai'
import { checkNow, getState, initUpdater, installNow } from './updater'
import { resolveLink } from './links'
import { startReminders } from './reminders'
import type { BridgeInfo, ChatMsg, Hook, Idea, ProviderId, Settings, Step } from '../shared/types'

let mainWin: BrowserWindow | null = null
let captureWin: BrowserWindow | null = null
let tray: Tray | null = null
let quitting = false
let registeredShortcut = ''

const BG = '#12151c'

function load(win: BrowserWindow, hash: string): void {
  const dev = process.env['ELECTRON_RENDERER_URL']
  if (dev) void win.loadURL(`${dev}#${hash}`)
  else void win.loadFile(join(__dirname, '../renderer/index.html'), { hash })
}

function webPrefs(): Electron.WebPreferences {
  return {
    preload: join(__dirname, '../preload/index.js'),
    contextIsolation: true,
    nodeIntegration: false,
    sandbox: true,
    autoplayPolicy: 'no-user-gesture-required',
    backgroundThrottling: false
  }
}

function showMain(): void {
  if (!mainWin || mainWin.isDestroyed()) createMain()
  if (mainWin!.isMinimized()) mainWin!.restore()
  mainWin!.show()
  mainWin!.focus()
}

function createMain(): void {
  mainWin = new BrowserWindow({
    width: 1180,
    height: 780,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: BG,
    title: 'Clareza',
    autoHideMenuBar: true,
    titleBarStyle: 'hidden',
    titleBarOverlay: { color: '#130e22', symbolColor: '#c4b5fd', height: 36 },
    icon: join(app.getAppPath(), 'build/icon.png'),
    webPreferences: webPrefs()
  })
  mainWin.setMenu(null)
  load(mainWin, 'app')
  mainWin.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) void shell.openExternal(url)
    return { action: 'deny' }
  })
  mainWin.on('close', (e) => {
    if (!quitting) {
      e.preventDefault()
      mainWin?.hide()
    }
  })
}

function toggleCapture(): void {
  if (captureWin && !captureWin.isDestroyed()) {
    if (captureWin.isVisible()) {
      captureWin.hide()
      return
    }
    captureWin.webContents.send('capture:focus')
    captureWin.center()
    captureWin.show()
    captureWin.focus()
    return
  }
  captureWin = new BrowserWindow({
    width: 620,
    height: 170,
    frame: false,
    resizable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    show: false,
    backgroundColor: BG,
    webPreferences: webPrefs()
  })
  load(captureWin, 'capture')
  captureWin.once('ready-to-show', () => {
    captureWin?.center()
    captureWin?.show()
    captureWin?.focus()
  })
  captureWin.on('blur', () => captureWin?.hide())
}

function registerShortcut(): void {
  if (registeredShortcut) globalShortcut.unregister(registeredShortcut)
  registeredShortcut = ''
  const acc = store.settings().captureShortcut
  try {
    if (acc && globalShortcut.register(acc, toggleCapture)) registeredShortcut = acc
  } catch {
    /* atalho inválido ou em uso */
  }
}

function applySettings(): void {
  const s = store.settings()
  registerShortcut()
  app.setLoginItemSettings({ openAtLogin: s.launchAtLogin })
  stopBridge()
  if (s.bridgeEnabled) startBridge(s.bridgePort)
}

function createTray(): void {
  const img = nativeImage.createFromPath(join(app.getAppPath(), 'resources/tray.png'))
  tray = new Tray(img)
  tray.setToolTip('Clareza')
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: 'Abrir Clareza', click: showMain },
      { label: 'Capturar ideia', click: toggleCapture },
      { type: 'separator' },
      {
        label: 'Sair',
        click: () => {
          quitting = true
          app.quit()
        }
      }
    ])
  )
  tray.on('click', showMain)
}

function broadcast(): void {
  for (const w of BrowserWindow.getAllWindows()) {
    if (!w.isDestroyed()) w.webContents.send('store:changed')
  }
}

function registerIpc(): void {
  const h = ipcMain.handle.bind(ipcMain)
  h('ideas:list', () => store.list())
  h('ideas:add', (_e, text: string) => store.add(String(text)))
  h('ideas:update', (_e, id: string, patch: Partial<Idea>) => store.update(id, patch))
  h('ideas:remove', (_e, id: string) => store.remove(id))
  h('settings:get', () => store.settings())
  h('settings:save', (_e, patch: Partial<Settings>) => {
    const s = store.saveSettings(patch)
    applySettings()
    return s
  })
  h('ai:setKey', (_e, p: ProviderId, key: string) => setKey(p, String(key)))
  h('ai:hasKey', (_e, p: ProviderId) => hasKey(p))
  h('ai:test', () => ai.test())
  h('ai:steps', async (_e, id: string): Promise<Step[]> => {
    const idea = store.get(id)
    if (!idea) return []
    return store.addSteps(id, await ai.generateSteps(idea))
  })
  h('ai:unstick', async (_e, id: string, stepId: string): Promise<Step[]> => {
    const idea = store.get(id)
    const step = idea?.steps.find((s) => s.id === stepId)
    if (!idea || !step) return []
    return store.replaceStep(id, stepId, await ai.unstick(idea, step))
  })
  h('ai:transcribe', (_e, wav: string) => ai.transcribe(String(wav)))
  h('ai:organize', (_e, text: string) => ai.organize(String(text)))
  h('ai:hooks', async (_e, id: string): Promise<Hook[]> => {
    const idea = store.get(id)
    return idea ? ai.hooks(idea) : []
  })
  h('ai:script', async (_e, id: string, hooks: Hook[], seconds: number): Promise<string> => {
    const idea = store.get(id)
    return idea ? ai.script(idea, hooks, Number(seconds) || 50) : ''
  })
  h('ai:agent', async (_e, id: string, history: ChatMsg[]): Promise<string> => {
    const idea = store.get(id)
    return idea ? ai.agent(idea, history) : ''
  })
  h('ai:refine', async (_e, id: string): Promise<string> => {
    const idea = store.get(id)
    return idea ? ai.refine(idea) : ''
  })
  h('bridge:info', (): BridgeInfo => {
    const s = store.settings()
    return {
      ...bridgeStatus(),
      enabled: s.bridgeEnabled,
      port: s.bridgePort,
      token: store.token,
      execPath: process.execPath,
      scriptPath: app.isPackaged
        ? join(process.resourcesPath, 'mcp-bridge.cjs')
        : join(app.getAppPath(), 'resources/mcp-bridge.cjs')
    }
  })
  h('capture:close', () => captureWin?.hide())
  h('goals:list', () => store.goals())
  h('goals:add', (_e, g: Parameters<typeof store.addGoal>[0]) => store.addGoal(g))
  h('goals:update', (_e, id: string, patch: Partial<import('../shared/types').Goal>) => store.updateGoal(id, patch))
  h('goals:complete', (_e, id: string, bonus: boolean) => store.completeGoal(id, bonus))
  h('goals:delay', (_e, id: string, key: string) => store.delayGoal(id, String(key)))
  h('goals:remove', (_e, id: string) => store.removeGoal(id))
  h('activity:list', () => store.activity())
  h('activity:focus', (_e, minutes: number) => store.logFocus(Number(minutes)))
  h('links:resolve', (_e, url: string) => resolveLink(String(url)))
  h('open:external', (_e, url: string) => {
    const allowed = [
      'claude.ai', 'console.anthropic.com', 'chatgpt.com', 'platform.openai.com',
      'gemini.google.com', 'aistudio.google.com', 'ollama.com', 'antigravity.google', 'github.com',
      'youtube.com', 'youtu.be', 'tiktok.com', 'instagram.com'
    ]
    try {
      const u = new URL(String(url))
      if (u.protocol === 'https:' && allowed.some((d) => u.hostname === d || u.hostname.endsWith('.' + d))) {
        return shell.openExternal(u.toString())
      }
    } catch {
      /* ignora */
    }
    return undefined
  })
  h('update:state', () => getState())
  h('update:check', () => checkNow())
  h('update:install', () => {
    quitting = true
    installNow()
  })
}

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', showMain)
  app.whenReady().then(() => {
    session.defaultSession.setPermissionRequestHandler((_wc, permission, cb) => cb(permission === 'media'))
    session.defaultSession.setPermissionCheckHandler((_wc, permission) => permission === 'media')
    store.init()
    // O player do YouTube recusa pedidos sem referência (erro 153); informamos uma.
    session.defaultSession.webRequest.onBeforeSendHeaders(
      { urls: ['https://www.youtube.com/*', 'https://www.youtube-nocookie.com/*'] },
      (d, cb) => {
        d.requestHeaders['Referer'] = 'https://clareza.app/'
        cb({ requestHeaders: d.requestHeaders })
      }
    )
    store.on('changed', broadcast)
    registerIpc()
    createMain()
    createTray()
    applySettings()
    initUpdater(() => {
      showMain()
      mainWin?.webContents.send('goto', 'config')
    })
    startReminders(showMain, (k) => { if (mainWin && !mainWin.isDestroyed()) mainWin.webContents.send('sfx', k) }, () => Boolean(mainWin && !mainWin.isDestroyed() && mainWin.isVisible() && mainWin.isFocused()))
  })
  app.on('before-quit', () => {
    quitting = true
  })
  app.on('will-quit', () => globalShortcut.unregisterAll())
  // mantém rodando na bandeja para o atalho global continuar funcionando
  app.on('window-all-closed', () => {
    /* não encerra */
  })
}
