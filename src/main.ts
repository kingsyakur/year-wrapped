import './style.css'
import { example, fallback, moods, prompts, readAnswers, type Story } from './story.ts'

const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const button = (id: string) => el<HTMLButtonElement>(id)
const input = (id: string) => el<HTMLInputElement>(id)
const make = <K extends keyof HTMLElementTagNameMap>(tag: K, text: string, className = '') => {
  const node = document.createElement(tag)
  node.textContent = text
  node.className = className
  return node
}
let story = example
let slide = 0
let published = ''
let removal = ''
let returnToEditor = false

function view(id: string) {
  for (const section of ['home', 'editor', 'viewer', 'load']) el(section).hidden = id !== section
  window.scrollTo(0, 0)
}

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch('/api/recaps/' + path, init)
  const data = await response.json()
  if (!response.ok) throw new Error(data.error ?? 'Something went wrong. Please try again.')
  return data
}
const send = (body: unknown) => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })

for (const [index, [key, label, sample]] of prompts.entries()) {
  const field = make('label', '')
  field.append(make('span', String(index + 1).padStart(2, '0'), 'num'), document.createTextNode(' ' + label))
  const box = make('input', '')
  box.name = key
  box.placeholder = sample
  box.maxLength = [120, 120, 80, 80, 24][index]
  box.required = true
  field.append(box)
  el('fields').append(field)
}
for (let i = 0; i < 4; i++) {
  const field = make('label', ['Jan–Mar', 'Apr–Jun', 'Jul–Sep', 'Oct–Dec'][i])
  const select = make('select', '')
  select.name = 'quarters'
  select.required = true
  const placeholder = make('option', 'Choose…')
  placeholder.value = ''
  select.append(placeholder, ...moods.map(mood => make('option', mood)))
  field.append(select)
  el('quarters').append(field)
}

function renderSlide() {
  const a = story.answers
  const pages = [
    ['✷', 'THE BIG REVEAL', story.persona, 'The year in one word: ' + a.word],
    ['✦', 'THE HIGHLIGHT REEL', a.highlight, 'The moment you kept replaying.'],
    ['↗', 'ONE FOR THE TROPHY CASE', a.win, 'This one belongs to you.'],
    ['◈', 'POSTCARD & PLAYLIST', a.place, 'On repeat: ' + a.song],
    ['◒', 'THE MOOD CALENDAR', 'Four seasons of feeling', ''],
    ['✺', 'NEXT CHAPTER: 2027', story.poem, story.intention],
  ]
  const [icon, kicker, title, detail] = pages[slide]
  const content = make('div', '', 'reveal')
  content.append(make('p', icon, 'slide-icon'), make('p', kicker, 'slide-tag'), make('h2', title))
  if (detail) content.append(make('p', detail, 'slide-detail'))
  if (slide === 4) {
    const list = make('ul', '', 'moods')
    a.quarters.forEach((mood, i) => {
      const item = make('li', '')
      item.append(make('b', 'Q' + (i + 1)), make('span', mood))
      list.append(item)
    })
    content.append(list)
  }
  el('deck').dataset.slide = String(slide)
  el('slide-content').replaceChildren(content)
  el('count').textContent = `${String(slide + 1).padStart(2, '0')} / 06`
  el('progress').replaceChildren(...pages.map((_, i) => make('span', '', i <= slide ? 'filled' : '')))
  button('prev').disabled = slide === 0
  button('next').disabled = slide === pages.length - 1
}

function move(direction: number) {
  const next = Math.min(5, Math.max(0, slide + direction))
  if (next !== slide) { slide = next; renderSlide() }
}

function updateSharing(views?: number) {
  el('sharing').hidden = !published
  el('publishing').hidden = Boolean(published)
  button('remove').hidden = !removal
  input('share-url').value = published ? new URL('/r/' + published, location.origin).href : ''
  el('views').textContent = views === undefined ? '' : `${views} ${views === 1 ? 'view' : 'views'}`
}

