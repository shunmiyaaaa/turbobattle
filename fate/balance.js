// Offline deterministic balance harness. Never imported by the client or Worker.
// node balance.js [number of training seeds] > results.json
import { units } from './public/data.js'
import * as game from './public/game.js'
import { fight } from './public/combat.js'

const count = Number(process.argv[2] || 1000)
if (!Number.isSafeInteger(count) || count < 2) throw Error('2以上のシード数を指定してください')
const { start, auto, finish, random, allowed, simulate, tuning } = game
const old = { base: 0.78, growth: 0.083, boss: 1.52, special: 1.18, sharedPractice: false }
const nextSeed = random(0x5eedf00d)
const seeds = Array.from({ length: count }, () => Math.floor(nextSeed() * 2 ** 32))
const rate = (n, d) => +((n * 100) / d).toFixed(1)
const average = (a) => +(a.reduce((sum, n) => sum + n, 0) / a.length).toFixed(2)
const percentiles = (a) => {
  const sorted = a.toSorted((a, b) => a - b)
  return [10, 50, 90].map((p) => sorted[Math.floor((p * (sorted.length - 1)) / 100)])
}
function best(a, score) {
  return a.toSorted((x, y) => score(y) - score(x))[0]
}
const offense = (u) => Math.max(u.atk, u.mag)
const strength = (u) => offense(u) + u.hp * 0.2 + u.def * 0.6 + u.spd * 0.4

// Use information a player can see. No inspection of rewards, RNG or future events.
// Keep event choices and auto-commands aligned where possible between policies.
function rational(s, r) {
  const choice = auto(s, r)
  if (s.phase === 'pick') {
    choice.n = s.candidates.toSorted((x, y) => strength(units[y]) - strength(units[x])).slice(0, 3)
  } else if (s.phase === 'draw' || s.phase === 'awake') {
    const f = best([0, 1, 2], (i) => -s.team[i].skills.length)
    choice.f = f
    const u = s.team[f]
    if (s.phase === 'draw') {
      choice.n = s.gold < 80 ? '通常' : u.mag > u.atk ? '魔法' : '攻撃'
    } else {
      const paths = allowed({ ...s, focus: f })
      const stat = u.mag > u.atk ? 'mag' : 'atk'
      choice.n = paths.find((p) => p[2] === stat)?.[0] || '修行'
    }
  } else if (s.phase === 'plan') {
    choice.n = '弱者狙い'
    choice.order.sort((i, j) => s.team[j].hp - s.team[i].hp)
  }
  return choice
}
function specialist(s, r) {
  const choice = auto(s, r)
  if (s.phase === 'pick') {
    choice.n = s.candidates.toSorted((x, y) => units[y].atk - units[x].atk).slice(0, 3)
  } else if (s.phase === 'draw' || s.phase === 'awake') {
    const f = best([0, 1, 2], (i) => s.team[i].atk)
    choice.f = f
    choice.n =
      s.phase === 'draw'
        ? s.gold < 80
          ? '通常'
          : '攻撃'
        : allowed({ ...s, focus: f }).find((p) => p[1] === '二回攻撃')?.[0] || '修行'
  } else if (s.phase === 'plan') {
    choice.n = '強敵狙い'
    choice.order.sort((i, j) => s.team[i].atk - s.team[j].atk)
  }
  return choice
}
function train(policy, adaptive) {
  const data = {}
  const totalFrames = []
  const playbackMs = []
  let normalWindow = 0,
    fixedWindow = 0
  const teams = seeds.map((seed) =>
    finish(start(seed), (s, r) => {
      if (s.phase === 'pick') {
        totalFrames.push(0)
        playbackMs.push(0)
      }
      if (s.phase === 'battle') {
        const key = s.type + (Math.floor(s.i / 7) + 1)
        const stats = (data[key] ??= { wins: 0, frames: [], turns: [], limit: 0 })
        const b = simulate(s)
        totalFrames[totalFrames.length - 1] += b.frames.length
        const n = b.frames.length
        const delay =
          adaptive && s.type === 'battle'
            ? Math.max(400, Math.min(760, Math.max(10000 / n, Math.min(570, 25000 / n))))
            : 570
        const duration = Math.round(n * delay)
        playbackMs[playbackMs.length - 1] += duration
        if (s.type === 'battle') {
          if (duration >= 10000 && duration <= 25000) normalWindow++
          if (n * 570 >= 10000 && n * 570 <= 25000) fixedWindow++
        }
        stats.wins += b.win
        stats.frames.push(b.frames.length)
        stats.turns.push(b.turns)
        if (b.turns === 12) stats.limit++
      }
      return policy(s, r)
    }),
  )
  for (const [key, s] of Object.entries(data)) {
    data[key] = {
      n: s.frames.length,
      win: rate(s.wins, s.frames.length),
      frames: average(s.frames),
      p: percentiles(s.frames),
      turns: average(s.turns),
      limit: s.limit,
    }
  }
  data.complete = teams.length
  data.normalWindow = rate(normalWindow, 5 * count)
  data.fixedWindow = rate(fixedWindow, 5 * count)
  data.playbackMs = { mean: average(playbackMs), p: percentiles(playbackMs) }
  data.totalFrames = { mean: average(totalFrames), p: percentiles(totalFrames) }
  data.doubleAttack = rate(
    teams.filter((s) => s.team.some((u) => u.skills.includes('二回攻撃'))).length,
    count,
  )
  data.meanWins = average(teams.map((s) => s.wins))
  return { data, teams }
}
// Compare the same seed or pair seed i with seed i+1. Replay each matchup
// with a fresh battle RNG and again with left/right positions swapped.
function tournament(a, b, offset) {
  let wins = 0,
    reversed = 0,
    left = 0
  const frames = []
  for (let i = 0; i < count; i++) {
    const x = a[i],
      y = b[(i + offset) % count]
    const seed = seeds[i] ^ 0xba771e
    for (const swap of [false, true]) {
      const p = swap ? y : x,
        q = swap ? x : y
      let previous
      for (const battleSeed of [seed, seed ^ 0x7f00ab]) {
        const result = fight(p.team, q.team, random(battleSeed), [], p.strategy, q.strategy)
        frames.push(result.frames.length)
        left += result.win
        wins += result.win !== swap
        if (previous !== undefined && result.win !== previous) reversed++
        previous = result.win
      }
    }
  }
  return {
    n: frames.length,
    win: rate(wins, frames.length),
    left: rate(left, frames.length),
    reversed: rate(reversed, count * 2),
    frames: average(frames),
    p: percentiles(frames),
  }
}
function run(adaptive) {
  const { teams: a, data: uniform } = train(auto, adaptive)
  const { teams: b, data: steady } = train(rational, adaptive)
  const { teams: c, data: focus } = train(specialist, adaptive)
  return {
    uniform,
    steady,
    focus,
    rotation: {
      randomVsRandom: tournament(a, a, 1),
      steadyVsRandom: tournament(b, a, 1),
      focusVsRandom: tournament(c, a, 1),
      focusVsSteady: tournament(c, b, 1),
    },
    paired: {
      steadyVsRandom: tournament(b, a, 0),
      focusVsRandom: tournament(c, a, 0),
      focusVsSteady: tournament(c, b, 0),
    },
  }
}
const current = run(true)
let previous
if (tuning) {
  const live = { ...tuning }
  try {
    Object.assign(tuning, old)
    previous = run(false)
  } finally {
    Object.assign(tuning, live)
  }
}
console.log(JSON.stringify({ count, tuning, old, previous, current }, null, 2))
