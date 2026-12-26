import { ranks } from './data.js'
const cuts = ['heroFelica', 'kai', 'darkFelica', 'linea', 'lrFelica', 'alto', 'noah', 'felica', 'mirei']
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const cutId = (id, index) => (cuts.includes(id) ? id : cuts[index % cuts.length])
const poster = (id) => (id ? '<img alt="" src="art/cut-' + id + '.webp">' : '<img alt="">')
const MAIN = () => document.querySelector('main')
let cancel
export function clearShow() {
  cancel?.()
  MAIN()
    .querySelectorAll('.splash,.hit-number')
    .forEach((el) => el.remove())
}
function ribbon(id, word) {
  return '<div class="slash">' + poster(id) + '<strong class="foil">' + word + '</strong></div>'
}
function stars() {
  return (
    '<div class="embers">' +
    Array.from(
      { length: 28 },
      (_, i) =>
        '<i style="--a:' +
        i * 137.5 +
        'deg;--d:' +
        (24 + (i % 8) * 6) +
        'cqw;--lag:' +
        (i % 6) * 43 +
        'ms"></i>',
    ).join('') +
    '</div>'
  )
}
// The result has already been committed. This module never draws or modifies rewards.
export function pattern(rank, variant) {
  const tier = ranks.indexOf(rank)
  const awakening = rank === '覚醒'
  const high = awakening || tier >= 3
  const rainbow = tier >= 5
  const comeback = high && (variant % 3 === 0 || tier === 6)
  return { tier, awakening, high, rainbow, comeback }
}
export function reveal({ id, name, rank, reward, variant = 0, demo = false }, fx, duck) {
  clearShow()
  const { tier, awakening, high, rainbow, comeback } = pattern(rank, variant)
  if (reduced() && !demo) {
    fx(high ? 'jackpot' : 'draw')
    return
  }
  const main = MAIN(),
    stage = main.querySelector('#stage')
  const overlay = document.createElement('section')
  const cut = cutId(id, variant)
  const quick = tier < 2 && !awakening
  const symbol = awakening ? '覚醒' : rank
  overlay.className = 'rush ' + (demo ? 'trial ' : '') + (quick ? 'swift' : '')
  overlay.setAttribute('aria-label', '召喚演出')
  overlay.innerHTML = `
  <div class="nova"></div><div class="rays"></div>
  <div class="vault"><div></div><div></div></div>
  <div class="dial"><span>✦</span></div>
  <div class="rack">${[0, 1, 2].map(() => '<div class="reel"><span>7</span></div>').join('')}</div>
  <div class="cue"></div>
  <div class="intercept">${ribbon(cut, comeback ? 'まだだッ!!' : awakening ? '目醒めろ！' : rainbow ? '限界突破!!' : '激 熱')}</div>
  <div class="pushbox"><button class="push">押せッ!</button></div>
  <div class="payoff">
  <img class="champion" alt="" src="art/${id}.webp">
  <div class="jack"><small>${demo ? '演出体験　✦　' : ''}${name}</small><div class="foil">${symbol}</div>
  <strong class="foil">${reward}</strong></div></div>
  <div class="shock"></div>${stars()}
  <button class="bypass">スキップ</button>
  ${demo ? '<small class="demo-tag">演出体験</small>' : ''}`
  const q = (s) => overlay.querySelector(s),
    reels = [...overlay.querySelectorAll('.reel')]
  const timers = new Set()
  const later = (ms, fn) => {
    const token = setTimeout(() => {
      timers.delete(token)
      fn()
    }, ms)
    timers.add(token)
  }
  const add = (c) => overlay.classList.add(c)
  const cue = (t) => (q('.cue').textContent = t)
  const last = document.activeElement
  stage.inert = true
  main.append(overlay)
  duck(true)
  const close = () => {
    timers.forEach(clearTimeout)
    timers.clear()
    overlay.remove()
    stage.inert = false
    duck(false)
    cancel = null
    if (last?.isConnected) last.focus({ preventScroll: true })
  }
  cancel = close
  q('.bypass').onclick = close
  q('.bypass').focus({ preventScroll: true })
  overlay.onkeydown = (e) => {
    if (e.key === 'Escape') close()
  }
  function lock(i, text) {
    reels[i].firstElementChild.textContent = text
    reels[i].classList.add('lock')
    fx('hit')
  }
  function burst() {
    if (overlay.classList.contains('won')) return
    q('.push').disabled = true
    add('won')
    if (rainbow) add('spectrum')
    fx(high ? 'jackpot' : 'draw')
    q('.bypass').textContent = demo ? 'タイトルへ' : '結果へ'
    if (tier >= 4) {
      const badge = q('.jack div')
      badge.textContent = 'SSR'
      q('.jack strong').style.visibility = 'hidden'
      for (let level = 4; level <= tier; level++) {
        later((level - 3) * 235, () => {
          badge.textContent = ranks[level]
          badge.animate?.([{ scale: 1.6 }, { scale: 1 }], { duration: 200 })
          if (level === tier) q('.jack strong').style.visibility = 'visible'
        })
      }
    }
    if (!demo) later(rainbow ? 2160 : high ? 1530 : quick ? 560 : 920, close)
    else {
      const replay = document.createElement('button')
      replay.className = 'again gold'
      replay.textContent = 'もう一度'
      replay.onclick = () => {
        close()
        reveal({ id, name, rank, reward, variant, demo }, fx, duck)
      }
      overlay.append(replay)
    }
  }
  function smash() {
    if (overlay.classList.contains('shatter')) return
    add('shatter')
    fx('break')
    if (rainbow) add('spectrum')
    reels[1].firstElementChild.textContent = '7'
    cue(awakening ? '真価解放' : rainbow ? '虹  確  定' : tier >= 4 ? '超  激  熱' : '大  当  り')
    later(570, burst)
  }
  function interrupt() {
    add('intrude')
    fx('slam')
    later(600, () => {
      add('challenge')
      q('.push').focus({ preventScroll: true })
      later(1550, smash)
    })
  }
  q('.push').onclick = smash
  if (high) fx('rush')
  else fx('hit')
  later(quick ? 80 : 210, () => {
    add('open')
    cue(awakening ? '覚醒の刻' : '運命を廻せ')
  })
  if (quick) {
    later(310, () => {
      lock(0, '3')
      lock(1, '5')
      lock(2, '1')
    })
    later(500, burst)
    return
  }
  later(490, () => lock(0, '7'))
  later(780, () => {
    lock(2, '7')
    add('reach')
    cue('リーチ！')
  })
  later(1270, () => {
    lock(1, comeback ? '6' : high ? '7' : '5')
    if (!high) {
      later(260, burst)
      return
    }
    if (comeback) {
      later(200, () => {
        add('silence')
        cue('…')
      })
      later(860, interrupt)
    } else later(190, interrupt)
  })
}
export function combatEffect(f, team, fx, allowCut) {
  if (reduced()) return false
  const main = MAIN(),
    value = f.text.match(/−(\d+)/)?.[1]
  const crit = f.text.includes('会心')
  if (value) {
    const pop = document.createElement('b')
    pop.className = 'hit-number' + (crit ? ' critical' : '')
    pop.textContent = (crit ? '会心！ ' : '') + value
    document.querySelector('#a' + f.target).append(pop)
    pop.onanimationend = () => pop.remove()
  }
  if (!allowCut) return false
  const word =
    f.text.match(/竜神化|真覚醒|運命改変|不死鳥|完全復活|初撃五倍|死亡爆発/)?.[0] ||
    (crit && f.hp[f.target] === 0 ? '一閃' : null)
  if (!word) return false
  const el = document.createElement('div')
  el.className = 'splash'
  const actor = team[f.actor]
  el.innerHTML = ribbon(cuts.includes(actor.id) ? actor.id : null, word + '!!')
  if (!cuts.includes(actor.id)) {
    el.classList.add('own')
    el.querySelector('img').src = 'art/' + actor.id + '.webp'
  }
  main.append(el)
  fx('slam')
  setTimeout(() => el.remove(), 790)
  return true
}

export function entrance(team, fx) {
  if (reduced()) return
  const el = document.createElement('div')
  el.className = 'splash trio'
  el.innerHTML =
    team
      .map(
        (u, i) =>
          '<div class="shard" style="--n:' +
          i +
          '"><img src="art/' +
          u.id +
          '.webp" alt=""><b>' +
          u.name +
          '</b></div>',
      )
      .join('') + '<strong class="foil">三 傑 集 結</strong>'
  MAIN().append(el)
  fx('rush')
  const impact = setTimeout(() => {
    if (el.isConnected) fx('slam')
  }, 550)
  const close = () => {
    clearTimeout(impact)
    el.remove()
  }
  el.onclick = close
  setTimeout(close, 1600)
}
