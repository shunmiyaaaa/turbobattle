import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import Ajv from 'ajv'
import { api, update } from './rooms.js'
import { abilities, fight } from './public/combat.js'
import { units, ids, elements, forms, pools, stages, chapters, ranks } from './public/data.js'
import { events } from './public/events.js'
import { act, auto, payable, random, start, stats, finish, roll } from './public/game.js'

const names = Object.keys
const text = { type: 'string', minLength: 1, pattern: '\\S' }
const id = { type: 'string', pattern: '^[a-zA-Z][a-zA-Z0-9_]*$' }
const amount = { type: 'integer', minimum: -9999, maximum: 9999 }
const stat = { type: 'integer', minimum: 1, maximum: 9999 }
const object = (properties, required = names(properties)) => ({
  type: 'object',
  properties,
  required,
  additionalProperties: false,
})
const list = (items, minItems, maxItems) => ({ type: 'array', items, minItems, maxItems })
const tuple = (items, min = items.length) => list(items, min, items.length)
const entries = (additionalProperties, minProperties, propertyNames = text) => ({
  type: 'object',
  minProperties,
  propertyNames,
  additionalProperties,
})
const props = (keys, schema) => Object.fromEntries(keys.map((k) => [k, schema]))
const skill = { enum: names(abilities) }
const element = { enum: elements }
const formName = { enum: forms.map((f) => f[0]) }
const tags = ['good', 'bond', 'luck', 'dragon', 'curse', 'fame', 'bless', 'contract']
const history = Object.entries(events).flatMap(([k, e]) => e[3].map((_, i) => k + '_' + i))
const flags = object(
  props(['only', ...tags, ...history, ...names(units).map((k) => 'kill_' + k)], amount),
  [],
)
const effects = object(
  {
    ...props([...tags, ...names(stats), 'all', 'gold', 'med'], amount),
    next: { enum: names(events) },
    fight: { enum: names(units) },
    form: formName,
    draw: { enum: names(pools) },
    skill,
    prize: skill,
    clear: { enum: [true, 1] },
    chance: tuple([{ type: 'number', exclusiveMinimum: 0, maximum: 1 }, { $ref: '#/definitions/effects' }]),
  },
  [],
)
const choice = tuple([text, text, { $ref: '#/definitions/effects' }])
const schema = {
  definitions: { effects },
  ...object({
    chapters: list(text, 5, 5),
    stages: list({ enum: ['event', 'battle', 'special', 'boss', 'draw'] }, 7, 7),
    units: entries(
      object({
        id,
        name: text,
        kind: { enum: ['hero', 'enemy', 'boss'] },
        element,
        ...props(names(stats), stat),
        skills: { ...list(skill, 1, 8), uniqueItems: true },
        move: text,
        spell: text,
      }),
      60,
      id,
    ),
    abilities: entries(
      object({ rank: { enum: ranks }, desc: text, type: { enum: ['攻撃', '魔法', '防御', '特殊'] } }),
      100,
    ),
    pools: entries(
      tuple([
        { enum: ['', '攻撃', '防御', '魔法', '特殊'] },
        { type: 'integer', minimum: 0, maximum: ranks.length - 1 },
      ]),
      10,
    ),
    forms: list(tuple([text, skill, { enum: names(stats) }, flags, element], 4), 10, 1000),
    events: entries(tuple([text, id, text, list(choice, 2, 3), flags], 4), 80, id),
  }),
}
const validate = new Ajv({ strict: true, strictTuples: false, allErrors: true }).compile(schema)
const data = { chapters, stages, units, abilities, pools, forms, events }

