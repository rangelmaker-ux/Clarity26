import { useEffect, useState } from 'react'
import { playSfx } from '../sfx'

export function Onboarding({ onDone }: { onDone: (name: string) => void }): JSX.Element {
  const [step, setStep] = useState(0)
  const [name, setName] = useState('')
  useEffect(() => {
    playSfx('alert')
  }, [])
  const next = (): void => {
    playSfx('click')
    setStep((s) => s + 1)
  }
  const finish = (): void => {
    playSfx('level')
    onDone(name.trim())
  }
  return (
    <div className="boot">
      <div className="boot-card" key={step}>
        <div className="quest-tag">[ SISTEMA ]</div>
        {step === 0 && (
          <>
            <h1>Um novo jogador foi detectado.</h1>
            <p className="sub">Antes de começar, o sistema precisa saber quem você é.</p>
            <button className="btn primary" onClick={next}>Continuar</button>
          </>
        )}
        {step === 1 && (
          <>
            <h1>Como você quer ser chamado?</h1>
            <input autoFocus className="boot-input" value={name} maxLength={30} placeholder="Seu nome ou apelido" onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && name.trim() && next()} />
            <button className="btn primary" disabled={!name.trim()} onClick={next}>Confirmar</button>
          </>
        )}
        {step === 2 && (
          <>
            <h1>Bem-vindo, {name.trim()}.</h1>
            <p className="sub">O sistema foi iniciado. A procrastinação já está te observando.</p>
            <button className="btn primary" onClick={finish}>Começar</button>
          </>
        )}
      </div>
    </div>
  )
}
