import assert from 'node:assert/strict'
import { example } from '../src/story.ts'

const base = process.argv[2] ?? 'http://localhost:8888'
const requireAI = process.argv.includes('--require-ai')
const request = (path, init) => fetch(new URL(path, base), init)
const api = (path, init) => request('/api/recaps/' + path, init)
const post = (path, body) => api(path, {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
})

const invalid = await post('generate', { answers: {} })
assert.equal(invalid.status, 400)
const response = await post('generate', { answers: example.answers })
assert.equal(response.status, 200)
const { story, usage } = await response.json()
if (requireAI) assert.equal(story.source, 'gateway')
console.log('Generation:', story.source, usage ?? '(no AI usage)')
const created = await post('publish', { story, featured: true })
assert.equal(created.status, 201, await created.clone().text())
const { id, token } = await created.json()
try {
  const route = await request('/r/' + id)
  assert.equal(route.status, 200)
  assert.match(await route.text(), /My 2026, Unwrapped/)
  const a = await api(id)
  assert.equal(a.status, 200)
  assert.deepEqual(await a.json(), { story, views: 1 })
  assert.equal((await (await api(id)).json()).views, 2)
  const { recaps } = await (await api('wall')).json()
  assert.equal(recaps.find(row => row.id === id)?.views, 2)
  assert.equal((await api(id, { method: 'DELETE' })).status, 401)
  console.log('Published recap opened at /r/:id, incremented views, and appeared on the wall.')
} finally {
  const removed = await api(id, { method: 'DELETE', headers: { Authorization: 'Bearer ' + token } })
  assert.equal(removed.status, 200)
  assert.equal((await api(id)).status, 404)
  assert.equal((await (await api('wall')).json()).recaps.some(row => row.id === id), false)
  console.log('Removed test recap; share lookup is HTTP 404 and wall no longer lists it.')
}