function openStory(value: Story, note: string, id = '', views?: number) {
  story = value
  slide = 0
  published = id
  removal = ''
  input('featured').checked = false
  el('deck-title').textContent = value.persona
  el('source').textContent = note
  el('deck-status').textContent = ''
  el('deck-back').textContent = returnToEditor ? '← Edit answers' : '← Back home'
  updateSharing(views)
  renderSlide()
  view('viewer')
}

button('start').onclick = () => { view('editor'); el('fields').querySelector('input')?.focus() }
button('back-home').onclick = () => view('home')
button('deck-back').onclick = () => {
  if (location.pathname.startsWith('/r/')) location.assign('/')
  else { view(returnToEditor ? 'editor' : 'home'); if (!returnToEditor) void wall() }
}
button('demo').onclick = () => {
  returnToEditor = false
  openStory(example, 'An example story, ready to swipe through.')
}
button('prev').onclick = () => move(-1)
button('next').onclick = () => move(1)
el('deck').onkeydown = event => {
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault()
    move(event.key === 'ArrowLeft' ? -1 : 1)
  }
}
let touchX = 0, touchY = 0
el('deck').addEventListener('touchstart', event => {
  touchX = event.changedTouches[0].clientX
  touchY = event.changedTouches[0].clientY
}, { passive: true })
el('deck').addEventListener('touchend', event => {
  const dx = event.changedTouches[0].clientX - touchX
  const dy = event.changedTouches[0].clientY - touchY
  if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) move(dx < 0 ? 1 : -1)
}, { passive: true })

el<HTMLFormElement>('answers').onsubmit = async event => {
  event.preventDefault()
  const form = new FormData(el<HTMLFormElement>('answers'))
  const status = el('form-status')
  const submit = button('generate')
  submit.disabled = true
  status.textContent = 'Unwrapping your story…'
  try {
    const answers = readAnswers({ ...Object.fromEntries(form.entries()), quarters: form.getAll('quarters') })
    const result = await api<{ story: Story; limited?: boolean }>('generate', send({ answers }))
      .catch(() => ({ story: fallback(answers), limited: false }))
    returnToEditor = true
    openStory(result.story, result.story.source === 'gateway' ? 'Written with Netlify AI Gateway.'
      : result.limited ? 'Daily AI limit reached. Here’s your handcrafted recap instead.'
        : 'The AI is resting. Here’s your handcrafted recap instead.')
    status.textContent = ''
  } catch (error) {
    status.textContent = (error as Error).message
  } finally {
    submit.disabled = false
  }
}

button('publish').onclick = async () => {
  if (!confirm('Publish this recap? Anyone with the link can read these answers.')) return
  const publish = button('publish')
  publish.disabled = true
  el('deck-status').textContent = 'Publishing…'
  try {
    const result = await api<{ id: string; token: string }>('publish', send({ story, featured: input('featured').checked }))
    published = result.id
    removal = result.token
    try { localStorage.setItem('recap-removal:' + published, removal) } catch { /* session removal still works */ }
    updateSharing()
    el('deck-status').textContent = 'Published. Keep your link to revisit your recap.'
  } catch (error) {
    el('deck-status').textContent = (error as Error).message
  } finally { publish.disabled = false }
}

button('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(input('share-url').value)
    el('deck-status').textContent = 'Link copied.'
  } catch {
    input('share-url').select()
    el('deck-status').textContent = 'Select and copy the link above.'
  }
}
button('remove').onclick = async () => {
  if (!confirm('Permanently remove this published recap?')) return
  button('remove').disabled = true
  try {
    await api(published, { method: 'DELETE', headers: { Authorization: 'Bearer ' + removal } })
    try { localStorage.removeItem('recap-removal:' + published) } catch { /* storage is optional */ }
    if (location.pathname.startsWith('/r/')) history.replaceState(null, '', '/')
    published = ''
    removal = ''
    updateSharing()
    el('deck-status').textContent = 'Your published copy was removed.'
  } catch (error) {
    el('deck-status').textContent = (error as Error).message
  } finally { button('remove').disabled = false }
}

