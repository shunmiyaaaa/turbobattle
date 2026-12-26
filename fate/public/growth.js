// A receipt survives reloads and room reconnects. No extra rolls on the adventure RNG.
import { abilities } from './combat.js'
import { forms } from './data.js'

export const measure = ({ hp, atk, def, mag, spd }) => ({ hp, atk, def, mag, spd })

export function snapshot(s) {
  return {
    phase: s.phase,
    level: s.level,
    gold: s.gold,
    party: s.team.map((u) => ({
      ...measure(u),
      skills: [...u.skills],
      fresh: [...(u.fresh || [])],
      name: u.name,
    })),
  }
}

export function receipt(s, before, action, frames) {
  const u = s.team[s.focus],
    prior = before.party[s.focus]
  const swapped = before.phase === 'talk' && action === 1
  if (swapped) u.origin = measure(u)
  const form = forms.find(([name]) => name === s.reward)
  const skill = form?.[1] || (abilities[s.reward] && s.reward) || ''
  const erased = swapped ? [] : prior.skills.filter((n) => !u.skills.includes(n))
  const triggers = s.team.map(() => ({}))
  for (const frame of frames || []) {
    for (const { i, name } of frame.triggers || []) {
      if (i < 3 && abilities[name]) triggers[i][name] = (triggers[i][name] || 0) + 1
    }
  }
  return {
    ...before,
    swapped,
    skill,
    erased,
    triggers,
    awards: s.awards,
    duplicate: !!s.awards.at(-1)?.duplicate,
    trainingStat:
      form?.[2] ||
      {
        鋼の拳: 'def',
        速攻: 'spd',
        魔剣: 'mag',
        転換術: 'atk',
        連携: 'atk',
        再生: 'hp',
        不死鳥: 'hp',
        死亡爆発: 'hp',
        疾風陣: 'spd',
      }[skill] ||
      { 攻撃: 'atk', 防御: 'def', 魔法: 'mag', 特殊: 'spd' }[abilities[skill]?.type] ||
      '',
  }
}

// Solo only. No new action is accepted by the room server. A reload cannot replay a started trial.
export function challenge(s) {
  const g = s.growth
  if (!g?.skill || !g.trainingStat || g.trial || s.phase !== 'result' || !Number.isInteger(s.seed)) return
  const base = s.team[s.focus][g.trainingStat]
  if (base >= 9999) return
  const values = [0, 0.03, 0.06, 0.1].map((p, i) => Math.min(9999, base + Math.max(i, Math.round(base * p))))
  let seed = (s.seed ^ Math.imul(s.step, 2246822519)) >>> 0
  const sequences = [3, 4, 5].map((len) =>
    Array.from({ length: len }, () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      return Math.floor((seed * 3) / 4294967296)
    }),
  )
  return { sequences, values, key: g.trainingStat }
}
export function beginTrial(s) {
  const trial = challenge(s)
  if (!trial) return
  const { sequences, values, key } = trial,
    g = s.growth,
    u = s.team[s.focus]
  g.trial = { rounds: 0, gain: 0 }
  let done = false
  return {
    ...trial,
    complete(answers) {
      if (done || s.growth !== g || s.phase !== 'result' || s.team[s.focus] !== u) return false
      done = true
      let rounds = 0
      for (const seq of sequences) {
        const row = answers?.[rounds]
        if (!Array.isArray(row) || row.length !== seq.length || !seq.every((n, i) => row[i] === n)) break
        rounds++
      }
      const gain = values[rounds] - values[0]
      g.trial = { rounds, gain }
      u[key] = values[rounds]
      u.training = (u.training || 0) + rounds
      return true
    },
  }
}
