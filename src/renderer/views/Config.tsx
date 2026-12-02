import { useEffect, useState } from 'react'
import type { BridgeInfo, ProviderId, Settings, UpdateState } from '../../shared/types'

const PROVIDERS: { id: ProviderId; label: string; hint: string; model: string; needsKey: boolean }[] = [
  { id: 'none', label: 'Sem IA', hint: 'O app funciona com modelos de passos prontos.', model: '', needsKey: false },
  { id: 'anthropic', label: 'Claude (Anthropic)', hint: 'Chave de console.anthropic.com', model: 'claude-sonnet-5-5', needsKey: true },
  { id: 'openai', label: 'ChatGPT (OpenAI)', hint: 'Chave de platform.openai.com', model: 'gpt-4.1-mini', needsKey: true },
  { id: 'gemini', label: 'Gemini (Google / Antigravity)', hint: 'Chave de aistudio.google.com', model: 'gemini-2.5-flash', needsKey: true },
  { id: 'ollama', label: 'Ollama (local, grátis)', hint: 'Rodando no seu PC, sem chave.', model: 'llama3.2', needsKey: false },
  { id: 'custom', label: 'Outra (compatível com OpenAI)', hint: 'OpenRouter, LM Studio, Groq, DeepSeek…', model: '', needsKey: true }
]

export function Config(): JSX.Element {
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
    void window.api.updateState().then(setUpd)
    return window.api.onUpdate(setUpd)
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
    setTimeout(() => setCopied(''), 1500)
  }

  const env = { ELECTRON_RUN_AS_NODE: '1', CLAREZA_PORT: String(bridge.port), CLAREZA_TOKEN: bridge.token }
  const jsonSnippet = JSON.stringify(
    { mcpServers: { clareza: { command: bridge.execPath, args: [bridge.scriptPath], env } } },
    null,
    2
  )
  const cliSnippet = `claude mcp add clareza ${Object.entries(env)
    .map(([k, v]) => `-e ${k}=${v}`)
    .join(' ')} -- "${bridge.execPath}" "${bridge.scriptPath}"`

  return (
    <div className="page">
      <h1>Configurações</h1>

      <div className="section-title">IA do app</div>
      <p className="sub">Escolha a IA que gera passos e destrava você. A chave fica criptografada neste computador.</p>
      <div className="providers">
        {PROVIDERS.map((p) => (
          <button key={p.id} className={'prov' + (s.provider === p.id ? ' on' : '')} onClick={() => void save({ provider: p.id, model: '' })}>
            <b>{p.label}</b>
            <span>{p.hint}</span>
          </button>
        ))}
      </div>

      {s.provider !== 'none' && (
        <div className="form">
          <label>
            Modelo
            <input value={s.model} placeholder={prov.model || 'nome do modelo'} onChange={(e) => setS({ ...s, model: e.target.value })} onBlur={() => void save({ model: s.model })} />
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
              Chave de API {hasKey && <span className="okdot">● salva</span>}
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
                  Salvar chave
                </button>
              </div>
            </label>
          )}
          <div className="inline">
            <button
              className="btn primary"
              onClick={async () => {
                setStatus('Testando…')
                const r = await window.api.testAi()
                setStatus(r.ok ? `Conectado ✓ (${r.message})` : `Falhou: ${r.message}`)
              }}
            >
              Testar conexão
            </button>
            {status && <span className="status-msg">{status}</span>}
          </div>
        </div>
      )}

      <div className="section-title">Conectar IA externa (ponte local)</div>
      <p className="sub">
        Deixa o Claude, o ChatGPT, o Antigravity ou qualquer agente ler e criar ideias aqui dentro. Funciona só neste computador (127.0.0.1) e exige o token abaixo.
      </p>
      <div className="form">
        <label className="check">
          <input type="checkbox" checked={s.bridgeEnabled} onChange={(e) => void save({ bridgeEnabled: e.target.checked })} />
          Ponte ativada (porta {bridge.port})
        </label>
        {s.bridgeEnabled && (
          <>
            <div className="snip">
              <div className="snip-head">
                Claude Desktop, Antigravity e outros clientes MCP (cole no arquivo de configuração MCP)
                <button className="btn" onClick={() => copy('json', jsonSnippet)}>
                  {copied === 'json' ? 'Copiado ✓' : 'Copiar'}
                </button>
              </div>
              <pre>{jsonSnippet}</pre>
            </div>
            <div className="snip">
              <div className="snip-head">
                Claude Code (terminal)
                <button className="btn" onClick={() => copy('cli', cliSnippet)}>
                  {copied === 'cli' ? 'Copiado ✓' : 'Copiar'}
                </button>
              </div>
              <pre>{cliSnippet}</pre>
            </div>
            <div className="snip">
              <div className="snip-head">
                API HTTP para qualquer outra IA ou script
                <button className="btn" onClick={() => copy('tok', bridge.token)}>
                  {copied === 'tok' ? 'Copiado ✓' : 'Copiar token'}
                </button>
              </div>
              <pre>{`http://127.0.0.1:${bridge.port}\nAuthorization: Bearer <token>\n\nGET   /ideas?status=inbox\nPOST  /ideas            {"text": "..."}\nPATCH /ideas/:id        {"status": "active", "today": true}\nPOST  /ideas/:id/steps  {"steps": ["...", "..."]}\nGET   /today`}</pre>
            </div>
          </>
        )}
      </div>

      <div className="section-title">Atualizações</div>
      <div className="form">
        <div className="inline">
          <span>Versão {upd?.version ?? ''}</span>
          <span className="status-msg">{upd?.message}</span>
        </div>
        <div className="inline">
          <button className="btn" onClick={() => void window.api.updateCheck().then(setUpd)}>
            Procurar atualização
          </button>
          {upd?.status === 'ready' && (
            <button className="btn primary" onClick={() => void window.api.updateInstall()}>
              Reiniciar e atualizar
            </button>
          )}
        </div>
      </div>

      <div className="section-title">Geral</div>
      <div className="form">
        <label>
          Atalho de captura global
          <input value={s.captureShortcut} onChange={(e) => setS({ ...s, captureShortcut: e.target.value })} onBlur={() => void save({ captureShortcut: s.captureShortcut })} />
        </label>
        <label className="check">
          <input type="checkbox" checked={s.launchAtLogin} onChange={(e) => void save({ launchAtLogin: e.target.checked })} />
          Abrir com o Windows (recomendado: o atalho funciona sempre)
        </label>
      </div>
    </div>
  )
}
