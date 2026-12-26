import { start, finish, act, random } from './public/game.js'
import { fight, abilities } from './public/combat.js'
const nonce = () => crypto.getRandomValues(new Uint32Array(1))[0]
function need(ok) {
  if (!ok) throw Error('部屋の状態が変わりました。再接続してください')
}
function settle(r) {
  let bracket = r.people.map((p, i) => i),
    matches = [],
    score = bracket.map(() => 0)
  function match(a, b) {
    let x = r.people[a].s,
      y = r.people[b].s,
      seed = nonce()
    let w = fight(x.team, y.team, random(seed), [], x.strategy, y.strategy).win ? a : b
    matches.push({ a, b, seed, w })
    score[w]++
    return w
  }
  if (r.league) {
    for (let i of bracket) for (let j of bracket) if (i < j) match(i, j)
  } else
    while (bracket.length > 1) {
      let next = []
      for (let i = 0; i < bracket.length; i += 2)
        next.push(i + 1 === bracket.length ? bracket[i] : match(bracket[i], bracket[i + 1]))
      bracket = next
    }
  r.result = { matches, score, champ: r.league ? score.indexOf(Math.max(...score)) : bracket[0] }
}
export function update(r, b, now) {
  const { op, key } = b
  need(typeof key === 'string' && /^[\da-f-]{36}$/i.test(key))
  let p = r.people.find((x) => x.key === key)
  let expired = r.end && now >= r.end && !r.result
  if (expired) for (let x of r.people) finish(x.s)
  else if (op === 'join' && !p) {
    need(!r.end && r.people.length < 10)
    p = {
      key,
      name:
        String(b.name || '旅人')
          .replace(/[^\p{L}\p{N}ー]/gu, '')
          .slice(0, 10) || '旅人',
    }
    r.people.push(p)
  } else if (op === 'start') {
    need(!r.end && p && p === r.people[0] && r.people.length >= 2)
    r.end = now + 1200000
    for (let x of r.people) x.s = start(nonce())
  } else if (op === 'act' && !r.result) {
    need(p?.s && p.s.step === b.step)
    act(p.s, b.action)
    if (b.share && ['LR', 'EX'].includes(abilities[p.s.reward]?.rank))
      r.news = p.name + 'が伝説級能力を獲得！'
  } else if (op === 'leave' && p) {
    if (!r.end) r.people.splice(r.people.indexOf(p), 1)
    else if (!r.result) finish(p.s)
  } else if (op === 'reset') {
    need(r.result && p === r.people[0])
    r.end = 0
    r.result = null
    r.news = ''
    for (let x of r.people) delete x.s
  }
  if (!r.result && r.end && r.people.every((x) => x.s.phase === 'done')) settle(r)
  return {
    code: r.code,
    league: r.league,
    end: r.end,
    news: r.news,
    result: r.result,
    me: r.people.indexOf(p),
    s: p?.s && p.s.phase !== 'done' ? { ...p.s, seed: undefined } : p?.s,
    people: r.people.map((x) => ({
      name: x.name,
      ready: x.s?.phase === 'done',
      team: r.result ? x.s.team : null,
      strategy: r.result ? x.s.strategy : null,
    })),
    now,
  }
}
export async function api(req, db) {
  try {
    if (req.method !== 'POST' || !req.headers.get('content-type')?.startsWith('application/json'))
      return new Response(null, { status: 405 })
    const raw = await req.text()
    need(raw.length < 10000)
    let b = JSON.parse(raw)
    const create = b.op === 'create',
      code = create ? crypto.randomUUID().replaceAll('-', '').slice(0, 8) : b.code
    need(/^[a-f0-9]{8}$/.test(code))
    if (create) b.op = 'join'
    // A full lobby can submit ten simultaneous updates to the same revision.
    for (let attempt = 0; attempt < 12; attempt++) {
      let old = create ? null : await db.read(code)
      if (!create && !old) throw Error('部屋が見つかりません')
      let r = old ? JSON.parse(old.data) : { league: !!b.league, people: [], code }
      let out = update(r, b, Date.now()),
        data = JSON.stringify(r)
      if (old?.data === data || (await db.write(code, data, old?.rev ?? 0))) return Response.json(out)
    }
    throw Error('混雑しています。再試行してください')
  } catch (e) {
    return Response.json(
      { error: e.message === '部屋が見つかりません' ? e.message : '接続または操作を確認してください' },
      { status: 400 },
    )
  }
}
