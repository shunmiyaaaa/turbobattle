import { start, act, auto, random, finish } from './public/game.js'
import { beginTrial } from './public/growth.js'
import { fight } from './public/combat.js'
const count = 500,
  next = random(732018),
  wins = [0, 0, 0, 0],
  tries = [0, 0, 0, 0],
  stat = [0, 0, 0, 0]
for (let i = 0; i < count; i++) {
  const seed = Math.floor(next() * 2 ** 32),
    cpu = finish(start(seed ^ 672340))
  for (let n = 0; n < 4; n++) {
    const r = random(seed + 136),
      s = start(seed)
    while (s.phase !== 'done') {
      act(s, auto(s, r))
      if (n && s.phase === 'result') {
        const t = beginTrial(s)
        if (t) {
          t.complete(t.sequences.slice(0, n))
          tries[n]++
        }
      }
    }
    stat[n] += s.team.reduce((v, u) => v + u.hp + u.atk + u.def + u.mag + u.spd, 0)
    wins[n] += Number(fight(s.team, cpu.team, random(seed), [], s.strategy, cpu.strategy).win)
  }
}
console.log({ count, wins, tries, sum: stat.map((x) => Math.round(x / count)) })