function checkGraph(table) {
  const checked = new Set(),
    visiting = new Set()
  let chains = 0
  function visit(key) {
    assert.ok(!visiting.has(key), '予約循環 ' + [...visiting, key].join(' → '))
    if (checked.has(key)) return
    visiting.add(key)
    const choices = table[key][3]
    assert.ok(
      choices.some(([, , fx]) => payable({ med: 0, gold: 0 }, fx)),
      '無料選択肢なし ' + key,
    )
    let schedules = false
    for (const [, , fx] of choices) {
      for (let node = fx, depth = 0; node; node = node.chance?.[1], depth++) {
        assert.ok(depth + (node.draw ? 1 : 0) <= 5, '効果の再帰超過 ' + key)
        if (depth) assert.ok(payable({ med: 0, gold: 0 }, node), '確率による未確認の課金 ' + key)
        if (node.next) {
          visit(node.next)
          schedules = true
        }
      }
    }
    if (!table[key][4]?.only && schedules) chains++
    visiting.delete(key)
    checked.add(key)
  }
  for (const key of names(table)) if (!table[key][4]?.only) visit(key)
  assert.deepEqual([...checked].sort(), names(table).sort(), '到達不能な後続イベント')
  return chains
}

test('Content schema, references, fallback and event graph', () => {
  assert.ok(validate(data), JSON.stringify(validate.errors, null, 2))
  assert.ok(events.well)
  for (const [kind, count] of [
    ['hero', 20],
    ['enemy', 30],
    ['boss', 10],
  ])
    assert.ok(ids(kind).length >= count)
  for (const [key, u] of Object.entries(units)) assert.equal(u.id, key)
  assert.equal(new Set(forms.map((f) => f[0])).size, forms.length)
  assert.equal(new Set(Object.values(events).map((e) => e[0])).size, names(events).length)
  assert.ok(checkGraph(events) >= 15)
})

test('Reject unknown references, invalid probabilities, paid-only events and cycles', () => {
  for (const fx of [
    { draw: 'missing' },
    { skill: 'missing' },
    { next: 'missing' },
    { chance: [1.01, {}] },
    { fight: 'missing' },
    { typo: 1 },
  ]) {
    const bad = structuredClone(data)
    bad.events.well[3][0][2] = fx
    assert.equal(validate(bad), false)
  }
  const cycle = structuredClone(events)
  cycle.well[3][0][2] = { chance: [0.1, { next: 'well' }] }
  assert.throws(() => checkGraph(cycle), /予約循環/)
  const paid = structuredClone(events)
  for (const option of paid.well[3]) option[2] = { med: -1 }
  assert.throws(() => checkGraph(paid), /無料選択肢なし/)
})

test('All event choices are executable and every portrait exists when installed', () => {
  const installed = existsSync(new URL('./public/art/', import.meta.url))
  const portraits = new Set([...names(units), 'dragonFelica', 'lrFelica', 'superPiSword', 'superPiBeast'])
  for (const [key, [, art, , choices]] of Object.entries(events)) {
    portraits.add(art)
    for (const n of choices.keys()) {
      const s = start(11)
      act(s, auto(s, random(22)))
      Object.assign(s, { phase: 'event', event: key, gold: 9999, med: 9999 })
      act(s, { f: n % 3, n })
      assert.ok(['result', 'battle'].includes(s.phase), key)
      assert.ok(
        s.team.every((u) => u.skills.every((k) => Object.hasOwn(abilities, k))),
        key,
      )
    }
  }
  if (installed)
    for (const id of portraits)
      assert.ok(existsSync(new URL('./public/art/' + id + '.webp', import.meta.url)), id)
})

test('Seeded draws respect rarity floors and saved runs reproduce exactly', () => {
  const rng = random(0xa12ce)
  for (const [pool, [, minimum]] of Object.entries(pools))
    for (let i = 0; i < 100; i++) {
      const ability = abilities[roll(pool, rng, i - 50)]
      assert.ok(ability && ranks.indexOf(ability.rank) >= minimum, pool)
    }
  for (const seed of [1, 53, 154, 402]) {
    let interrupted = start(seed)
    const choices = random(seed + 136)
    let steps = 0
    while (interrupted.phase !== 'done' && steps++ < 120) {
      interrupted = JSON.parse(JSON.stringify(interrupted))
      act(interrupted, auto(interrupted, choices))
      assert.ok(interrupted.gold >= 0 && interrupted.med >= 0)
      assert.ok(
        interrupted.team.every((u) => names(stats).every((k) => Number.isSafeInteger(u[k]) && u[k] > 0)),
      )
    }
    assert.equal(interrupted.phase, 'done')
    assert.equal(interrupted.i, 35)
    assert.deepEqual(interrupted, JSON.parse(JSON.stringify(finish(start(seed)))))
  }
})

