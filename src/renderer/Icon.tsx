import type { ReactNode } from 'react'

export type IconName =
  | 'deposito' | 'hoje' | 'foco' | 'estudio' | 'config' | 'sparkle' | 'check' | 'x' | 'plus'
  | 'copy' | 'external' | 'left' | 'right' | 'trash' | 'clock' | 'plug' | 'bulb' | 'refresh'
  | 'moon' | 'send' | 'archive' | 'target' | 'trophy' | 'flame' | 'metas' | 'placar'

const P: Partial<Record<IconName, ReactNode>> = {
  deposito: (<><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="3.2" /></>),
  hoje: (<><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4" /></>),
  foco: (<><circle cx="12" cy="12" r="5" /><path d="M12 3v3M12 18v3M3 12h3M18 12h3" /></>),
  estudio: (<><rect x="3" y="5" width="18" height="14" rx="3.5" /><path d="M10.2 9.4l4.6 2.6-4.6 2.6z" /></>),
  config: (<><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></>),
  sparkle: (<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9zM18.5 16.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z" />),
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  x: <path d="M6 6l12 12M18 6L6 18" />,
  plus: <path d="M12 5v14M5 12h14" />,
  copy: (<><rect x="9" y="9" width="11" height="11" rx="2.5" /><path d="M5 15V7a2 2 0 012-2h8" /></>),
  external: <path d="M14 4h6v6M20 4l-9 9M18 14v4a2 2 0 01-2 2H6a2 2 0 01-2-2V8a2 2 0 012-2h4" />,
  left: <path d="M15 5l-7 7 7 7" />,
  right: <path d="M9 5l7 7-7 7" />,
  trash: <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 002 2h6a2 2 0 002-2l1-12M9 7V4h6v3" />,
  clock: (<><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>),
  plug: <path d="M9 7V3M15 7V3M7 7h10v4a5 5 0 01-10 0zM12 16v5" />,
  bulb: <path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0012 3z" />,
  refresh: <path d="M20 12a8 8 0 10-2.3 5.7M20 5v5h-5" />,
  moon: <path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z" />,
  send: <path d="M4 12l16-8-6 16-3-7z" />,
  target: (<><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><path d="M12 12l6.5-6.5M16.5 5.5h2v2" /></>),
  trophy: <path d="M8 4h8v5a4 4 0 01-8 0zM8 6H5a3 3 0 003 4M16 6h3a3 3 0 01-3 4M12 13v4M9 20h6M10 17h4" />,
  flame: <path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 01-10 0c0-2 1-3.2 2-4.2.2 1.2.8 1.9 1.6 2.2C10.2 8.5 10.6 5.5 12 3z" />,
  archive: (<><rect x="3" y="4" width="18" height="5" rx="1.5" /><path d="M5 9v9a2 2 0 002 2h10a2 2 0 002-2V9M10 13h4" /></>)
}

/* ícones "sólido leve": miolo translúcido (.f) + contorno fino; pontos sólidos (.s) */
const DUO: Partial<Record<IconName, ReactNode>> = {
  deposito: (<><path className="f" d="M3.5 13l2.2-6.2a2 2 0 011.9-1.3h8.8a2 2 0 011.9 1.3L20.5 13v4a2 2 0 01-2 2h-13a2 2 0 01-2-2z" /><path d="M3.5 13l2.2-6.2a2 2 0 011.9-1.3h8.8a2 2 0 011.9 1.3L20.5 13v4a2 2 0 01-2 2h-13a2 2 0 01-2-2zM3.5 13h4.6l1 2.2h5.8l1-2.2h4.6" /></>),
  hoje: (<><circle className="f" cx="12" cy="12" r="5.2" /><circle cx="12" cy="12" r="5.2" /><path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M5.5 18.5l1.4-1.4M17.1 6.9l1.4-1.4" /></>),
  metas: (<><circle className="f" cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.3" /><circle className="s" cx="12" cy="12" r="1.7" /></>),
  foco: (<><circle className="f" cx="12" cy="13.5" r="7.5" /><circle cx="12" cy="13.5" r="7.5" /><path d="M9.5 3h5M12 3v3M12 13.5l2.7-2.7" /></>),
  estudio: (<><rect className="f" x="3" y="5" width="18" height="14" rx="4" /><rect x="3" y="5" width="18" height="14" rx="4" /><path className="s" d="M10.4 9.6v4.8l4-2.4z" /></>),
  placar: (<><path className="f" d="M8 4h8v5.2a4 4 0 01-8 0z" /><path d="M8 4h8v5.2a4 4 0 01-8 0zM8 6H5.2a2.8 2.8 0 002.9 4.2M16 6h2.8a2.8 2.8 0 01-2.9 4.2M12 13.2V17M8.5 20h7M9.8 17h4.2" /></>),
  config: (<><circle className="f" cx="15" cy="7" r="2.4" /><circle className="f" cx="9" cy="17" r="2.4" /><path d="M4 7h8.6M17.4 7H20M4 17h2.6M11.4 17H20" /><circle cx="15" cy="7" r="2.4" /><circle cx="9" cy="17" r="2.4" /></>)
}

export function Icon({ name, size = 18 }: { name: IconName; size?: number }): JSX.Element {
  const duo = DUO[name]
  if (duo)
    return (
      <svg className="duo" viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {duo}
      </svg>
    )
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {P[name]}
    </svg>
  )
}

export function Logo({ size = 30 }: { size?: number }): JSX.Element {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden>
      <defs>
        <linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#c4b5fd" />
          <stop offset="1" stopColor="#7c3aed" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="44" height="44" rx="14" fill="#1b1530" stroke="url(#lg)" strokeWidth="2" />
      <circle cx="24" cy="24" r="12" fill="none" stroke="url(#lg)" strokeWidth="3.5" />
      <circle cx="24" cy="24" r="4.5" fill="url(#lg)" />
    </svg>
  )
}
