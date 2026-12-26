export const tuning = { base: 0.66, growth: 0.095, boss: 1.3, special: 1.08, sharedPractice: true }
import { units, ids, ranks, pools, forms, stages } from './data.js'
import { measure, snapshot, receipt } from './growth.js'
import { events } from './events.js'
import { abilities, fight } from './combat.js'
export const strategies = ['先頭', '弱者狙い', '強敵狙い']
export function random(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
const pick = (a, r) => a[Math.floor(r() * a.length)]
function sample(a, n, r) {
  a = [...a]
  return Array.from({ length: n }, () => a.splice(Math.floor(r() * a.length), 1)[0])
}
export const stats = { hp: 'HP', atk: '攻撃', def: '防御', mag: '魔力', spd: '速さ' }
function scale(u, f) {
  for (let k in stats) u[k] = Math.max(1, Math.min(9999, Math.round(u[k] * f)))
  return u
}
export const unit = (id, f = 1) => scale(structuredClone(units[id]), f)
export function start(seed) {
  return {
    seed,
    step: 0,
    i: -1,
    phase: 'pick',
    candidates: sample(ids('hero'), 7, random(seed)),
    gold: 120,
    med: 2,
    level: 1,
    xp: 0,
    team: [],
    flags: {},
    queue: [],
    seen: [],
    log: [],
    wins: 0,
    focus: 0,
    strategy: '先頭',
  }
}
export const eligible = (s, c) =>
  Object.entries(c || {}).every(([k, n]) => (n < 0 ? (s.flags[k] || 0) <= n : (s.flags[k] || 0) >= n))
export const chapter = (s) => Math.min(4, Math.floor(s.i / 7))
export const allowed = (s) => forms.filter((f) => eligible(s, f[3]) && !s.team[s.focus].forms?.includes(f[0]))
export function roll(pool, r, luck = 0) {
  let [type, min] = pools[pool]
  let tier = min
  while (tier < 6 && r() < Math.min(0.66, 0.34 + luck * 0.018)) tier++
  let names = Object.keys(abilities),
    match = (n) => abilities[n].rank === ranks[tier]
  return (
    pick(
      names.filter((n) => match(n) && abilities[n].type === type),
      r,
    ) || pick(names.filter(match), r)
  )
}
function learn(u, n, awards) {
  if (awards) awards.push({ name: n, duplicate: u.skills.includes(n) })
  if (!u.skills.includes(n)) u.skills.push(n)
  else scale(u, 1.12)
}
function evolve(u, f, awards) {
  const [name, skill, k, , element] = f
  ;(u.forms ??= []).push(name)
  u[k] = Math.round(u[k] * 1.35)
  u.element = element || u.element
  if (element) u.spell = ['火球', '氷雨', '風刃', '光輪', '影縫い'][[...'火水風光闇'].indexOf(element)]
  learn(u, skill, awards)
  u.id =
    {
      heroFelica: { 夜の眷属: 'darkFelica', 竜騎士: 'dragonFelica', 聖剣の勇者: 'lrFelica' },
      superPi: { 夜の眷属: 'superPiBeast', 聖剣の勇者: 'superPiSword' },
    }[u.id]?.[name] || u.id
}
export function scene(s, r) {
  s.i++
  if (s.i >= 35) {
    s.phase = 'plan'
    return
  }
  let phase = stages[s.i % 7]
  s.phase = phase
  s.note = ''
  s.reward = ''
  s.prize = null
  s.pool = '通常'
  if (phase === 'event') {
    let due = s.queue.findIndex((q) => q.at <= s.i)
    let choices = Object.keys(events).filter(
      (k) =>
        !events[k][4]?.only &&
        eligible(s, events[k][4]) &&
        !s.seen.includes(k) &&
        (s.i < 30 || !events[k][3].some((o) => o[2].next)),
    )
    s.event = due >= 0 ? s.queue.splice(due, 1)[0].id : pick(choices, r) || 'well'
    s.seen.push(s.event)
  } else if (phase !== 'draw') encounter(s, r, phase)
}
function encounter(s, r, type, id) {
  s.phase = 'battle'
  s.type = type
  s.commands = []
  s.negotiated = false
  let boss = type === 'boss',
    f = tuning.base + s.i * tuning.growth
  let team = sample(ids('enemy'), 3, r)
  if (id) team[0] = id
  else if (boss) team[0] = ids('boss')[(chapter(s) * 2 + Math.floor(r() * 2)) % ids('boss').length]
  s.foes = team.map((n, i) => {
    let u = unit(n, f * (boss && !i ? tuning.boss : type === 'special' ? tuning.special : 1))
    for (let j = 0; j < chapter(s) + (boss ? 1 : 0); j++) learn(u, roll(j < 2 ? '通常' : '覚醒', r))
    return u
  })
  s.battleSeed = Math.floor(r() * 4294967296)
}
export const simulate = (s, commands = s.commands) =>
  fight(s.team, s.foes, random(s.battleSeed), commands, s.strategy)
function outcome(s, note) {
  s.phase = 'result'
  s.note = note
  s.log.push(note)
}
function apply(s, fx, r, depth = 0) {
  if (depth > 5) throw Error('分岐の深さ')
  let u = s.team[s.focus]
  for (let [k, n] of Object.entries(fx)) {
    if (k in stats) {
      u[k] = Math.max(1, Math.min(9999, Math.round(u[k] * (1 + n / 100))))
      s.note += ' ' + stats[k] + (n > 0 ? ' +' : ' ') + n + '%'
    } else
      switch (k) {
        case 'gold':
        case 'med':
          s[k] += n
          s.note += ' ' + (n > 0 ? '+' : '') + n + (k === 'gold' ? 'G' : '薬')
          break
        case 'all':
          s.team.forEach((v) => scale(v, 1 + n / 100))
          s.note += ' 全員 +' + n + '%'
          break
        case 'next':
          s.queue.push({ id: n, at: s.i + 3 })
          break
        case 'chance':
          if (r() < n[0]) apply(s, n[1], r, depth + 1)
          break
        case 'fight':
          encounter(s, r, 'duel', n)
          break
        case 'prize':
          s.prize = n
          break
        case 'clear':
          u.skills.splice(1)
          break
        case 'skill':
          learn(u, n, s.awards)
          s.reward = n
          break
        case 'draw':
          apply(s, { skill: roll(n, r, s.flags.luck) }, r, depth + 1)
          break
        case 'form':
          evolve(
            u,
            forms.find((f) => f[0] === n),
            s.awards,
          )
          s.reward = n
          break
        default:
          s.flags[k] = (s.flags[k] || 0) + n
      }
  }
}
export const payable = (s, fx) => s.gold + (fx.gold || 0) >= 0 && s.med + (fx.med || 0) >= 0
function check(t) {
  if (!t) throw Error('選択できません')
}
export function act(s, a) {
  let r = random((s.seed + Math.imul(++s.step, 2654435761)) >>> 0)
  check(Number.isInteger(a.f) && a.f >= 0 && a.f < 3)
  s.focus = a.f
  let n = a.n,
    u = s.team[a.f]
  const before = snapshot(s)
  s.awards = []
  let frames
  switch (s.phase) {
    case 'pick':
      check(
        Array.isArray(n) &&
          n.length === 3 &&
          new Set(n).size === 3 &&
          n.every((id) => s.candidates.includes(id)),
      )
      s.team = n.map((id) => unit(id))
      for (const v of s.team) v.origin = measure(v)
      scene(s, r)
      break
    case 'event': {
      check(Number.isInteger(n))
      let [label, note, fx] = events[s.event][3][n]
      check(payable(s, fx))
      outcome(s, note)
      s.flags[s.event + '_' + n] = 1
      apply(s, fx, r)
      break
    }
    case 'draw': {
      check(['通常', '攻撃', '防御', '魔法', '運命逆転'].includes(n))
      let price = n === '通常' ? 0 : n === '運命逆転' ? 180 : 80
      check(s.gold >= price)
      s.gold -= price
      outcome(s, n + 'の星が応えた。')
      apply(s, n === '運命逆転' ? { clear: true, draw: n } : { draw: n }, r)
      break
    }
    case 'battle': {
      if (n === 'talk') {
        check(s.type === 'special' && !s.negotiated)
        s.phase = 'talk'
        s.negotiated = true
        break
      }
      check(
        Array.isArray(n) &&
          n.length <= 40 &&
          n.every(
            (row) =>
              Array.isArray(row) &&
              row.length === 3 &&
              row.every((c) => ['攻撃', '魔法', '防御', '特技', 'おまかせ'].includes(c)),
          ),
      )
      s.commands = n
      let b = simulate(s)
      frames = b.frames
      let boss = s.type === 'boss'
      s.xp += b.win ? 100 : 55
      let levels = Math.floor(s.xp / 100)
      s.level += levels
      s.xp %= 100
      s.team.forEach((v) => scale(v, 1.035 + 0.055 * levels))
      s.reward = ''
      if (b.win) {
        s.wins++
        for (let v of s.foes) s.flags['kill_' + v.id] = (s.flags['kill_' + v.id] || 0) + 1
        outcome(s, '勝利！ 経験値 +100')
        apply(
          s,
          {
            gold: boss ? 180 : 70,
            fame: 1,
            ...(s.prize
              ? { skill: s.prize }
              : boss
                ? { draw: '覚醒', med: 1 }
                : { chance: [0.45, { draw: '通常' }] }),
          },
          r,
        )
      } else {
        outcome(s, '敗北… 影が傷をふさぐ。経験値 +55')
        apply(s, { curse: 1, draw: r() < 0.22 ? '伝説の奥義' : '突然変異' }, r)
      }
      s.afterBoss = boss
      break
    }
    case 'talk':
      check([0, 1, 2, 3].includes(n))
      if (n === 3) {
        s.phase = 'battle'
        break
      }
      if (n === 0) {
        check(s.gold >= 90)
        s.gold -= 90
      }
      if (n === 0 || r() < 0.46 + 0.07 * (s.flags.good || 0) + 0.025 * (s.flags.fame || 0)) {
        let v = s.foes[0]
        outcome(s, v.name + 'と和解した。')
        if (n === 1) {
          s.team[a.f] = v
          s.note += u.name + 'と交代。'
        } else apply(s, n === 2 ? { skill: v.skills[0] } : { draw: '神の加護' }, r)
      } else {
        s.phase = 'battle'
        s.note = '交渉決裂！'
      }
      break
    case 'result':
      if (s.afterBoss) {
        s.afterBoss = false
        s.phase = 'awake'
        s.reward = ''
      } else scene(s, r)
      break
    case 'awake': {
      let f = allowed(s).find((f) => f[0] === n)
      check(f || n === '修行')
      if (f) evolve(u, f, s.awards)
      else tuning.sharedPractice ? s.team.forEach((x) => scale(x, 1.06)) : scale(u, 1.25)
      outcome(s, u.name + 'が新たな境地に達した。')
      s.reward = n
      break
    }
    case 'plan':
      check(
        strategies.includes(n) &&
          Array.isArray(a.order) &&
          a.order.length === 3 &&
          new Set(a.order).size === 3 &&
          a.order.every((i) => [0, 1, 2].includes(i)),
      )
      s.strategy = n
      s.team = a.order.map((i) => s.team[i])
      s.phase = 'done'
      break
    default:
      throw Error('育成済み')
  }
  if (s.phase === 'result') {
    s.growth = receipt(s, before, n, frames)
    if (before.phase === 'battle') for (const member of s.team) delete member.fresh
    const u = s.team[s.focus]
    for (const award of s.awards) {
      if (award.duplicate) continue
      u.fresh = [...new Set([...(u.fresh || []).filter((k) => u.skills.includes(k)), award.name])]
    }
    if (u.fresh) u.fresh = u.fresh.filter((k) => u.skills.includes(k))
    s.log[s.log.length - 1] = (before.phase === 'event' ? events[s.event][3][n][0] + '　／　' : '') + s.note
    if (s.reward)
      s.log.push(
        u.name +
          '　' +
          [s.reward, ...s.awards.map((x) => x.name).filter((x) => x !== s.reward)].join(' ・ ') +
          (s.growth.duplicate ? '（重複で全能力値 +12%）' : ''),
      )
  } else delete s.growth
  delete s.awards
  return s
}
export function auto(s, r) {
  let f = Math.floor(r() * 3),
    n
  switch (s.phase) {
    case 'pick':
      n = sample(s.candidates, 3, r)
      break
    case 'event':
      n = pick(
        events[s.event][3].map((o, i) => (payable(s, o[2]) ? i : null)).filter((i) => i !== null),
        r,
      )
      break
    case 'draw':
      n = s.gold >= 80 ? pick(['攻撃', '魔法', '防御'], r) : '通常'
      break
    case 'battle':
      n = []
      break
    case 'talk':
      n = 3
      break
    case 'awake':
      n = pick(allowed({ ...s, focus: f }), r)?.[0] || '修行'
      break
    case 'plan':
      n = '先頭'
      break
  }
  return { n, f, order: [0, 1, 2] }
}
export function finish(s, policy = auto) {
  let r = random(s.seed + 136)
  for (let i = 0; s.phase !== 'done' && i < 120; i++) act(s, policy(s, r))
  check(s.phase === 'done')
  return s
}