function wrap(context: CanvasRenderingContext2D, text: string, width: number) {
  const tokens = text.split(/\s+/u).flatMap(word => {
    if (context.measureText(word).width <= width) return [word]
    const parts: string[] = []
    let part = ''
    for (const char of word) {
      if (part && context.measureText(part + char).width > width) { parts.push(part); part = '' }
      part += char
    }
    return [...parts, part]
  })
  const lines: string[] = []
  let line = ''
  for (const word of tokens) {
    const next = line ? line + ' ' + word : word
    if (line && context.measureText(next).width > width) { lines.push(line); line = word }
    else line = next
  }
  if (line) lines.push(line)
  return lines
}
button('download').onclick = () => {
  const canvas = make('canvas', '')
  canvas.width = 1080
  canvas.height = 1350
  const ctx = canvas.getContext('2d')
  if (!ctx) { el('deck-status').textContent = 'Card export is unavailable in this browser.'; return }
  ctx.fillStyle = '#f2ac91'; ctx.fillRect(0, 0, 1080, 1350)
  ctx.fillStyle = '#211638'; ctx.fillRect(38, 38, 1004, 1274)
  ctx.strokeStyle = '#af96f0'; ctx.lineWidth = 2
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.ellipse(815, 315, 174 + 31 * i, 83 + 21 * i, -0.6, 0, 2 * Math.PI); ctx.stroke()
  }
  ctx.fillStyle = '#fac0a6'; ctx.font = 'bold 38px sans-serif'; ctx.fillText('✷  MY 2026, UNWRAPPED', 100, 150)
  ctx.fillStyle = '#e3fc9b'; ctx.font = 'bold 176px Georgia'; ctx.fillText('2026', 95, 366)
  ctx.fillStyle = '#fff6e9'; ctx.font = 'bold 85px Georgia'
  let y = 580
  for (const line of wrap(ctx, story.persona, 860)) { ctx.fillText(line, 100, y); y += 96 }
  ctx.fillStyle = '#fac0a6'; ctx.font = 'italic 48px Georgia'
  for (const line of wrap(ctx, story.poem, 850)) { ctx.fillText(line, 100, y + 30); y += 60 }
  ctx.fillStyle = '#e3fc9b'; ctx.font = 'bold 35px sans-serif'; ctx.fillText('THE YEAR IN A WORD', 100, 1150)
  ctx.fillStyle = '#fff6e9'; ctx.font = 'bold 51px Georgia'; ctx.fillText(story.answers.word, 100, 1223, 850)
  const link = make('a', '')
  link.download = 'my-2026-unwrapped.png'
  link.href = canvas.toDataURL('image/png')
  link.click()
  el('deck-status').textContent = 'Your recap card is ready.'
}

async function wall() {
  const status = el('wall-status')
  try {
    const { recaps } = await api<{ recaps: { id: string; persona: string; word: string; views: number }[] }>('wall')
    el('wall').replaceChildren(...recaps.map(item => {
      const link = make('a', '', 'tile')
      link.href = '/r/' + encodeURIComponent(item.id)
      link.append(make('span', '✦  ' + item.word, 'tile-word'), make('strong', item.persona),
        make('span', `${item.views} ${item.views === 1 ? 'view' : 'views'} →`, 'tile-meta'))
      return link
    }))
    status.textContent = recaps.length ? '' : 'No recaps on the wall yet. Yours could be first.'
  } catch { status.textContent = 'The wall is taking a moment. You can still make a recap.' }
}

async function loadShared(id: string) {
  view('load')
  try {
    const shared = await api<{ story: Story; views: number }>(encodeURIComponent(id))
    openStory(shared.story, 'A shared 2026 recap.', id, shared.views)
    try { removal = localStorage.getItem('recap-removal:' + id) ?? '' } catch { /* storage is optional */ }
    updateSharing(shared.views)
  } catch (error) {
    el('load').querySelector('h2')!.textContent = 'Recap unavailable'
    el('load-status').textContent = (error as Error).message
  }
}
if (location.pathname.startsWith('/r/')) void loadShared(location.pathname.split('/')[2])
else void wall()
