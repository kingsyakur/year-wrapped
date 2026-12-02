import { test } from 'node:test'
import assert from 'node:assert/strict'
import { example, fallback, readAnswers, readLines, readStory } from '../src/story.ts'

test('normalizes answers and validates a complete story', () => {
  const answers = readAnswers({ ...example.answers, word: '  Keep\n going ' })
  assert.equal(answers.word, 'Keep going')
  assert.deepEqual(readStory({ ...example, answers }), { ...example, answers })
})

test('rejects missing, empty, oversized, and invalid answers', () => {
  for (const raw of [undefined, {}, { ...example.answers, highlight: '  ' },
    { ...example.answers, word: 'x'.repeat(25) },
    { ...example.answers, quarters: ['Joyful', 'Steady', 'fake', 'Bold'] }]) {
    assert.throws(() => readAnswers(raw))
  }
})

test('rejects invalid model output and keeps fallback stories publishable', () => {
  assert.throws(() => readLines({ persona: '', poem: 'a line', intention: 'a plan' }))
  assert.throws(() => readLines({ ...example, poem: 'x'.repeat(151) }))
  const story = fallback(example.answers)
  assert.equal(story.source, 'offline')
  assert.match(story.poem, /becoming/)
  assert.deepEqual(readStory(story), story)
})
