export interface ViralTip {
  title: string
  flop: string
  viral: string
  how: string
}

/** Ensinamentos do vídeo "flopado × viral": cada linha contrasta o erro com o que funciona. */
export const VIRAL_TIPS: ViralTip[] = [
  {
    title: 'Conflito, não só contexto',
    flop: 'Contexto',
    viral: 'Conflito',
    how: 'Não comece explicando o cenário. Comece pelo problema, a tensão ou a dor: o que está em jogo, o que deu errado, o que a pessoa teme perder.'
  },
  {
    title: 'Título forte na tela',
    flop: 'Nada na tela',
    viral: 'Título forte',
    how: 'Coloque um título nos primeiros segundos: uma frase curta, direta, que prenda quem está passando o dedo.'
  },
  {
    title: 'Tema genérico (amplo)',
    flop: 'Específico demais',
    viral: 'Genérico',
    how: 'Um assunto específico demais fala com pouca gente. Escolha um tema que muita gente entende e valoriza, e traga o recorte no jeito de contar.'
  },
  {
    title: 'Pouca edição',
    flop: 'Muita edição',
    viral: 'Pouca edição',
    how: 'Efeitos, zoom e inserções em excesso atrapalham. Faça um vídeo simples e limpo; a mensagem é o que segura.'
  },
  {
    title: 'Intenção clara',
    flop: 'Aleatório',
    viral: 'Intenção',
    how: 'Saiba qual é o objetivo antes de gravar (crescimento, vendas, autoridade). Cada vídeo precisa servir a um propósito.'
  }
]

export const VIRAL_PROMPT =
  'Princípios de vídeo viral (use como régua):\n' +
  VIRAL_TIPS.map((t, i) => `${i + 1}. ${t.title}: ${t.how} (evitar: ${t.flop}; buscar: ${t.viral})`).join('\n')
