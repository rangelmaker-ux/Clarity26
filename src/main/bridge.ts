import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'http'
import { timingSafeEqual } from 'crypto'
import { store, todayStr } from './store'
import type { Destination, Idea, Status } from '../shared/types'

let server: Server | null = null

const STATUSES: Status[] = ['inbox', 'maturing', 'active', 'done', 'discarded']
const DESTS: Destination[] = ['video', 'post', 'project', 'task', 'other']

function send(res: ServerResponse, code: number, body: unknown): void {
  res.writeHead(code, { 'content-type': 'application/json; charset=utf-8' })
  res.end(JSON.stringify(body))
}

function readBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    let raw = ''
    req.on('data', (c: Buffer) => {
      raw += c.toString('utf8')
      if (raw.length > 1_000_000) {
        reject(new Error('corpo muito grande'))
        req.destroy()
      }
    })
    req.on('end', () => {
      try {
        resolve(raw ? (JSON.parse(raw) as Record<string, unknown>) : {})
      } catch {
        reject(new Error('JSON inválido'))
      }
    })
    req.on('error', reject)
  })
}

function authorized(req: IncomingMessage): boolean {
  const h = req.headers.authorization ?? ''
  const given = Buffer.from(h.replace(/^Bearer\s+/i, ''))
  const real = Buffer.from(store.token)
  return given.length === real.length && timingSafeEqual(given, real)
}

function pick(i: Idea): Idea {
  return i
}

const seen = { at: 0, calls: 0, client: '' }
export const bridgeStatus = (): { lastSeen: number | null; calls: number; client: string } => ({ lastSeen: seen.at || null, calls: seen.calls, client: seen.client })

async function handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
  // Só aceita chamadas diretas (sem origem de navegador) para evitar ataques via sites.
  if (req.headers.origin) return send(res, 403, { error: 'origem não permitida' })
  if (!authorized(req)) return send(res, 401, { error: 'token inválido' })

  const url = new URL(req.url ?? '/', 'http://127.0.0.1')
  seen.at = Date.now()
  seen.calls++
  const cl = url.searchParams.get('client')
  if (cl) seen.client = cl.slice(0, 40)
  if (url.pathname === '/ping') return send(res, 200, { ok: true, app: 'clareza' })
  const parts = url.pathname.split('/').filter(Boolean)
  const method = req.method ?? 'GET'

  if (method === 'GET' && parts[0] === 'ideas' && parts.length === 1) {
    const status = url.searchParams.get('status')
    const list = store.list().filter((i) => !status || i.status === status)
    return send(res, 200, list.map(pick))
  }
  if (method === 'GET' && parts[0] === 'today') {
    const t = todayStr()
    return send(res, 200, store.list().filter((i) => i.todayDate === t && i.status !== 'done'))
  }
  if (method === 'POST' && parts[0] === 'ideas' && parts.length === 1) {
    const b = await readBody(req)
    const text = typeof b.text === 'string' ? b.text.trim() : ''
    if (!text) return send(res, 400, { error: 'text obrigatório' })
    const idea = store.add(text)
    if (typeof b.notes === 'string') store.update(idea.id, { notes: b.notes })
    return send(res, 201, store.get(idea.id))
  }
  if (parts[0] === 'ideas' && parts[1]) {
    const id = parts[1]
    if (!store.get(id)) return send(res, 404, { error: 'ideia não encontrada' })
    if (method === 'POST' && parts[2] === 'steps') {
      const b = await readBody(req)
      const steps = Array.isArray(b.steps) ? b.steps.filter((s): s is string => typeof s === 'string') : []
      if (!steps.length) return send(res, 400, { error: 'steps obrigatório (lista de textos)' })
      store.addSteps(id, steps)
      return send(res, 201, store.get(id))
    }
    if (method === 'PATCH' && parts.length === 2) {
      const b = await readBody(req)
      const patch: Partial<Idea> = {}
      if (typeof b.text === 'string') patch.text = b.text
      if (typeof b.notes === 'string') patch.notes = b.notes
      if (typeof b.status === 'string' && STATUSES.includes(b.status as Status)) patch.status = b.status as Status
      if (typeof b.destination === 'string' && DESTS.includes(b.destination as Destination))
        patch.destination = b.destination as Destination
      if (typeof b.stage === 'string') patch.stage = b.stage
      if (b.today === true) patch.todayDate = todayStr()
      return send(res, 200, store.update(id, patch))
    }
  }
  return send(res, 404, { error: 'rota não encontrada' })
}

export function stopBridge(): void {
  server?.close()
  server = null
}

export function startBridge(port: number): void {
  stopBridge()
  const s = createServer((req, res) => {
    handle(req, res).catch((e: unknown) => {
      send(res, 500, { error: e instanceof Error ? e.message : String(e) })
    })
  })
  s.on('error', (e) => console.error('[bridge]', e.message))
  // somente loopback: nunca exposto na rede
  s.listen(port, '127.0.0.1')
  server = s
}