function verifyMatches({ result, people }, league) {
  const { score, matches, champ } = result
  assert.equal(matches.length, league ? 45 : 9)
  assert.equal(new Set(matches.map(({ a, b }) => [a, b].sort().join('-'))).size, matches.length)
  const counts = Array(10).fill(0)
  for (const { a, b, seed, w } of matches) {
    const x = people[a],
      y = people[b]
    const { win } = fight(x.team, y.team, random(seed), [], x.strategy, y.strategy)
    assert.equal(w, win ? a : b)
    counts[w]++
  }
  assert.deepEqual(counts, score)
  assert.equal(champ, league ? score.indexOf(Math.max(...score)) : matches.at(-1).w)
}

test('Deadline settles a full league with a common clock, reconnect and rematch', () => {
  const r = { code: 'deadcafe', people: [], league: true }
  const t = 1700000000000
  const keys = Array.from({ length: 11 }, () => crypto.randomUUID())
  const request = (i, op, now = t) => update(r, { op, key: keys[i], name: '試験' + i }, now)
  request(0, 'join')
  assert.throws(() => request(0, 'start'))
  for (let i = 1; i < 10; i++) request(i, 'join')
  assert.throws(() => request(10, 'join'))
  assert.throws(() => request(1, 'start'))
  const initial = request(0, 'start')
  const end = t + 1200000
  assert.equal(initial.end, end)
  const rejoined = request(0, 'join', t + 5000)
  assert.deepEqual(rejoined.s, initial.s)
  assert.equal(rejoined.people.length, 10)
  request(1, 'leave')
  assert.ok(request(0, 'poll').people[1].ready)
  assert.ok(request(0, 'poll', end - 1).people.every((x) => !x.team && !x.strategy))
  const league = request(0, 'poll', end)
  verifyMatches(league, true)
  const spectator = request(10, 'poll', end + 100)
  assert.equal(spectator.me, -1)
  assert.equal(spectator.s, undefined)
  assert.deepEqual(spectator.result, league.result)
  assert.throws(() => request(1, 'reset', end + 500))
  const rematch = request(0, 'reset', end + 501)
  assert.ok(!rematch.result && !rematch.end && !rematch.s)
  assert.ok(rematch.people.every((x) => !x.team && !x.ready))
  assert.equal(request(0, 'start', end + 1000).s.step, 0)
})

