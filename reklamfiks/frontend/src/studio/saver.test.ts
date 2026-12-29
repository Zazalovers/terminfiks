import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { makeSaver, type SaveState } from './saver'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

const setup = () => {
  const sent: string[] = []
  const answers: (() => void)[] = []
  const failures: (() => void)[] = []
  const states: SaveState[] = []
  const send = (value: string) => new Promise<void>((resolve, reject) => {
    sent.push(value)
    answers.push(resolve)
    failures.push(() => reject(new Error('offline')))
  })
  const saver = makeSaver(send, (state) => states.push(state), 700)
  return { sent, answers, failures, states, saver }
}
const settle = () => vi.advanceTimersByTimeAsync(0)

it('waits for a pause in typing and only sends the newest version', async () => {
  const { sent, answers, states, saver } = setup()
  saver.change('a')
  await vi.advanceTimersByTimeAsync(500)
  saver.change('ab')
  await vi.advanceTimersByTimeAsync(500)
  expect(sent).toEqual([])
  await vi.advanceTimersByTimeAsync(200)
  expect(sent).toEqual(['ab'])
  answers[0]()
  await settle()
  expect(states.at(-1)).toBe('saved')
})

it('sends one version after the other, so an old one never wins', async () => {
  const { sent, answers, states, saver } = setup()
  saver.change('a')
  await vi.advanceTimersByTimeAsync(700)
  saver.change('b')
  await vi.advanceTimersByTimeAsync(700)
  expect(sent).toEqual(['a'])
  answers[0]()
  await settle()
  expect(sent).toEqual(['a', 'b'])
  expect(states.at(-1)).toBe('waiting')
  answers[1]()
  await settle()
  expect(states.at(-1)).toBe('saved')
})

it('saves at once when somebody leaves the page', async () => {
  const { sent, answers, saver } = setup()
  saver.change('a')
  const done = saver.flush()
  expect(sent).toEqual(['a'])
  answers[0]()
  expect(await done).toBe(true)
  expect(await saver.flush()).toBe(true) // nothing left to do
  expect(sent).toEqual(['a'])
})

it('says so when saving failed, and tries again by itself', async () => {
  const { sent, answers, failures, states, saver } = setup()
  saver.change('a')
  const done = saver.flush()
  failures[0]()
  expect(await done).toBe(false)
  expect(states.at(-1)).toBe('failed')
  await vi.advanceTimersByTimeAsync(5000)
  expect(sent).toEqual(['a', 'a'])
  answers[1]()
  await settle()
  expect(states.at(-1)).toBe('saved')
})
