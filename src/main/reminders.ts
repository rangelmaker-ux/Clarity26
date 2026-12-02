import { Notification, powerMonitor } from 'electron'
import { store } from './store'

const p2 = (n: number): string => String(n).padStart(2, '0')
const dayKey = (d = new Date()): string => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`

type Tone = 'off' | 'soft' | 'heavy'
type Kind = 'idle' | 'over' | 'lost'
const T = '{t}'

// Voz da procrastinação, rival que provoca. Sem xingar a pessoa: o alvo é a desculpa, não quem ela é.
const MSG: Record<Exclude<Tone, 'off'>, Record<Kind, [string, string][]>> = {
  heavy: {
    idle: [
      ['Volta aqui, seu fraco.', `"${T}" continua parada. A procrastinação já está comemorando.`],
      ['Vai deixar a procrastinação vencer?', `"${T}" nem começou. Ela adora quem enrola.`],
      ['Ela está rindo de você.', `"${T}" parada de novo. Você nasceu pra ficar só no plano?`],
      ['Enquanto você enrola, outro faz.', `"${T}" não vai se fazer sozinha. E o seu sonho também não.`],
      ['Mais um "depois eu faço"?', `Você disse isso ontem. "${T}" está te olhando.`],
      ['{n}, vai deixar a procrastinação vencer?', `"${T}" parada. Ela já ganhou hoje?`],
      ['{n}, ela está rindo de você.', `"${T}" nem saiu do lugar.`],
      ['Seu eu do futuro está decepcionado.', `Começa "${T}" agora, ou admite que a procrastinação ganhou.`],
      ['Quanto tempo mais vai fingir que não viu?', `"${T}" continua aí. O dia não espera.`]
    ],
    over: [
      ['O tempo acabou e você ainda está aí.', `"${T}": termina de uma vez ou admite que enrolou.`],
      ['Estourou o prazo.', `"${T}" passou do estimado. Fecha isso ou entrega o ponto pra ela.`]
    ],
    lost: [
      ['O dia virou e a procrastinação levou.', `${T} Ponto pra ela. Vai deixar assim?`],
      ['Ela ganhou essa rodada.', `${T} Entra aí e negocia, ou aceita a derrota.`]
    ]
  },
  soft: {
    idle: [
      ['Uma meta de hoje espera você', `"${T}" ainda não começou. Que tal só 2 minutos?`],
      ['Vamos começar?', `"${T}" cabe no seu dia. Um passo pequeno já conta.`]
    ],
    over: [['O tempo estimado acabou', `"${T}": termine ou ajuste o plano.`]],
    lost: [['O dia virou', `${T} Negocie no app, sem culpa.`]]
  }
}

const pick = (tone: Exclude<Tone, 'off'>, kind: Kind, t: string): { title: string; body: string } => {
  const name = store.settings().userName || 'Você'
  const list = MSG[tone][kind]
  const [title, body] = list[Math.floor(Math.random() * list.length)]
  return { title: title.split('{n}').join(name), body: body.split(T).join(t) }
}

const lastNudge = new Map<string, number>()
const overtimeSent = new Set<string>()

let sfx: (k: 'alert' | 'warn') => void = () => {}

export function notifyUser(title: string, body: string, onClick: () => void, kind: 'alert' | 'warn' = 'alert'): void {
  notify(title, body, onClick, kind)
}

function notify(title: string, body: string, onClick: () => void, kind: 'alert' | 'warn' = 'warn'): void {
  if (!Notification.isSupported()) return
  const own = store.settings().sounds !== false
  const n = new Notification({ title, body, silent: own }) // com sons ligados, toca o som do app em vez do padrão do Windows
  if (own) sfx(kind)
  n.on('click', onClick)
  n.show()
}

/** Está trabalhando? Cronômetro de meta rodando, app em primeiro plano ou conquista recente. */
function isWorking(appActive: () => boolean): boolean {
  if (appActive()) return true
  if (store.goals().some((g) => g.startedAt && !g.doneAt && !g.discarded)) return true
  const last = store.activity().filter((e) => e.points > 0).slice(-1)[0]
  return Boolean(last && Date.now() - Date.parse(last.at) < 45 * 60000)
}

function tick(onClick: () => void, appActive: () => boolean): void {
  const tone = store.settings().nudgeTone ?? 'heavy'
  const now = new Date()
  const today = dayKey(now)
  const hour = now.getHours()

  // virou o dia: metas do dia que ficaram para trás viram ponto da procrastinação
  const lost = store.markPenalized(today)
  if (tone === 'off') return
  if (lost.length) {
    const what = lost.length === 1 ? `"${lost[0].title}" ficou para trás.` : `${lost.length} metas ficaram para trás.`
    const m = pick(tone, 'lost', what)
    notify(m.title, m.body, onClick)
  }

  const open = store.goals().filter((g) => g.period === 'day' && g.periodKey === today && !g.doneAt && !g.discarded)
  for (const g of open) {
    if (g.startedAt) {
      if (g.estimateMin && !overtimeSent.has(g.id) && Date.now() - Date.parse(g.startedAt) >= g.estimateMin * 60000) {
        overtimeSent.add(g.id)
        const m = pick(tone, 'over', g.title)
        notify(m.title, m.body, onClick)
      }
    } else if (Date.now() - Date.parse(g.createdAt) >= 60 * 60000 && hour >= 8 && hour < 22 && powerMonitor.getSystemIdleTime() < 300 && !isWorking(appActive)) {
      // 1º aviso só depois de 1 h de carência a partir da criação da meta; depois a cada 90 min
      const last = lastNudge.get(g.id) ?? 0
      if (Date.now() - last >= 90 * 60000) {
        lastNudge.set(g.id, Date.now())
        const m = pick(tone, 'idle', g.title)
        notify(m.title, m.body, onClick)
      }
    }
  }
}

export function startReminders(onClick: () => void, playSfx: (k: 'alert' | 'warn') => void, appActive: () => boolean): void {
  sfx = playSfx
  setTimeout(() => tick(onClick, appActive), 20000)
  setInterval(() => tick(onClick, appActive), 5 * 60000)
}
