import { spawn } from 'child_process'
import { mkdirSync } from 'fs'
import { join } from 'path'
import { app } from 'electron'
import { getKey } from './secrets'
import { store } from './store'
import type { ChatMsg, Hook, Idea, ProviderId, Step } from '../shared/types'
import { VIRAL_PROMPT } from '../shared/viral'

export const DEFAULT_MODELS: Record<ProviderId, string> = {
  none: '',
  claudecode: '',
  anthropic: 'claude-sonnet-5-5',
  openai: 'gpt-4.1-mini',
  gemini: 'gemini-2.5-flash',
  ollama: 'llama3.2',
  custom: ''
}

const SYSTEM =
  'Você é o assistente de um app de foco para pessoas com TDAH e procrastinação. ' +
  'Responda sempre em português do Brasil, de forma direta, calorosa e sem julgamento. ' +
  'Passos devem ser concretos, físicos e pequenos (5 a 15 minutos), começando pelo mais fácil.'

async function post(url: string, headers: Record<string, string>, body: unknown): Promise<unknown> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(60_000)
  })
  const text = await res.text()
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${text.slice(0, 300)}`)
  return JSON.parse(text)
}

/** Usa o Claude Code instalado no PC (assinatura do usuário, sem chave de API). */
function runClaudeCode(system: string, user: string, model: string): Promise<string> {
  const dir = join(app.getPath('userData'), 'ai-sandbox')
  mkdirSync(dir, { recursive: true })
  const args = ['-p', '--output-format', 'text']
  if (model && /^[\w.:\-]+$/.test(model)) args.push('--model', model)
  return new Promise((resolve, reject) => {
    const child = spawn('claude', args, { cwd: dir, shell: process.platform === 'win32', windowsHide: true })
    let out = ''
    let err = ''
    const timer = setTimeout(() => {
      child.kill()
      reject(new Error('O Claude Code demorou demais para responder (90 s).'))
    }, 90_000)
    child.stdout.on('data', (d: Buffer) => (out += d.toString('utf8')))
    child.stderr.on('data', (d: Buffer) => (err += d.toString('utf8')))
    child.on('error', (e: NodeJS.ErrnoException) => {
      clearTimeout(timer)
      reject(new Error(e.code === 'ENOENT' ? 'Claude Code não encontrado. Instale e rode "claude" uma vez no terminal para entrar na conta.' : e.message))
    })
    child.on('close', (code) => {
      clearTimeout(timer)
      const text = out.replace(/\x1b\[[0-9;]*m/g, '').trim()
      if (code === 0 && text) return resolve(text)
      const hint = /not logged in|login|auth/i.test(err + out) ? ' Entre na conta rodando "claude" no terminal.' : ''
      reject(new Error(`Claude Code falhou (código ${code}).${hint} ${err.trim().slice(0, 200)}`))
    })
    child.stdin.write(`${system}\n\n---\n\n${user}`)
    child.stdin.end()
  })
}

export async function complete(user: string, system = SYSTEM): Promise<string> {
  const s = store.settings()
  const provider = s.provider
  const model = s.model || DEFAULT_MODELS[provider]
  if (provider === 'none') throw new Error('Nenhuma IA conectada. Abra Ajustes e escolha uma.')
  if (provider === 'claudecode') return runClaudeCode(system, user, s.model)
  const key = getKey(provider)
  if (provider !== 'ollama' && !key) throw new Error('Esta IA está sem chave de API. Abra Ajustes e cole a chave, ou escolha “Claude Code” (usa sua assinatura, sem chave).')

  if (provider === 'anthropic') {
    const r = (await post(
      'https://api.anthropic.com/v1/messages',
      { 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      { model, max_tokens: 1024, system, messages: [{ role: 'user', content: user }] }
    )) as { content?: { text?: string }[] }
    return r.content?.map((c) => c.text ?? '').join('') ?? ''
  }

  if (provider === 'gemini') {
    const r = (await post(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      { 'x-goog-api-key': key },
      {
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: user }] }]
      }
    )) as { candidates?: { content?: { parts?: { text?: string }[] } }[] }
    return r.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? ''
  }

  if (provider === 'ollama') {
    const base = (s.baseUrl || 'http://localhost:11434').replace(/\/$/, '')
    const r = (await post(
      `${base}/api/chat`,
      {},
      {
        model,
        stream: false,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user }
        ]
      }
    )) as { message?: { content?: string } }
    return r.message?.content ?? ''
  }

  // openai e compatíveis (OpenRouter, LM Studio, Groq, etc.)
  const base = (provider === 'custom' ? s.baseUrl : 'https://api.openai.com/v1').replace(/\/$/, '')
  if (!base) throw new Error('Informe a URL base da API compatível com OpenAI.')
  if (!model) throw new Error('Informe o nome do modelo.')
  const r = (await post(
    `${base}/chat/completions`,
    key ? { authorization: `Bearer ${key}` } : {},
    {
      model,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user }
      ]
    }
  )) as { choices?: { message?: { content?: string } }[] }
  return r.choices?.[0]?.message?.content ?? ''
}

export async function test(): Promise<{ ok: boolean; message: string }> {
  try {
    const out = await complete('Responda apenas com a palavra: ok')
    return { ok: true, message: out.trim().slice(0, 80) || 'Conectado.' }
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : String(e) }
  }
}

function parseList(raw: string): string[] {
  const m = raw.match(/\[[\s\S]*\]/)
  if (m) {
    try {
      const arr = JSON.parse(m[0]) as unknown[]
      const out = arr.map((x) => (typeof x === 'string' ? x : '')).filter(Boolean)
      if (out.length) return out
    } catch {
      /* cai para linhas */
    }
  }
  return raw
    .split('\n')
    .map((l) => l.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim())
    .filter((l) => l.length > 2)
}

const TEMPLATES: Record<string, string[]> = {
  video: [
    'Escrever a ideia central em uma frase',
    'Definir o gancho dos 3 primeiros segundos',
    'Escrever o roteiro em tópicos',
    'Separar equipamento e local de gravação',
    'Gravar só a primeira cena (5 min)',
    'Gravar o restante',
    'Fazer o corte bruto',
    'Finalizar edição, cor e áudio',
    'Escrever legenda e escolher a capa',
    'Agendar a publicação'
  ],
  post: [
    'Escrever a mensagem principal em uma frase',
    'Escolher o formato (imagem, carrossel, texto)',
    'Montar a primeira versão',
    'Revisar e escrever a legenda',
    'Agendar a publicação'
  ],
  default: [
    'Escrever, em uma frase, o resultado final desejado',
    'Listar o que é preciso para começar',
    'Fazer o menor primeiro passo possível (5 min)',
    'Definir o próximo passo depois desse'
  ]
}

export function templateSteps(idea: Idea): string[] {
  return TEMPLATES[idea.destination ?? ''] ?? TEMPLATES.default
}

function refsContext(idea: Idea): string {
  const parts = (idea.links ?? [])
    .filter((l) => l.attention || l.how || l.goal)
    .map(
      (l, n) =>
        `Referência ${n + 1} (${l.title || l.url}):\n` +
        (l.attention ? `- O que chamou a atenção: ${l.attention}\n` : '') +
        (l.how ? `- Como pretende fazer: ${l.how}\n` : '') +
        (l.goal ? `- Objetivo final: ${l.goal}\n` : '')
    )
  return parts.length ? `Respostas da pessoa sobre as referências (interprete a intenção por trás delas):\n${parts.join('')}` : ''
}

export async function generateSteps(idea: Idea): Promise<string[]> {
  const prompt =
    `Ideia: "${idea.text}"\n` +
    (idea.notes ? `Notas (tipo de vídeo / assunto): ${idea.notes}\n` : '') +
    `Destino final: ${idea.destination ?? 'não definido'}.\n` +
    refsContext(idea) +
    '\nQuebre em 5 a 10 micro-passos em ordem, levando em conta a interpretação das respostas acima. ' +
    'Responda SOMENTE com um array JSON de strings, sem texto extra.'
  try {
    const list = parseList(await complete(prompt))
    if (list.length) return list.slice(0, 12)
  } catch (e) {
    if (store.settings().provider !== 'none') throw e
  }
  return templateSteps(idea)
}

export async function unstick(idea: Idea, step: Step): Promise<string[]> {
  const prompt =
    `A pessoa travou neste passo da ideia "${idea.text}": "${step.text}".\n` +
    'Quebre esse passo em 2 a 4 ações ridiculamente pequenas (até 5 minutos cada). ' +
    'Responda SOMENTE com um array JSON de strings.'
  const list = parseList(await complete(prompt))
  return list.slice(0, 5)
}

export async function refine(idea: Idea): Promise<string> {
  const video = idea.destination === 'video'
  const prompt =
    `Ideia bruta: "${idea.text}"\n` +
    (idea.notes ? `Notas: ${idea.notes}\n` : '') +
    refsContext(idea) +
    (video ? `\n${VIRAL_PROMPT}\n\nLapide a ideia aplicando esses princípios: diga qual conflito abrir, um título forte curto para a tela, qual recorte amplo usar, como manter a edição simples e qual intenção atende. Em até 6 linhas curtas, depois o primeiro passo mínimo. Texto limpo, sem símbolos de markdown.` : '\nEm até 4 linhas curtas: qual é a essência, para quem é e qual o primeiro passo mínimo? Sem enrolação.')
  return (await complete(prompt)).trim()
}

const AGENT_SYSTEM =
  'Você é o agente de roteiro do Estúdio de um app para criadores com TDAH. Ajuda a criar roteiros e conteúdo de vídeos curtos. ' +
  'Responda em português do Brasil, direto e prático. Quando escrever roteiro, use: gancho (conflito + título na tela), desenvolvimento simples, fechamento com a intenção. ' +
  'Mantenha edição simples e tema amplo. ' +
  'FORMATAÇÃO: texto limpo, sem markdown (nada de #, **, ---, tabelas). Use frases curtas, linhas em branco entre blocos e rótulos simples como "Fala:" e "Na tela:".'

export async function agent(idea: Idea, history: ChatMsg[]): Promise<string> {
  const convo = history.slice(-12).map((m) => `${m.role === 'user' ? 'Pessoa' : 'Agente'}: ${m.text}`).join('\n')
  const prompt =
    `Contexto da ideia: "${idea.text}"\n` +
    (idea.notes ? `Notas: ${idea.notes}\n` : '') +
    refsContext(idea) +
    `\n${VIRAL_PROMPT}\n\nConversa:\n${convo}\n\nResponda a última mensagem da pessoa.`
  return (await complete(prompt, AGENT_SYSTEM)).trim()
}

export async function hooks(idea: Idea): Promise<Hook[]> {
  const prompt =
    `Ideia: "${idea.text}"\n` +
    (idea.notes ? `Notas: ${idea.notes}\n` : '') +
    refsContext(idea) +
    `\n${VIRAL_PROMPT}\n\nCrie 5 ganchos diferentes para abrir esse vídeo (conflito primeiro, tema amplo). ` +
    'Responda SOMENTE com um array JSON de 5 objetos {"nome": "nome curto do gancho", "fala": "o que falar nos 3 primeiros segundos", "titulo": "título forte para a tela, em maiúsculas, até 6 palavras"}.'
  const raw = await complete(prompt, AGENT_SYSTEM)
  const m = raw.match(/\[[\s\S]*\]/)
  if (m) {
    try {
      const arr = JSON.parse(m[0]) as Partial<Hook>[]
      const out = arr
        .filter((h) => h && typeof h.fala === 'string' && typeof h.titulo === 'string')
        .map((h) => ({ nome: String(h.nome ?? 'Gancho'), fala: String(h.fala), titulo: String(h.titulo) }))
      if (out.length) return out.slice(0, 6)
    } catch {
      /* cai no erro abaixo */
    }
  }
  throw new Error('A IA não devolveu os ganchos no formato esperado. Tente de novo.')
}

export async function script(idea: Idea, chosen: Hook[], seconds: number): Promise<string> {
  const words = Math.round(seconds * 2.6)
  const prompt =
    `Ideia: "${idea.text}"\n` +
    (idea.notes ? `Notas: ${idea.notes}\n` : '') +
    refsContext(idea) +
    `\n${VIRAL_PROMPT}\n\nGanchos escolhidos pela pessoa (use-os na abertura, em ordem):\n` +
    chosen.map((h, i) => `${i + 1}. ${h.nome} | fala: ${h.fala} | título na tela: ${h.titulo}`).join('\n') +
    `\n\nEscreva o roteiro COMPLETO para um vídeo de cerca de ${seconds} segundos (aprox. ${words} palavras faladas). ` +
    'Estrutura: ABERTURA (gancho + título na tela), DESENVOLVIMENTO (passos simples), FECHAMENTO (alinhado à intenção). ' +
    'Em cada bloco use "Fala:" e "Na tela:" (só quando houver algo na tela). Edição mínima, sem efeitos. Sem markdown.'
  return (await complete(prompt, AGENT_SYSTEM)).trim()
}

/** Transcrição por voz: usa o Gemini (chave própria, independente da IA escolhida no app). */
export async function transcribe(wavBase64: string): Promise<string> {
  const key = getKey('gemini')
  if (!key) throw new Error('Para usar o microfone, salve uma chave do Gemini em Ajustes > Voz (grátis em aistudio.google.com/apikey).')
  const r = (await post(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(DEFAULT_MODELS.gemini)}:generateContent`,
    { 'x-goog-api-key': key },
    {
      contents: [
        {
          role: 'user',
          parts: [
            { text: 'Transcreva fielmente este áudio em português do Brasil. Responda SOMENTE com o texto falado, sem comentários. Se não houver fala, responda vazio.' },
            { inline_data: { mime_type: 'audio/wav', data: wavBase64 } }
          ]
        }
      ]
    }
  )) as { candidates?: { content?: { parts?: { text?: string }[] } }[] }
  return (r.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '').trim()
}

/** Pega uma fala solta e devolve um texto limpo, sem inventar nada. */
export async function organize(text: string): Promise<string> {
  const prompt =
    'Abaixo está a transcrição de uma fala solta. Reescreva em texto claro e organizado, em frases curtas, mantendo TODAS as ideias e o sentido. ' +
    'Não invente nada, não adicione conselhos. Se houver várias ideias, separe em linhas curtas. Sem markdown.\n\n' +
    text
  return (await complete(prompt)).trim()
}
