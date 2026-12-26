import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fight, abilities } from './public/combat.js'
import { random } from './public/game.js'

const member = (...skills) => ({
  id: 'demo',
  name: '剣士',
  hp: 150,
  atk: 32,
  def: 20,
  mag: 30,
  spd: 25,
  element: '火',
  skills,
})
const fixed = () => 0.5
const squad = (...skills) => [member(...skills), member(), member()]
const hit = (f, i, name) => f.triggers.some((t) => t.i === i && t.name === name)

test('A reflected spell belongs to the defender. Failed random effects are absent.', () => {
  const a = squad('毒刃', '魔力増幅'),
    b = squad('魔法反射')
  const f = fight(a, b, fixed, [['魔法']]).frames[0]
  assert.ok(hit(f, 3, '魔法反射'))
  assert.ok(hit(f, 0, '魔力増幅'))
  assert.ok(!hit(f, 0, '毒刃'))
  assert.equal(f.actor, 3)
})
test('The extra hit has its own trigger, including the supporting ally', () => {
  const a = squad('二回攻撃', '強打'),
    b = squad('鉄壁')
  b[1].skills = ['守りの旗']
  const [f, g] = fight(a, b, fixed).frames
  assert.ok(hit(f, 0, '強打') && hit(f, 3, '鉄壁') && hit(f, 4, '守りの旗'))
  assert.ok(!hit(f, 0, '二回攻撃'))
  assert.ok(hit(g, 0, '二回攻撃'))
})
test('Triggers are deduplicated and deterministic across replays', () => {
  for (let i = 0; i < 100; i++) {
    const r = random(i)
    const all = Array.from({ length: 6 }, () => member(...Object.keys(abilities).filter(() => r() < 0.13)))
    const run = () => fight(all.slice(0, 3), all.slice(3), random(i))
    const { frames } = run()
    assert.deepEqual(run().frames, frames)
    for (const f of frames) {
      assert.ok(Array.isArray(f.triggers))
      assert.equal(f.triggers.length, new Set(f.triggers.map((t) => t.i + ':' + t.name)).size)
      for (const { i, name } of f.triggers) assert.ok(i >= 0 && i < 6 && abilities[name])
    }
  }
})

test('Opening resonance, guard retaliation and healing, then a strike on a larger opponent', () => {
  const a = squad('同族共鳴', '盾の極意', '深呼吸', '巨人狩り')
  const b = squad()
  a[0].spd = 15
  b[0].hp = 360
  const { frames } = fight(a, b, fixed, [['防御'], ['攻撃']])
  for (const name of a[0].skills) assert.ok(frames.some((f) => hit(f, 0, name)), name)
})
