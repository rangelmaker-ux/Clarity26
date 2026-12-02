import type { RefLink } from '../shared/types'

export interface Parsed {
  platform: RefLink['platform']
  id?: string
  kind?: string
  needsResolve?: boolean
}

/** Reconhece a plataforma e o ID do vídeo a partir da URL (sem rede). */
export function parseLink(raw: string): Parsed {
  let u: URL
  try {
    u = new URL(/^https?:\/\//i.test(raw.trim()) ? raw.trim() : 'https://' + raw.trim())
  } catch {
    return { platform: 'other' }
  }
  const host = u.hostname.replace(/^www\.|^m\./, '')
  const path = u.pathname

  if (host === 'youtu.be') return { platform: 'youtube', id: path.split('/')[1] }
  if (host.endsWith('youtube.com') || host.endsWith('youtube-nocookie.com')) {
    const m = path.match(/^\/(?:shorts|embed|live|v)\/([\w-]{6,})/)
    if (m) return { platform: 'youtube', id: m[1] }
    const v = u.searchParams.get('v')
    if (v) return { platform: 'youtube', id: v }
    return { platform: 'other' }
  }
  if (host.endsWith('tiktok.com')) {
    const m = path.match(/\/video\/(\d+)/)
    if (m) return { platform: 'tiktok', id: m[1] }
    return { platform: 'tiktok', needsResolve: true } // links curtos: vm.tiktok.com, /t/xxx
  }
  if (host.endsWith('instagram.com')) {
    const m = path.match(/\/(reels?|p|tv)\/([\w-]+)/)
    if (m) return { platform: 'instagram', id: m[2], kind: m[1] === 'reels' ? 'reel' : m[1] }
    return { platform: 'instagram' }
  }
  return { platform: 'other' }
}

async function getJson(url: string): Promise<Record<string, unknown> | null> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000), headers: { 'user-agent': 'Mozilla/5.0 Clareza' } })
    if (!res.ok) return null
    return (await res.json()) as Record<string, unknown>
  } catch {
    return null
  }
}

async function getText(url: string, ua: string): Promise<string> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000), headers: { 'user-agent': ua, 'accept-language': 'pt-BR,pt;q=0.9' } })
    return res.ok ? await res.text() : ''
  } catch {
    return ''
  }
}

const unesc = (s: string): string => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#039;|&#x27;/g, "'").replace(/\\u0026/g, '&').replace(/\\\//g, '/')

/** Baixa a imagem e guarda como data URL (os links do Instagram expiram e bloqueiam uso externo). */
async function toDataUrl(url: string): Promise<string | undefined> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(10000), headers: { 'user-agent': 'Mozilla/5.0 Clareza' } })
    if (!res.ok) return undefined
    const buf = Buffer.from(await res.arrayBuffer())
    if (buf.length < 500 || buf.length > 1_500_000) return undefined
    return `data:${res.headers.get('content-type') || 'image/jpeg'};base64,${buf.toString('base64')}`
  } catch {
    return undefined
  }
}

/** Instagram não tem API aberta: tenta ler a miniatura e o título das páginas públicas. Se não der, a pessoa sobe um print. */
async function instagramMeta(kind: string, id: string): Promise<Partial<RefLink>> {
  const attempts: [string, string][] = [
    [`https://www.instagram.com/${kind}/${id}/`, 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)'],
    [`https://www.instagram.com/${kind}/${id}/embed/captioned/`, 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36']
  ]
  let img: string | undefined
  let title: string | undefined
  for (const [u, ua] of attempts) {
    const html = await getText(u, ua)
    if (!html) continue
    const og = html.match(/property="og:image"\s+content="([^"]+)"/) ?? html.match(/content="([^"]+)"\s+property="og:image"/)
    const emb = html.match(/class="EmbeddedMediaImage"[^>]*src="([^"]+)"/) ?? html.match(/<img[^>]*class="[^"]*EmbeddedMediaImage[^"]*"[^>]*src="([^"]+)"/)
    const t = html.match(/property="og:title"\s+content="([^"]+)"/)
    img ||= og?.[1] ?? emb?.[1]
    title ||= t?.[1]
    if (img) break
  }
  const thumb = img ? await toDataUrl(unesc(img)) : undefined
  return { thumb, title: title ? unesc(title).slice(0, 120) : undefined }
}

const str = (v: unknown): string | undefined => (typeof v === 'string' && v ? v : undefined)

/** Monta o cartão de referência: embed, miniatura e título quando possível. */
export async function resolveLink(raw: string): Promise<RefLink> {
  const url = /^https?:\/\//i.test(raw.trim()) ? raw.trim() : 'https://' + raw.trim()
  const base: RefLink = { id: crypto.randomUUID(), url, platform: 'other' }
  let p = parseLink(url)
  let finalUrl = url

  if (p.platform === 'tiktok' && p.needsResolve) {
    try {
      const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(8000), headers: { 'user-agent': 'Mozilla/5.0 Clareza' } })
      finalUrl = res.url
      p = parseLink(finalUrl)
    } catch {
      /* segue sem resolver */
    }
  }

  if (p.platform === 'youtube' && p.id) {
    const j = await getJson(`https://www.youtube.com/oembed?url=${encodeURIComponent('https://www.youtube.com/watch?v=' + p.id)}&format=json`)
    return {
      ...base,
      platform: 'youtube',
      embedUrl: `https://www.youtube-nocookie.com/embed/${p.id}?rel=0&modestbranding=1&autoplay=1`,
      thumb: `https://i.ytimg.com/vi/${p.id}/hqdefault.jpg`,
      title: str(j?.title),
      author: str(j?.author_name)
    }
  }
  if (p.platform === 'tiktok' && p.id) {
    const j = await getJson(`https://www.tiktok.com/oembed?url=${encodeURIComponent(finalUrl)}`)
    return {
      ...base,
      platform: 'tiktok',
      embedUrl: `https://www.tiktok.com/embed/v2/${p.id}`,
      thumb: str(j?.thumbnail_url),
      title: str(j?.title),
      author: str(j?.author_name)
    }
  }
  if (p.platform === 'instagram' && p.id) {
    const meta = await instagramMeta(p.kind ?? 'reel', p.id)
    return { ...base, platform: 'instagram', embedUrl: `https://www.instagram.com/${p.kind}/${p.id}/embed/`, ...meta }
  }
  let host = url
  try {
    host = new URL(url).hostname
  } catch {
    /* mantém */
  }
  return { ...base, title: host }
}