test('Ten clients racing through the JSON API cannot overwrite each other', async (t) => {
  let record,
    conflicts = 0
  const db = {
    async read(code) {
      return record?.code === code ? record : null
    },
    async write(code, data, rev) {
      if ((record?.rev || 0) !== rev) {
        conflicts++
        return false
      }
      record = { code, data, rev: rev + 1 }
      return true
    },
  }
  let code
  const keys = Array.from({ length: 11 }, () => crypto.randomUUID())
  const post = async (i, op, extra = {}, expected = 200) => {
    const req = new Request('https://game.invalid/room', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ code, op, key: keys[i], name: '旅人' + i, ...extra }),
    })
    const r = await api(req, db)
    const out = await r.text()
    assert.equal(r.status, expected, op + ' ' + i + ' ' + (r.status !== expected ? out : ''))
    for (const secret of keys) assert.ok(!out.includes(secret))
    return JSON.parse(out)
  }
  code = (await post(0, 'create')).code
  const all = Array.from({ length: 10 }, (_, i) => i)
  await Promise.all(all.slice(1).map((i) => post(i, 'join')))
  assert.ok(conflicts > 0)
  await post(10, 'join', {}, 400)
  await post(0, 'start')
  const clients = await Promise.all(all.map((i) => post(i, 'poll')))
  assert.ok(
    clients.every((x) => x.s.phase === 'pick' && x.people.length === 10 && x.people.every((p) => !p.team)),
  )
  const prior = record
  await post(0, 'act', { step: 0, action: { n: ['fake', 'fake', 'fake'], f: 0 } }, 400)
  assert.equal(prior, record)
  const picks = await Promise.all(
    all.map((i) =>
      post(i, 'act', {
        action: { n: clients[i].s.candidates.slice(0, 3), f: 0 },
        step: 0,
        team: [{ hp: 999999 }],
      }),
    ),
  )
  assert.ok(
    picks.every(
      (x) => x.s.step === 1 && x.s.team.length === 3 && x.s.team.every((u) => u.hp === units[u.id].hp),
    ),
  )
  await post(0, 'act', { step: 0, action: auto(picks[0].s, random(1)) }, 400)
  const reconnect = await post(0, 'join')
  assert.deepEqual(reconnect.s, picks[0].s)
  const watcher = await post(10, 'poll')
  assert.equal(watcher.me, -1)
  assert.ok(!watcher.s && watcher.people.every((p) => !p.team))
  await Promise.all(all.map((i) => post(i, 'leave')))
  const final = await post(0, 'poll')
  verifyMatches(final, false)
  assert.deepEqual((await post(9, 'poll')).result, final.result)
  t.diagnostic(
    'JSON bytes, player poll ' +
      Buffer.byteLength(JSON.stringify(reconnect)) +
      ', final ' +
      Buffer.byteLength(JSON.stringify(final)) +
      ', storage ' +
      Buffer.byteLength(record.data),
  )
})

test('Two full runs over the room API reproduce server-owned growth and battle', async (t) => {
  let record,
    code,
    requests = 0,
    upload = 0,
    download = 0
  const db = {
    async read() {
      return record
    },
    async write(_code, data, rev) {
      record = { data, rev: rev + 1 }
      return true
    },
  }
  const keys = [crypto.randomUUID(), crypto.randomUUID()]
  const request = async (i, op, extra = {}) => {
    const body = JSON.stringify({ op, key: keys[i], code, ...extra })
    const res = await api(
      new Request('https://game.invalid/room', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body,
      }),
      db,
    )
    assert.equal(res.status, 200)
    const json = await res.text()
    requests++
    upload += Buffer.byteLength(body)
    download += Buffer.byteLength(json)
    return JSON.parse(json)
  }
  code = (await request(0, 'create')).code
  await request(1, 'join')
  const clients = [await request(0, 'start'), await request(1, 'view')]
  assert.ok(clients.every((c) => c.s.seed === undefined))
  const seeds = JSON.parse(record.data).people.map((p) => p.s.seed)
  for (const i of [0, 1]) {
    const rng = random(seeds[i] + 136)
    for (let step = 0; step < 120 && clients[i].s.phase !== 'done'; step++) {
      const action = auto(clients[i].s, rng)
      clients[i] = await request(i, 'act', { action, step })
      if (!clients[i].result) assert.ok(clients[i].people.every((p) => !p.team))
    }
    assert.equal(clients[i].s.phase, 'done')
    assert.deepEqual(clients[i].s.team, finish(start(seeds[i])).team)
  }
  const match = (await request(0, 'view')).result
  assert.deepEqual(match, clients[1].result)
  assert.equal(match.matches.length, 1)
  const [battle] = match.matches
  const [a, b] = clients.map((c) => c.s)
  const result = fight(a.team, b.team, random(battle.seed), [], a.strategy, b.strategy)
  assert.equal(match.champ, result.win ? 0 : 1)
  t.diagnostic(
    'Two full runs, no polling or HTTP headers: ' +
      requests +
      ' requests, ' +
      upload +
      ' B sent, ' +
      download +
      ' B received',
  )
})
