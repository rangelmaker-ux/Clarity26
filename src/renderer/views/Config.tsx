import { useEffect, useState } from 'react'
import type { BridgeInfo, ProviderId, Settings, UpdateState } from '../../shared/types'
import { Icon } from '../Icon'

interface Prov {
  id: ProviderId
  label: string
  mono: string
  tint: string
  hint: string
  model: string
  needsKey: boolean
  keyUrl?: string
  keyLabel?: string
  steps: string[]
}

const PROVIDERS: Prov[] = [
  { id: 'none', label: 'Sem IA', mono: '–', tint: '#6b6485', hint: 'Usa modelos de passos prontos', model: '', needsKey: false, steps: [] },
  {
    id: 'claudecode', label: 'Claude Code', mono: 'Cc', tint: '#c4b5fd', hint: 'Usa sua assinatura · sem chave', model: '', needsKey: false,
    keyUrl: 'https://claude.ai/download', keyLabel: 'Baixar Claude',
    steps: ['Tenha o Claude Code instalado e logado na sua conta (rode “claude” uma vez no terminal).', 'Deixe o modelo em branco para usar o padrão da sua conta.', 'Clique em “Testar conexão”. A primeira resposta pode levar alguns segundos.']
  },
  {
    id: 'anthropic', label: 'Claude API', mono: 'C', tint: '#a78bfa', hint: 'Anthropic', model: 'claude-sonnet-5-5', needsKey: true,
    keyUrl: 'https://console.anthropic.com/settings/keys',
    steps: ['Abra o console da Anthropic e crie uma chave de API.', 'Cole a chave no campo de chave e salve.', 'Clique em “Testar conexão”.']
  },
  {
    id: 'openai', label: 'ChatGPT', mono: 'G', tint: '#5eead4', hint: 'OpenAI', model: 'gpt-4.1-mini', needsKey: true,
    keyUrl: 'https://platform.openai.com/api-keys',
    steps: ['Abra a página de chaves da OpenAI e crie uma chave.', 'Cole a chave no campo de chave e salve.', 'Clique em “Testar conexão”.']
  },
  {
    id: 'gemini', label: 'Gemini', mono: 'Ge', tint: '#7dd3fc', hint: 'Google · Antigravity', model: 'gemini-2.5-flash', needsKey: true,
    keyUrl: 'https://aistudio.google.com/apikey',
    steps: ['Abra o Google AI Studio e gere uma chave de API.', 'Cole a chave no campo de chave e salve.', 'Clique em “Testar conexão”.']
  },
  {
    id: 'ollama', label: 'Ollama', mono: 'O', tint: '#f9a8d4', hint: 'Local e gratuito', model: 'llama3.2', needsKey: false,
    keyUrl: 'https://ollama.com/download',
    steps: ['Instale o Ollama no computador.', 'No terminal: ollama pull llama3.2', 'Clique em “Testar conexão”. Sem chave, sem custo.']
  },
  {
    id: 'custom', label: 'Outra IA', mono: '+', tint: '#fcd34d', hint: 'Compatível com OpenAI', model: '', needsKey: true,
    steps: ['Informe a URL base da API (OpenRouter, LM Studio, Groq…).', 'Informe o modelo e cole a chave.', 'Clique em “Testar conexão”.']
  }
]

