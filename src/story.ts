export const prompts = [
  ['highlight', 'The moment you keep replaying', 'A dinner that lasted until midnight'],
  ['win', 'A win worth celebrating', 'I finally finished my first 10K'],
  ['place', 'A place that stayed with you', 'A rainy train platform in Bandung'],
  ['song', 'The soundtrack of your year', 'A song that always got the windows down'],
  ['word', 'Your year in one word', 'Becoming'],
] as const

export const moods = ['Curious', 'Steady', 'Bold', 'Worn out', 'Joyful', 'Hopeful'] as const
export type Answers = Record<typeof prompts[number][0], string> & { quarters: string[] }
export type Story = {
  answers: Answers
  persona: string
  poem: string
  intention: string
  source: 'gateway' | 'offline'
}
export const limits = { persona: 58, poem: 150, intention: 120 } as const

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Expected an object.')
  return value as Record<string, unknown>
}

function line(value: unknown, max: number): string {
  if (typeof value !== 'string') throw new Error('Complete all the fields to continue.')
  const clean = value.trim().replace(/\s+/g, ' ')
  if (!clean || clean.length > max) throw new Error(`Use 1–${max} characters in each answer.`)
  return clean
}

export function readAnswers(value: unknown): Answers {
  const raw = record(value)
  const { quarters } = raw
  if (!Array.isArray(quarters) || quarters.length !== 4 ||
    quarters.some(mood => !moods.some(option => option === mood))) throw new Error('Choose a mood for every quarter.')
  return {
    highlight: line(raw.highlight, 120), win: line(raw.win, 120), place: line(raw.place, 80),
    song: line(raw.song, 80), word: line(raw.word, 24), quarters,
  }
}

export function readLines(value: unknown) {
  const raw = record(value)
  return { persona: line(raw.persona, limits.persona), poem: line(raw.poem, limits.poem),
    intention: line(raw.intention, limits.intention) }
}

export function readStory(value: unknown): Story {
  const raw = record(value)
  return { answers: readAnswers(raw.answers), ...readLines(raw), source: raw.source === 'gateway' ? 'gateway' : 'offline' }
}

export function fallback(answers: Answers): Story {
  return {
    answers, source: 'offline',
    persona: `The ${answers.quarters[3]} Storykeeper`,
    poem: `A year called ${answers.word.toLowerCase()}: some moments passed, and a few became landmarks.`,
    intention: 'Make a little more room for the things that make me feel alive.',
  }
}

export const example: Story = {
  answers: {
    highlight: 'A midnight dinner on the roof with my oldest friends',
    win: 'Ran my first 10K without stopping',
    place: 'A rainy weekend in Bandung',
    song: 'September — Earth, Wind & Fire',
    word: 'Becoming',
    quarters: ['Curious', 'Worn out', 'Bold', 'Joyful'],
  },
  persona: 'The Rain-Check Romantic',
  poem: 'On rain-slick streets, even ordinary light learned how to dance.',
  intention: 'Say yes to more rooftop dinners and fewer imaginary deadlines.',
  source: 'offline',
}
