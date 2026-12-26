import { JSDOM } from 'jsdom'
import test from 'node:test'
import assert from 'node:assert/strict'
import { reveal, clearShow, combatEffect, entrance } from './public/rush.js'
const { window: w } = new JSDOM('<main><div id="stage"><div id="a3"></div></div></main>')
globalThis.document = w.document
globalThis.matchMedia = () => ({ matches: false })
const q = (s) => document.querySelector(s)
const unit = { id: 'heroFelica', name: '勇者フェリカ' }
test('EX comeback, active push, replay, no duplicated timers', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const sounds = []
  reveal(
    { ...unit, rank: 'EX', reward: '竜神化', demo: true },
    (n) => sounds.push(n),
    () => {},
  )
  assert.equal(q('#stage').inert, true)
  t.mock.timers.tick(1270)
  assert.equal(q('.rack').textContent, '767')
  t.mock.timers.tick(200)
  assert.ok(q('.silence'))
  t.mock.timers.tick(660)
  assert.ok(q('.intrude'))
  t.mock.timers.tick(600)
  q('.push').click()
  assert.equal(q('.rack').textContent, '777')
  t.mock.timers.tick(570)
  assert.ok(q('.spectrum.won'))
  assert.equal(sounds.at(-1), 'jackpot')
  assert.equal(q('.jack div').textContent, 'SSR')
  t.mock.timers.tick(710)
  assert.equal(q('.jack div').textContent, 'EX')
  q('.again').click()
  q('.bypass').click()
  t.mock.timers.tick(10000)
  assert.equal(sounds.filter((n) => n === 'jackpot').length, 1)
  assert.equal(q('.rush'), null)
  assert.equal(q('#stage').inert, false)
})
test('all tiers auto finish, skip, and leave stage accessible', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  for (const rank of ['N', 'R', 'SR', 'SSR', 'UR', 'LR', 'EX', '覚醒']) {
    const sounds = []
    reveal(
      { ...unit, rank, reward: 'テスト', variant: 1 },
      (n) => sounds.push(n),
      () => {},
    )
    for (let i = 0; i < 80; i++) t.mock.timers.tick(100)
    assert.equal(q('.rush'), null, rank)
    assert.equal(sounds.includes('jackpot'), !['N', 'R', 'SR'].includes(rank))
  }
  entrance([unit, unit, unit], () => {})
  assert.equal(document.querySelectorAll('.shard').length, 3)
  clearShow()
  const cut = combatEffect(
    { actor: 0, target: 3, text: '会心 −352', hp: [1, 1, 1, 0] },
    [unit],
    () => {},
    true,
  )
  assert.ok(cut)
  assert.match(q('.critical').textContent, /352/)
  t.mock.timers.tick(900)
  assert.equal(q('.splash'), null)
})