export function Config(): JSX.Element {
  const [voiceKey, setVoiceKey] = useState('')
  const [voiceHas, setVoiceHas] = useState(false)
  useEffect(() => void window.api.hasApiKey('gemini').then(setVoiceHas), [])
  const [s, setS] = useState<Settings | null>(null)
  const [bridge, setBridge] = useState<BridgeInfo | null>(null)
  const [key, setKey] = useState('')
  const [hasKey, setHasKey] = useState(false)
  const [status, setStatus] = useState('')
  const [copied, setCopied] = useState('')
  const [upd, setUpd] = useState<UpdateState | null>(null)

  useEffect(() => {
    void window.api.getSettings().then(setS)
    void window.api.bridgeInfo().then(setBridge)
    const poll = setInterval(() => void window.api.bridgeInfo().then(setBridge), 3000)
    void window.api.updateState().then(setUpd)
    const offU = window.api.onUpdate(setUpd)
    return () => {
      clearInterval(poll)
      offU()
    }
  }, [])
  useEffect(() => {
    if (s) void window.api.hasApiKey(s.provider).then(setHasKey)
  }, [s?.provider]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!s || !bridge) return <div className="page" />

  const save = async (p: Partial<Settings>): Promise<void> => {
    setS(await window.api.saveSettings(p))
    setBridge(await window.api.bridgeInfo())
  }
  const prov = PROVIDERS.find((p) => p.id === s.provider)!

  const copy = (label: string, text: string): void => {
    void navigator.clipboard.writeText(text)
    setCopied(label)
    setTimeout(() => setCopied(''), 2200)
  }

  const env = { ELECTRON_RUN_AS_NODE: '1', CLAREZA_PORT: String(bridge.port), CLAREZA_TOKEN: bridge.token }
  const json = JSON.stringify({ mcpServers: { clareza: { command: bridge.execPath, args: [bridge.scriptPath], env } } }, null, 2)
  const toml = `[mcp_servers.clareza]\ncommand = '${bridge.execPath}'\nargs = ['${bridge.scriptPath}']\nenv = { ELECTRON_RUN_AS_NODE = "1", CLAREZA_PORT = "${bridge.port}", CLAREZA_TOKEN = "${bridge.token}" }`
  const cli = `claude mcp add clareza ${Object.entries(env).map(([k, v]) => `-e ${k}=${v}`).join(' ')} -- "${bridge.execPath}" "${bridge.scriptPath}"`
  const tools =
    'As ferramentas são: clareza_listar_ideias, clareza_adicionar_ideia, clareza_adicionar_passos, clareza_atualizar_ideia e clareza_hoje. Ao terminar, teste chamando clareza_listar_ideias e me diga o resultado.'

  const targets = [
    {
      id: 'claude', name: 'Claude', mono: 'C', tint: '#a78bfa',
      blurb: 'Claude Desktop ou Claude Code', url: 'https://claude.ai/new', open: 'Abrir Claude',
      prompt: `Quero conectar o app Clareza (meu depósito de ideias e foco) a você via MCP.\n\nSe for o Claude Desktop: abra Configurações > Desenvolvedor > Editar configuração e adicione este servidor, preservando o que já existe:\n\n${json}\n\nSe for o Claude Code, rode no terminal:\n\n${cli}\n\n${tools}`
    },
    {
      id: 'codex', name: 'ChatGPT · Codex', mono: 'G', tint: '#5eead4',
      blurb: 'O ChatGPT na web não acessa seu PC; use o Codex', url: 'https://chatgpt.com/', open: 'Abrir ChatGPT',
      prompt: `Quero conectar o app Clareza (meu depósito de ideias e foco) ao Codex via MCP.\n\nAdicione isto ao arquivo ~/.codex/config.toml, preservando o que já existe:\n\n${toml}\n\n${tools}`
    },
    {
      id: 'antigravity', name: 'Antigravity', mono: 'A', tint: '#7dd3fc',
      blurb: 'Agentes do Google no seu PC', url: 'https://antigravity.google/', open: 'Abrir Antigravity',
      prompt: `Quero conectar o app Clareza (meu depósito de ideias e foco) a você via MCP.\n\nAbra a configuração de servidores MCP do Antigravity (a configuração bruta) e adicione este servidor, preservando o que já existe:\n\n${json}\n\n${tools}`
    },
    {
      id: 'http', name: 'Outra IA ou script', mono: '+', tint: '#fcd34d',
      blurb: 'Qualquer coisa que faça requisições HTTP', url: '', open: '',
      prompt: `Use a API local do app Clareza. Base: http://127.0.0.1:${bridge.port}\nCabeçalho: Authorization: Bearer ${bridge.token}\n\nGET /ideas?status=inbox\nPOST /ideas {"text":"..."}\nPATCH /ideas/:id {"status":"active","today":true}\nPOST /ideas/:id/steps {"steps":["..."]}\nGET /today`
    }
  ]

  return (
    <div className="page">
      <h1>Ajustes</h1>
      <p className="sub">Conecte a IA que você usa. Tudo fica neste computador.</p>

      <h2 className="h2">IA do app</h2>
      <p className="hint-line">É ela que quebra suas ideias em passos e destrava você quando travar.</p>
      <div className="providers">
        {PROVIDERS.map((p, k) => (
          <button
            key={p.id}
            className={'prov' + (s.provider === p.id ? ' on' : '')}
            style={{ ['--tint' as string]: p.tint, ['--i' as string]: k } as React.CSSProperties}
            onClick={() => void save({ provider: p.id, model: '' })}
          >
            <span className="mono">{p.mono}</span>
            <span className="prov-txt">
              <b>{p.label}</b>
              <span className="prov-hint">{p.hint}</span>
            </span>
            <span className="radio" />
          </button>
        ))}
      </div>

      {s.provider !== 'none' && (
        <div className="panel anim-in" key={s.provider}>
          <div className="how">
            <div className="how-title">Como conectar {prov.label}</div>
            <ol>
              {prov.steps.map((t, i) => (
                <li key={i}>
                  <span className="num">{i + 1}</span>
                  {t}
                </li>
              ))}
            </ol>
            {prov.keyUrl && (
              <button className="btn" onClick={() => void window.api.openExternal(prov.keyUrl!)}>
                <Icon name="external" size={16} /> {prov.keyLabel ?? (prov.id === 'ollama' ? 'Baixar Ollama' : 'Abrir página da chave')}
              </button>
            )}
          </div>
          <div className="form">
            <label>
              Modelo
              <input autoComplete="off" name="clz-model" spellCheck={false} value={s.model} placeholder={prov.model || 'nome do modelo'} onChange={(e) => setS({ ...s, model: e.target.value })} onBlur={() => void save({ model: s.model })} />
            </label>
            {(s.provider === 'custom' || s.provider === 'ollama') && (
              <label>
                URL base
                <input
                  value={s.baseUrl}
                  placeholder={s.provider === 'ollama' ? 'http://localhost:11434' : 'https://openrouter.ai/api/v1'}
                  onChange={(e) => setS({ ...s, baseUrl: e.target.value })}
                  onBlur={() => void save({ baseUrl: s.baseUrl })}
                />
              </label>
            )}
            {prov.needsKey && (
              <label>
                Chave de API {hasKey && <span className="okdot">● salva neste PC</span>}
                <div className="inline">
                  <input type="password" value={key} placeholder={hasKey ? '•••••••• (digite para trocar)' : 'cole a chave aqui'} onChange={(e) => setKey(e.target.value)} />
                  <button
                    className="btn"
                    onClick={async () => {
                      try {
                        await window.api.setApiKey(s.provider, key)
                        setKey('')
                        setHasKey(await window.api.hasApiKey(s.provider))
                        setStatus('Chave salva.')
                      } catch (e) {
                        setStatus(e instanceof Error ? e.message : String(e))
                      }
                    }}
                  >
                    Salvar
                  </button>
                </div>
              </label>
            )}
            <div className="inline">
              <button
                className="btn primary glow"
                onClick={async () => {
                  setStatus('Testando…')
                  const r = await window.api.testAi()
                  setStatus(r.ok ? `Conectado ✓ (${r.message})` : `Falhou: ${r.message}`)
                }}
              >
                <Icon name="plug" size={16} /> Testar conexão
              </button>
              {status && <span className="status-msg">{status}</span>}
            </div>
          </div>
        </div>
      )}

      <h2 className="h2">Voz (microfone)</h2>
      <p className="sub">O botão de microfone grava sua fala e o Gemini transcreve. Chave grátis em aistudio.google.com/apikey. Fica só neste computador.</p>
      <div className="inline" style={{ maxWidth: 520, marginBottom: 18 }}>
        <input type="password" value={voiceKey} placeholder={voiceHas ? '•••••••• chave salva (digite para trocar)' : 'cole a chave do Gemini aqui'} onChange={(e) => setVoiceKey(e.target.value)} />
        <button
          className="btn"
          disabled={!voiceKey.trim()}
          onClick={async () => {
            await window.api.setApiKey('gemini', voiceKey.trim())
            setVoiceKey('')
            setVoiceHas(await window.api.hasApiKey('gemini'))
          }}
        >
          Salvar
        </button>
        {voiceHas && <span className="okdot">● pronta</span>}
      </div>

      <h2 className="h2">Conectar sua IA ao Clareza</h2>
      <p className="hint-line">Assim a sua IA (no Claude, Codex, Antigravity…) lê e cria ideias aqui dentro. Só funciona neste computador.</p>
      <label className="switch">
        <input type="checkbox" checked={s.bridgeEnabled} onChange={(e) => void save({ bridgeEnabled: e.target.checked })} />
        <span className="slider" />
        Ponte ativada <small>porta {bridge.port}</small>
      </label>

      {s.bridgeEnabled && (
        <>
          <div className={'conn' + (bridge.lastSeen ? ' on' : '')}>
            <span className="conn-dot" />
            {bridge.lastSeen
              ? `Conectado${bridge.client ? ' · ' + bridge.client : ''} · última atividade: ${Math.round((Date.now() - bridge.lastSeen) / 60000) < 1 ? 'agora' : 'há ' + Math.round((Date.now() - bridge.lastSeen) / 60000) + ' min'}`
              : 'Nenhuma IA conectada ainda. Depois de configurar, peça à sua IA: "liste minhas ideias no Clareza".'}
          </div>
          <div className="steps3">
            <div><span className="num">1</span>Escolha sua IA abaixo</div>
            <div><span className="num">2</span>Copie o prompt de conexão</div>
            <div><span className="num">3</span>Cole na conversa dela e pronto</div>
          </div>
          <div className="targets">
            {targets.map((t, k) => (
              <div key={t.id} className="target" style={{ ['--tint' as string]: t.tint, ['--i' as string]: k } as React.CSSProperties}>
                <div className="target-head">
                  <span className="mono">{t.mono}</span>
                  <div>
                    <b>{t.name}</b>
                    <span className="prov-hint">{t.blurb}</span>
                  </div>
                </div>
                <div className="target-actions">
                  <button className={'btn primary' + (copied === t.id ? ' ok' : '')} onClick={() => copy(t.id, t.prompt)}>
                    <Icon name={copied === t.id ? 'check' : 'copy'} size={16} /> {copied === t.id ? 'Copiado! Cole na IA' : 'Copiar prompt'}
                  </button>
                  {t.url && (
                    <button className="btn" onClick={() => void window.api.openExternal(t.url)}>
                      <Icon name="external" size={16} /> {t.open}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <h2 className="h2">Upgrade do sistema</h2>
      <div className="panel row-panel">
        <div>
          <b>Versão {upd?.version ?? ''}</b>
          <div className="status-msg">{upd?.message || 'Verificada automaticamente.'}</div>
        </div>
        <div className="inline">
          <button className="btn" onClick={() => void window.api.updateCheck().then(setUpd)}>
            <Icon name="refresh" size={16} /> Procurar
          </button>
          {upd?.status === 'ready' && (
            <button className="btn primary glow" onClick={() => void window.api.updateInstall()}>
              Reiniciar e instalar o upgrade
            </button>
          )}
        </div>
      </div>

      <h2 className="h2">Geral</h2>
      <div className="panel form">
        <label>
          Atalho de captura global
          <input value={s.captureShortcut} onChange={(e) => setS({ ...s, captureShortcut: e.target.value })} onBlur={() => void save({ captureShortcut: s.captureShortcut })} />
        </label>
        <label className="switch">
          <input type="checkbox" checked={s.launchAtLogin} onChange={(e) => void save({ launchAtLogin: e.target.checked })} />
          <span className="slider" />
          Abrir com o Windows <small>recomendado: o atalho funciona sempre</small>
        </label>
        <label className="switch">
          <input type="checkbox" checked={s.sounds} onChange={(e) => void save({ sounds: e.target.checked })} />
          <span className="slider" />
          Sons do app <small>cliques, notificações e subida de nível</small>
        </label>
        <label>
          Tom das notificações
          <select className="est" value={s.nudgeTone} onChange={(e) => void save({ nudgeTone: e.target.value as Settings['nudgeTone'] })}>
            <option value="heavy">Provocativo (pesado)</option>
            <option value="soft">Gentil</option>
            <option value="off">Desligadas</option>
          </select>
        </label>
      </div>
    </div>
  )
}
