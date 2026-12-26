import { test } from 'node:test'
import assert from 'node:assert/strict'
import { start, unit, act, simulate, random, scene } from './public/game.js'
import { beginTrial, challenge } from './public/growth.js'

const altar = (seed = 19) => ({
  ...start(seed),
  phase: 'draw',
  i: 3,
  team: ['heroFelica', 'am', 'linea'].map((id) => unit(id)),
})

test('A duplicate records its real boost. Training stacks on that value without rerolling the next scene', () => {
  const s = altar()
  act(s, { f: 0, n: '通常' })
  assert.equal(s.growth.duplicate, true)
  assert.equal(s.reward, '連携')
  const skipped = structuredClone(s)
  const trial = beginTrial(s)
  assert.deepEqual(
    trial.sequences.map((x) => x.length),
    [3, 4, 5],
  )
  assert.equal(beginTrial(JSON.parse(JSON.stringify(s))), undefined)
  assert.equal(trial.complete(trial.sequences), true)
  assert.equal(trial.complete(trial.sequences), false)
  assert.equal(s.team[0].atk, trial.values[3])
  assert.ok(s.team[0].atk > skipped.team[0].atk)
  assert.deepEqual(s.team.slice(1), skipped.team.slice(1))
  assert.equal(challenge(s), undefined)
  act(s, { f: 0 })
  act(skipped, { f: 0 })
  assert.deepEqual(s.foes, skipped.foes)
  assert.equal(s.battleSeed, skipped.battleSeed)
  assert.equal(s.step, skipped.step)
})

test('Only the consecutive correct prefix scores. Old sessions cannot claim a reward after leaving the result', () => {
  for (let i = 0; i < 4; i++) {
    const s = altar(242)
    act(s, { f: 2, n: '魔法' })
    const trial = beginTrial(s)
    const answers = structuredClone(trial.sequences)
    if (i < 3) answers[i][0] = -1
    trial.complete(answers)
    assert.equal(s.growth.trial.rounds, i)
    assert.equal(s.team[2][trial.key], trial.values[i])
    assert.equal(s.team[0].training, undefined)
  }
  const s = altar()
  act(s, { f: 0, n: '通常' })
  const t = beginTrial(s)
  act(s, { f: 0 })
  assert.ok(!t.complete(t.sequences))
})

test('Reroll replacing a removed skill is a new acquisition. Awakening gives its real ability and stat', () => {
  const s = altar()
  s.gold = 180
  act(s, { f: 0, n: '運命逆転' })
  const n = s.reward
  const r = altar()
  r.team[0].skills.push(n)
  r.gold = 180
  act(r, { f: 0, n: '運命逆転' })
  assert.equal(n, r.reward)
  assert.equal(r.growth.duplicate, false)
  assert.equal(r.growth.erased.length, 0)
  r.phase = 'awake'
  r.flags.good = 3
  act(r, { f: 2, n: '聖剣の勇者' })
  assert.equal(r.growth.skill, '二回攻撃')
  assert.equal(r.growth.trainingStat, 'atk')
  assert.equal(challenge({ ...r, seed: undefined }), undefined)
})

test('Skipping playback shows the same per-member activations as watching it', () => {
  const s = altar()
  s.i = 0
  s.team[0].skills.push('強打', '二回攻撃')
  scene(s, random(12))
  const events = simulate(s).frames.flatMap((x) => x.triggers)
  act(s, { n: [], f: 0 })
  assert.ok(s.growth.triggers[0].強打)
  assert.equal(s.growth.triggers[0].強打, events.filter((x) => x.i === 0 && x.name === '強打').length)
  assert.equal(s.growth.triggers[1].強打, undefined)
})

test('Only the first battle after learning a skill marks it as new, even across a save', () => {
  const s = altar(42)
  act(s, { f: 1, n: '攻撃' })
  const skill = s.reward
  assert.deepEqual(s.team[1].fresh, [skill])
  act(s, { f: 1 })
  const replay = JSON.parse(JSON.stringify(s))
  act(replay, { f: 2, n: [] })
  assert.deepEqual(replay.growth.party[1].fresh, [skill])
  assert.equal(replay.team[1].fresh, undefined)
  assert.ok(replay.team[1].skills.includes(skill))
})
