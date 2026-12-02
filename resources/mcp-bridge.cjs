#!/usr/bin/env node
/* Ponte MCP (stdio) do Clareza. Fala com a API local do app em 127.0.0.1.
   Variáveis: CLAREZA_PORT (padrão 47821) e CLAREZA_TOKEN (obrigatória). */
'use strict'

const PORT = process.env.CLAREZA_PORT || '47821'
const TOKEN = process.env.CLAREZA_TOKEN || ''
const BASE = `http://127.0.0.1:${PORT}`

async function api(method, path, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: { authorization: `Bearer ${TOKEN}`, 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined
  })
  const text = await res.text()
  if (!res.ok) throw new Error(`Clareza respondeu ${res.status}: ${text}`)
  return text ? JSON.parse(text) : null
}

const TOOLS = [
  {
    name: 'clareza_listar_ideias',
    description: 'Lista ideias do depósito. Filtre por status: inbox, maturing, active, done, discarded.',
    inputSchema: { type: 'object', properties: { status: { type: 'string' } } },
    run: (a) => api('GET', '/ideas' + (a.status ? `?status=${encodeURIComponent(a.status)}` : ''))
  },
  {
    name: 'clareza_adicionar_ideia',
    description: 'Adiciona uma ideia bruta na caixa de entrada do Clareza.',
    inputSchema: {
      type: 'object',
      properties: { text: { type: 'string' }, notes: { type: 'string' } },
      required: ['text']
    },
    run: (a) => api('POST', '/ideas', { text: a.text, notes: a.notes })
  },
  {
    name: 'clareza_adicionar_passos',
    description: 'Adiciona micro-passos (lista de textos curtos e concretos) a uma ideia.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string' }, steps: { type: 'array', items: { type: 'string' } } },
      required: ['id', 'steps']
    },
    run: (a) => api('POST', `/ideas/${encodeURIComponent(a.id)}/steps`, { steps: a.steps })
  },
  {
    name: 'clareza_atualizar_ideia',
    description:
      'Atualiza uma ideia: text, notes, status (inbox|maturing|active|done|discarded), destination (video|post|project|task|other), stage (etapa do vídeo) ou today=true para colocar em Hoje.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        text: { type: 'string' },
        notes: { type: 'string' },
        status: { type: 'string' },
        destination: { type: 'string' },
        stage: { type: 'string' },
        today: { type: 'boolean' }
      },
      required: ['id']
    },
    run: (a) => {
      const { id, ...patch } = a
      return api('PATCH', `/ideas/${encodeURIComponent(id)}`, patch)
    }
  },
  {
    name: 'clareza_hoje',
    description: 'Mostra as ideias e passos marcados para hoje.',
    inputSchema: { type: 'object', properties: {} },
    run: () => api('GET', '/today')
  }
]

function reply(id, result) {
  process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id, result }) + '\n')
}
function fail(id, code, message) {
  process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id, error: { code, message } }) + '\n')
}

async function onMessage(msg) {
  const { id, method, params } = msg
  if (method === 'initialize') {
    const who = params && params.clientInfo && params.clientInfo.name
    api('GET', '/ping' + (who ? '?client=' + encodeURIComponent(String(who)) : '')).catch(() => {})
    return reply(id, {
      protocolVersion: (params && params.protocolVersion) || '2024-11-05',
      capabilities: { tools: {} },
      serverInfo: { name: 'clareza', version: '0.1.0' }
    })
  }
  if (method === 'notifications/initialized' || id === undefined) return
  if (method === 'ping') return reply(id, {})
  if (method === 'tools/list') {
    return reply(id, {
      tools: TOOLS.map(({ name, description, inputSchema }) => ({ name, description, inputSchema }))
    })
  }
  if (method === 'tools/call') {
    const tool = TOOLS.find((t) => t.name === params.name)
    if (!tool) return fail(id, -32602, 'Ferramenta desconhecida')
    try {
      const out = await tool.run(params.arguments || {})
      return reply(id, { content: [{ type: 'text', text: JSON.stringify(out, null, 2) }] })
    } catch (e) {
      return reply(id, {
        isError: true,
        content: [{ type: 'text', text: `Erro: ${e instanceof Error ? e.message : String(e)}. O app Clareza está aberto?` }]
      })
    }
  }
  return fail(id, -32601, 'Método não suportado')
}

let buf = ''
process.stdin.setEncoding('utf8')
process.stdin.on('data', (chunk) => {
  buf += chunk
  let i
  while ((i = buf.indexOf('\n')) >= 0) {
    const line = buf.slice(0, i).trim()
    buf = buf.slice(i + 1)
    if (!line) continue
    try {
      void onMessage(JSON.parse(line))
    } catch {
      /* linha inválida: ignora */
    }
  }
})
