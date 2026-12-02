import { Notification } from 'electron'
import { store } from './store'

const p2 = (n: number): string => String(n).padStart(2, '0')
const dayKey = (d = new Date()): string => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`

const lastNudge = new Map<string, number>()
const overtimeSent = new Set<string>()

function notify(title: string, body: string, onClick: () => void): void {
  if (!Notification.isSupported()) return
  const n = new Notification({ title, body, silent: false })
  n.on('click', onClick)
  n.show()
}

function tick(onClick: () => void): void {
  const now = new Date()
  const today = dayKey(now)
  const hour = now.getHours()

  // virou o dia: metas do dia que ficaram para trás viram ponto da procrastinação
  const lost = store.markPenalized(today)
  if (lost.length) {
    notify('Virou o dia', `${lost.length === 1 ? `"${lost[0].title}" ficou` : `${lost.length} metas ficaram`} para trás: ponto para a procrastinação. Negocie no app.`, onClick)
  }

  const open = store.goals().filter((g) => g.period === 'day' && g.periodKey === today && !g.doneAt && !g.discarded)
  for (const g of open) {
    if (g.startedAt) {
      if (g.estimateMin && !overtimeSent.has(g.id) && Date.now() - Date.parse(g.startedAt) >= g.estimateMin * 60000) {
        overtimeSent.add(g.id)
        notify('O tempo estimado acabou', `"${g.title}": termine ou ajuste o ritmo.`, onClick)
      }
    } else if (hour >= 8 && hour < 22) {
      const last = lastNudge.get(g.id) ?? 0
      if (Date.now() - last >= 90 * 60000) {
        lastNudge.set(g.id, Date.now())
        notify('Meta de hoje ainda não começou', `"${g.title}": comece só 2 minutos. Se o dia virar, é ponto da procrastinação.`, onClick)
      }
    }
  }
}

export function startReminders(onClick: () => void): void {
  setTimeout(() => tick(onClick), 20000)
  setInterval(() => tick(onClick), 5 * 60000)
}
