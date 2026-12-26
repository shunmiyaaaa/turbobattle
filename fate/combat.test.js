import test from 'node:test'
import assert from 'node:assert/strict'
import { abilities, fight } from './public/combat.js'

function stream(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
const base = {
  id: 'test',
  name: '白狼',
  hp: 120,
  atk: 32,
  def: 20,
  mag: 28,
  spd: 24,
  move: '牙',
  spell: '氷',
  element: '風',
  skills: [],
}
const party = (...skills) => [0, 1, 2].map((i) => ({ ...base, skills: i === 0 ? skills : [] }))
const stable = () => 0.5
function firstHit(source = {}, target = {}, command = '攻撃') {
  const a = party(),
    b = party()
  Object.assign(a[0], source, { spd: 50 })
  Object.assign(b[0], target)
  return fight(a, b, stable, [[command]]).frames[0]
}
test('Element cycle, critical path and guard use independent target parameters', () => {
  const hurt = (x, y, c) => base.hp - firstHit(x, y, c).hp[3]
  assert.ok(hurt({ element: '火' }) > hurt({}))
  assert.ok(hurt({ element: '水' }) < hurt({}))
  assert.ok(hurt({ element: '闇' }, { element: '光' }) > hurt({}))
  assert.ok(hurt({}, { skills: ['鉄壁'] }) < hurt({}))
  assert.ok(hurt({ skills: ['防御無視'] }) > hurt({}))
  assert.ok(hurt({}, { skills: ['絶対領域'] }) === 0)
  assert.ok(hurt({}, { skills: ['魔法反射'] }, '魔法') === 0)
})
test('Orders, target priorities and cooldown', () => {
  const l = party(),
    r = party()
  l[0].spd = 60
  r[1].hp -= 20
  r[2].mag += 10
  assert.equal(fight(l, r, stable, [], '弱者狙い').frames[0].target, 4)
  assert.equal(fight(l, r, stable, [], '強敵狙い').frames[0].target, 5)
  const moves = fight(l, r, stable, [['特技'], ['特技']]).frames.filter((f) => f.actor === 0)
  assert.match(moves[0].text, /牙/)
  assert.match(moves[1].text, /攻撃/)
  const guard = fight(l, r, stable, [['防御']]).frames.find((f) => f.target === 0 && f.actor >= 3)
  assert.ok(guard.hp[0] > 100)
})
test('Replays are deterministic. Manual orders do not rewrite previous turns.', () => {
  const a = party('神速', '吸血', '毒刃'),
    b = party('蘇生', '不死鳥', '身代わり')
  const snapshot = structuredClone([a, b])
  for (let i = 0; i < 20; i++) {
    const first = fight(a, b, stream(i))
    assert.deepEqual(first, fight(a, b, stream(i)))
    const manual = fight(a, b, stream(i), [[], ['防御']])
    assert.deepEqual(
      first.frames.filter((f) => f.turn === 1),
      manual.frames.filter((f) => f.turn === 1),
    )
  }
  assert.deepEqual([a, b], snapshot)
})
test('Resurrection and random ability combinations terminate with valid snapshots', () => {
  const abilitiesList = Object.keys(abilities)
  assert.deepEqual(
    new Set(Object.values(abilities).map((x) => x.rank)),
    new Set('N R SR SSR UR LR EX'.split(' ')),
  )
  for (let seed = 0; seed < 500; seed++) {
    const rng = stream(seed)
    const units = Array.from({ length: 6 }, () => ({
      ...base,
      atk: 1 + Math.floor(100 * rng()),
      hp: 1 + Math.floor(300 * rng()),
      skills: seed === 0 ? abilitiesList : abilitiesList.filter(() => rng() < 0.12),
    }))
    const r = fight(units.slice(0, 3), units.slice(3), rng)
    assert.ok(r.turns <= 12 && r.frames.length > 0 && r.frames.length <= 180)
    for (const f of r.frames) {
      assert.ok(f.actor >= 0 && f.actor <= 5 && f.target >= 0 && f.target <= 5)
      assert.ok(f.hp.every((n, i) => Number.isInteger(n) && n >= 0 && n <= units[i].hp))
      assert.ok(f.turn <= r.turns)
    }
    for (let actor = 0; actor < 6; actor++) {
      assert.ok(r.frames.filter((f) => f.actor === actor && f.text.startsWith('不死鳥！')).length <= 2)
    }
  }
})

test('Every reward category has seven rarities, distinct effects, and usable descriptions', () => {
  const rows = Object.values(abilities)
  assert.ok(rows.length >= 100)
  assert.equal(new Set(rows.map((r) => r.desc)).size, rows.length)
  for (const type of ['攻撃', '防御', '魔法', '特殊']) {
    for (const rank of 'N R SR SSR UR LR EX'.split(' ')) {
      assert.ok(rows.some((r) => r.rank === rank && r.type === type && r.desc.length >= 6))
    }
  }
})
test('A basic strike lands through maximum evasion. A special can miss.', () => {
  const left = party(),
    right = party('回避術')
  left[0].spd = 100
  assert.match(fight(left, right, () => 0, [['攻撃']]).frames[0].text, /攻撃/)
  assert.match(fight(left, right, () => 0, [['特技']]).frames[0].text, /回避/)
})
test('On-death explosions trigger after revival but never bounce between enemies', () => {
  const left = party('死亡爆発', '不死鳥'),
    right = party('死亡爆発', '不死鳥')
  left[0].spd = 100
  left[0].atk = 500
  const r = fight(left, right, stable)
  assert.match(r.frames[1].text, /不死鳥/)
  assert.match(r.frames[2].text, /死亡爆発/)
  assert.equal(r.frames[2].hp[0], 24)
  assert.equal(r.frames[2].hp[3], 60)
})
test('Only one bonus action on a multi-kill, even with a second chance to kill', () => {
  const a = party('再行動')
  a[0].spd = 100
  a[0].atk = 500
  const r = fight(a, party(), stable)
  assert.equal(r.frames.filter((f) => f.turn === 1 && f.actor === 0).length, 2)
  assert.match(r.frames[1].text, /再行動/)
})
