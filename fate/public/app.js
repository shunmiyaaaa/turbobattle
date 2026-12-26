import { challenge, beginTrial } from './growth.js'
import { train } from './training.js'
import { advice } from './advice.js'
import { entrance, reveal, clearShow, combatEffect } from './rush.js'
import {
  start,
  act,
  finish,
  random,
  stats,
  chapter,
  allowed,
  strategies,
  payable,
  simulate,
  scene,
  unit,
  roll,
} from './game.js'
import { icon } from './icons.js'
import { face, model } from './visual.js'
import { abilities, fight } from './combat.js'
import { events } from './events.js'
import { chapters, units, forms, pools } from './data.js'
const $ = (s) => document.querySelector(s),
  root = $('#stage'),
  dlg = $('dialog'),
  store = localStorage
const read = (k, d) => JSON.parse(store[k] || 'null') ?? d,
  save = (k, v) => (store[k] = JSON.stringify(v))
const history = read('runs', []),
  codex = read('book', { skills: [], forms: [], events: [] })
let s,
  deadline,
  room,
  selection = [],
  order,
  foe,
  focus = 0,
  cmd = [],
  manual = [],
  playing = false,
  busy = false,
  lab = false,
  clockOffset = 0,
  track,
  playingTrack,
  muted = store.music !== 'on',
  audio = new Audio(),
  ducked = false
const effects = new Map()
const seed = () => crypto.getRandomValues(new Uint32Array(1))[0]
const music = (t) => {
  track = t
  if (!muted && t !== playingTrack) {
    playingTrack = t
    audio.src = 'audio/' + t + '.mp3'
    audio.loop = !['win', 'lose', 'awake'].includes(t)
    audio.volume = ducked ? 0.06 : 0.34
    audio.play().catch(() => {})
  }
  $('#sound').innerHTML = '<button aria-label="音楽切替">' + icon(muted ? 'mute' : 'sound', 20) + '</button>'
}
$('#sound').onclick = () => {
  muted = !muted
  store.music = muted ? 'off' : 'on'
  audio.pause()
  if (muted) for (const se of effects.values()) se.pause()
  playingTrack = null
  music(track)
}
function fx(t) {
  if (!muted) {
    if (!effects.has(t)) effects.set(t, new Audio('audio/' + t + '.mp3'))
    const sound = effects.get(t)
    sound.currentTime = 0
    sound.volume = 0.42
    sound.play().catch(() => {})
  }
}
function duck(value) {
  ducked = value
  audio.volume = value ? 0.06 : 0.34
  if (!value) for (const se of effects.values()) se.pause()
}
let lastInput = 0,
  lastButton,
  actions = [],
  msg
const button = (label, fn, c = '', disabled = false) =>
  '<button class="' +
  c +
  '" data-do="' +
  (actions.push(fn) - 1) +
  '" ' +
  (disabled ? 'disabled' : '') +
  '>' +
  label +
  '</button>'
const gold = (label, fn, disabled) => button(label, fn, 'gold', disabled)
const art = (id) => '<div class="art">' + model(id) + '</div>'
const portrait = (id) => '<div class="portrait">' + art(id) + '</div>'
const row = (a) => '<div class="row">' + a.join('') + '</div>'
const stack = (a) => '<div class="stack">' + a.join('') + '</div>'
const box = (t) => '<div class="box panel">' + t + '</div>'
const sub = (t) => '<small>' + t + '</small>'
function toast(t) {
  $('aside').textContent = t
  clearTimeout(msg)
  msg = setTimeout(() => ($('aside').textContent = ''), 3000)
}
function modal(name, t) {
  dlg.innerHTML = stack([
    '<div class="bar"><h3>' + name + '</h3>' + iconBtn('close', '閉じる', () => dlg.close()) + '</div>',
    t,
  ])
  dlg.showModal()
  dlg.scrollTop = 0
}
function page(bg, t) {
  clearShow()
  dlg.close()
  actions = []
  const mode = bg === 'hero' ? 'home' : room && !s ? 'room' : s?.phase || 'room'
  $('main').dataset.mode = mode
  $('#sky').style.backgroundImage = mode === 'draw' ? 'url(altar.webp)' : 'url(art/' + bg + '.webp)'
  root.innerHTML = t()
  root.scrollTop = 0
  if (root.querySelector('.clash')) $('main').dataset.mode = 'battle'
  const speech = root.querySelector('.speech')
  if (speech) {
    const text = speech.querySelector('p')

    const advance = () => root.querySelector('.story')?.classList.add('sent')
    speech.onclick = advance
    text.tabIndex = 0
    text.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') advance()
    }
  }
}
document.onclick = async (e) => {
  const b = e.target.closest('button[data-do]')
  if (
    !b ||
    b.disabled ||
    busy ||
    !b.isConnected ||
    (b.closest('dialog') && !dlg.open) ||
    typeof actions[b.dataset.do] !== 'function'
  )
    return
  if (
    e.detail > 1 &&
    performance.now() - lastInput < 260 &&
    b !== lastButton &&
    b.closest('dialog') &&
    b.matches('.gold,.danger')
  )
    return
  lastButton = b
  lastInput = performance.now()
  try {
    await actions[b.dataset.do]()
  } catch (err) {
    toast(err.message)
    console.error(err)
  }
}
const skill = (n) => '<b>' + abilities[n].rank + '　' + n + '</b><br>' + sub(abilities[n].desc)
const describe = (u) =>
  box(
    avatar(u) +
      '<h3>' +
      u.name +
      ' ・ ' +
      u.element +
      '</h3>' +
      sub((u.forms || []).join(' / ')) +
      (u.origin
        ? '<div class="since">加入時からの変化' +
          (u.training ? '　集中鍛錬 ' + u.training + '回成功' : '') +
          '</div>' +
          growthGrid(u, u.origin)
        : '<div class="stat-grid">' +
          Object.entries(stats)
            .map(([k, v]) => '<div>' + v + '<b>' + u[k] + '</b></div>')
            .join('') +
          '</div>') +
      '特技 ' +
      u.move +
      '　魔法 ' +
      u.spell +
      '<hr>' +
      u.skills.map(skill).join('<hr>'),
  )
function team(list, selected = 0) {
  if (!list.length) return modal('三傑の記録', '旅立つ仲間を選んでください。')
  const tabs =
    list.length === 1
      ? ''
      : '<div class="tabs">' +
        list
          .map((u, i) => button(avatar(u) + u.name, () => team(list, i), selected === i ? 'on' : ''))
          .join('') +
        '</div>'
  modal('三傑の記録', tabs + describe(list[selected]))
}
const spacer = '<div class="spacer"></div>'
function home() {
  cmd = []
  manual = []
  order = null
  selection = []
  s = room = deadline = foe = null
  lab = false
  music('title')
  page(
    'hero',
    () =>
      '<div class="title"><h1>運命<span>の</span>三傑</h1><div class="crest">TRINITY OF FATE</div>' +
      gold('ひとりで遊ぶ', solo) +
      button(icon('users', 22) + '対戦ルーム', online, 'multi') +
      '<nav>' +
      button(icon('book', 26) + '旅の記録', book) +
      button(icon('star', 26) + '演出体験', () =>
        reveal({ id: 'lrFelica', name: 'フェリカ', rank: 'EX', reward: '竜神化', demo: true }, fx, duck),
      ) +
      button(icon('info', 24) + '遊び方', guide) +
      '</nav></div>',
  )
}
function guide() {
  modal(
    '遊び方',
    stack([
      '<p>七体から三体を選び、全五章35場面で育てた三傑で決戦へ。</p>',
      box(
        '下の顔を押して育成する仲間を選びます。選択や討伐で次の出会いや覚醒が変わります。',
      ),
      box(
        '火は風に、風は水に、水は火に有利。光と闇は互いに弱点です。特技と魔法は一度使うと次のターンは休み。戦闘後は全回復。敗北でも旅は続きます。',
      ),
      box(
        '20分モードは時間切れで自動育成。対戦は同時に開始し、全員の育成後に決戦を公開します。',
      ),
      button('集中鍛錬の遊び方', () =>
        modal(
          '集中鍛錬',
          box(
            '一人プレイでは能力獲得後に「集中鍛錬」を選べます。剣・盾・魔法書が光る順を覚えて同じ順にタップ。3問目まで正解すると最大の強化を得ます。間違えても成功した分は残ります。',
          ) + button('遊び方へ', guide),
        ),
      ),
      button('開発ラボ', laboratory),
    ]),
  )
}
function solo() {
  let prev = read('solo')
  modal(
    '旅の始まり',
    stack([
      prev
        ? gold('続きから', () => {
            ;({ s, deadline, foe } = prev)
            focus = s.focus
            render(false)
          })
        : '',
      prev
        ? sub('新しい旅を始めると、途中の記録は置き換わります。')
        : sub('7体から3体を選び、全5章を経て決戦へ。'),
      gold('時間制限なし', () => begin()),
      button('20分で育成', () => begin(true)),
      history.length ? button('過去の自分に挑む', () => records(true)) : '',
    ]),
  )
}
function begin(timed = false, opponent = null, id = seed()) {
  cmd = []
  manual = []
  order = null
  s = start(id)
  focus = 0
  selection = []
  deadline = timed ? Date.now() + 1200000 : 0
  foe = opponent
  render()
}
function book() {
  modal(
    '旅の記録',
    stack([
      box('完走 ' + history.length + ' 回　最多勝利 ' + Math.max(0, ...history.map((v) => v.wins)) + ' 戦'),
      button('歴代の三傑', () => records()),
      ...Object.entries({ skills: '能力', events: '出来事', forms: '覚醒' }).map(([k, v]) =>
        button(v + '図鑑　' + codex[k].length, () =>
          modal(
            v + '図鑑',
            codex[k]
              .map((n) =>
                box(k === 'skills' ? skill(n) : k === 'events' ? events[n][0] + '<br>' + events[n][2] : n),
              )
              .join('') || 'まだ記録はありません',
          ),
        ),
      ),
    ]),
  )
}
function records(challenge = false) {
  if (!history.length) return modal('歴代の三傑', 'まだ記録はありません')
  modal(
    '歴代の三傑',
    stack(
      history.map((v, i) =>
        box(
          v.date +
            '　' +
            v.wins +
            '勝<br>' +
            v.team.map((u) => u.name).join('・') +
            row(
              challenge
                ? [button('この相手で育成開始', () => begin(false, v))]
                : [
                    button('詳細', () => team(v.team)),
                    button('保存戦', () =>
                      modal(
                        '対戦相手',
                        stack(
                          history.map((w) =>
                            button(w.date + ' ' + w.team[0].name, () => duel(v, w, seed(), home)),
                          ),
                        ),
                      ),
                    ),
                    button('共有', () => share(v)),
                  ],
            ),
        ),
      ),
    ) || '記録なし',
  )
}
async function share(v) {
  const text =
    '運命の三傑　' + v.wins + '勝\n' + v.team.map((u) => u.name + ' ' + u.skills.join('・')).join('\n')
  if (navigator.share) await navigator.share({ text })
  else {
    await navigator.clipboard.writeText(text)
    toast('結果をコピーしました')
  }
}
function record() {
  if (lab || !s || s.phase !== 'done' || history.some((v) => v.seed === s.seed)) return
  history.unshift({
    seed: s.seed,
    team: s.team,
    wins: s.wins,
    strategy: s.strategy,
    date: new Date().toLocaleDateString('ja'),
  })
  history.splice(60)
  save('runs', history)
}
function persist() {
  if (lab) return
  if (!room) save('solo', { s, deadline, foe })
  for (let [k, a] of Object.entries({
    skills: s.team.flatMap((u) => u.skills),
    events: s.seen,
    forms: s.team.flatMap((u) => u.forms || []),
  }))
    codex[k] = [...new Set([...codex[k], ...a])]
  save('book', codex)
}
function menu() {
  modal(
    '旅の手帳',
    stack([
      sub('Lv. ' + s.level + '　経験値 ' + s.xp + ' / 100　薬 ' + s.med + '個　' + s.wins + '勝'),
      button('編成・能力', () => team(s.team, focus)),
      button('これまでの選択', () =>
        modal('旅の足跡', s.log.map(box).join('') || 'ここから旅が始まります。'),
      ),
      room ? button('部屋を退出', leave) : button('タイトルに戻る', home),
      lab ? button('開発ラボ', laboratory) : '',
    ]),
  )
}
const clockText = () => {
  let t = Math.max(0, Math.ceil((deadline - Date.now() - (room ? clockOffset : 0)) / 1000))
  return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0')
}
const iconBtn = (key, name, fn, cls = '') =>
  button(icon(key, 21), fn, 'round ' + cls).replace('<button', '<button aria-label="' + name + '"')
const coin = (v) => '<span class="money">' + icon('gold', 20) + v + ' G</span>'
const labelHead = (t) => '<h2 class="scene-title">' + t + '</h2>'
function head() {
  const n = Math.max(0, Math.min(35, s.i + 1))
  return (
    '<header class="hud">' +
    iconBtn('menu', '旅の手帳', menu) +
    '<div class="chapter"><b>' +
    (s.i < 0 ? '初期召喚' : '第' + (chapter(s) + 1) + '章　' + chapters[chapter(s)]) +
    '</b><span><i style="--progress:' +
    (n / 35) * 100 +
    '%"></i>' +
    n +
    ' / 35</span></div>' +
    (deadline ? '<time id="clock">' + clockText() + '</time>' : '') +
    '<div class="wallet">' +
    coin(s.gold) +
    (s.phase === 'event' ? '<span>' + icon('med', 19) + s.med + '</span>' : '') +
    '</div></header>'
  )
}
const avatar = (u) =>
  '<span class="avatar">' +
  face(u.id) +
  '<i aria-label="' +
  u.element +
  '属性">' +
  icon(u.element, 21) +
  '</i></span>'
function lineup() {
  return (
    '<div class="lineup" aria-label="育成対象">' +
    s.team
      .map((u, i) => {
        const on = focus === i
        return button(
          avatar(u) +
            (on ? '<mark>' + icon('check', 15) + '</mark>' : '') +
            '<strong>' +
            u.name +
            '</strong><span class="hp"><i></i>HP ' +
            u.hp +
            '　能力 ' +
            u.skills.length +
            '</span>',
          () => {
            if (focus === i) return team([u])
            focus = i
            fx('hit')
            switchMember(u)
          },
          on ? 'on' : '',
        ).replace('<button', '<button aria-pressed="' + on + '"')
      })
      .join('') +
    '</div>'
  )
}
function switchMember(u) {
  if (!['draw', 'event'].includes(s.phase)) return render()
  root.querySelectorAll('.lineup button').forEach((b, i) => {
    const active = i === focus
    b.classList.toggle('on', active)
    b.setAttribute('aria-pressed', active)
    b.querySelector('mark')?.remove()
    if (active) b.insertAdjacentHTML('beforeend', '<mark>' + icon('check', 15) + '</mark>')
  })
  if (s.phase === 'draw') {
    root.querySelector('.altar .art').outerHTML = art(u.id)
    root.querySelector('.identity').innerHTML = identity(u)
  }
}
function pick() {
  const last = units[selection.at(-1)]
  return (
    '<div class="draft">' +
    labelHead('旅立つ三傑を選ぶ') +
    '<div class="count">' +
    selection.length +
    ' / 3</div>' +
    '<div class="grid">' +
    s.candidates
      .map((id) => {
        const u = units[id],
          i = selection.indexOf(id)
        return button(
          art(id) +
            '<strong>' +
            u.name +
            '</strong><span>' +
            icon(u.element, 18) +
            u.skills[0] +
            '</span>' +
            (i >= 0 ? '<mark>' + (i + 1) + '</mark>' : ''),
          () => {
            if (i >= 0) selection.splice(i, 1)
            else if (selection.length < 3) selection.push(id)
            else return team([u])
            render()
          },
          i < 0 ? 'card' : 'card selected',
        ).replace('<button', '<button aria-pressed="' + (i >= 0) + '"')
      })
      .join('') +
    '<div class="preview">' +
    (last
      ? skill(last.skills[0]) + button('能力を見る', () => team([last]), 'link')
      : '仲間をタップして選択。もう一度押すと外せます。') +
    '</div></div>' +
    gold('旅立つ', () => step(selection), selection.length !== 3) +
    '</div>'
  )
}
const welcome = {
  攻撃: ['sword', '物理攻撃や追撃で大ダメージを狙う'],
  防御: ['shield', '守りや回復で仲間を支える'],
  魔法: ['book', '魔力や詠唱を強化する'],
}
function confirmDraw(n) {
  const u = s.team[focus],
    reset = n === '運命逆転',
    price = reset ? 180 : 80
  const lost = u.skills.slice(1)
  const possible = Object.keys(abilities).filter(
    (k) => abilities[k].type === n && ['R', 'SR', 'SSR'].includes(abilities[k].rank),
  )
  modal(
    reset ? '運命を引き直す' : n + '召喚',
    stack([
      '<div class="recipient">' + avatar(u) + '<h3>' + u.name + '</h3></div>',
      reset
        ? '<p>固有能力「' +
          u.skills[0] +
          '」を残し、追加能力をすべて失います。代わりにSR以上の能力を1つ得ます。</p>' +
          '<div class="losses"><b>失う能力（' +
          lost.length +
          '）</b><p>' +
          (lost.join('、') || 'なし') +
          '</p></div>'
        : '<p>' +
          welcome[n][1] +
          '、R以上の能力を1つ得ます。</p><div class="samples">出現する能力の例<hr>' +
          possible.slice(0, 3).map(skill).join('<hr>') +
          '</div>',
      '<div class="bar">' +
        coin(s.gold) +
        icon('next', 18) +
        (s.gold < price ? '<b class="error">' + (price - s.gold) + ' G 不足</b>' : coin(s.gold - price)) +
        '</div>',
      sub('同じ能力を引いた場合は全能力値が12%上がります。'),
      button(
        reset ? '180 G で引き直す' : n + '召喚　80 G',
        () => step(n),
        reset ? 'danger' : 'gold',
        s.gold < price,
      ),
      button('やめる', () => dlg.close(), 'link'),
    ]),
  )
}
function identity(u) {
  return icon(u.element, 22) + '<b>' + u.name + '</b>' + sub('能力を見る') + icon('info', 17)
}
function altar(u) {
  return (
    labelHead('星詠みの祭壇') +
    '<div class="portrait altar"><div class="beam"></div><div class="astrolabe"></div>' +
    art(u.id) +
    '</div>' +
    '<div class="altar-dock">' +
    button(identity(u), () => team([s.team[focus]]), 'identity') +
    '<div class="parchment"><div class="hint">下の仲間から選択　重複時は全能力値 +12%</div>' +
    gold(icon('star', 25) + '通常召喚<span class="free">無料</span>', () => step('通常')) +
    '<div class="schools">' +
    Object.keys(welcome)
      .map((n) =>
        button(
          icon(welcome[n][0], 35) + '<span>' + n + coin(80) + '</span>',
          () => confirmDraw(n),
          s.gold < 80 ? 'low' : '',
        ),
      )
      .join('') +
    '</div>' +
    button(
      icon('reroll', 19) + '追加能力を捨てて引き直す' + coin(180) + icon('next', 17),
      () => confirmDraw('運命逆転'),
      'reroll',
    ) +
    (s.gold < 180
      ? '<small class="shortfall">' +
        (s.gold < 80 ? '有料召喚まであと ' + (80 - s.gold) + ' G　' : '') +
        '引き直しまであと ' +
        (180 - s.gold) +
        ' G</small>'
      : '') +
    '</div></div>' +
    lineup()
  )
}
function speaker(id, title) {
  return (
    {
      gemPrincessHuman: '少女',
      gemPrincessLion: '竜族の王女',
      highPriest: '神官',
      sage: '賢者',
      moonTideSiren: '泉の精',
      merchant: '商人',
    }[id] ||
    units[id]?.name ||
    title
  )
}
function conversation(u) {
  let [name, id, line, options] =
    s.phase === 'talk'
      ? [
          '魔物との交渉',
          s.foes[0].id,
          '「その剣を収めろ。話くらいは聞こう」',
          [
            ['90G で和解', '', { gold: -90 }],
            ['誘う ・ ' + u.name + 'と交代', '', {}],
            ['力を要求する', '', {}],
            ['戦闘を続ける', '', {}],
          ],
        ]
      : events[s.event]
  const who = speaker(id, name)
  const actions = options
    .map(([text, _, effect], i) => {
      const ok = payable(s, effect)
      const key =
        effect.fight || text.includes('戦闘')
          ? 'sword'
          : effect.med < 0
            ? 'med'
            : effect.gold
              ? 'gold'
              : effect.good > 0
                ? 'heart'
                : effect.draw
                  ? 'star'
                  : 'next'
      const cost =
        effect.gold < 0 && !/G|金貨/.test(text)
          ? ' −' + Math.abs(effect.gold) + ' G'
          : effect.med < 0
            ? ' −' + Math.abs(effect.med)
            : ''
      return button(
        (key === 'next' ? '' : icon(key, 21)) + '<span>' + text + cost + '</span>' + (ok ? '' : sub('不足')),
        () => step(i),
        'choice',
        !ok,
      )
    })
    .join('')
  const sender = who === name ? '' : who
  return (
    labelHead(name) +
    portrait(id) +
    '<div class="story">' +
    '<div class="speech">' +
    (sender ? '<b>' + sender + '</b>' : '') +
    '<p>' +
    line +
    '</p>' +
    iconBtn('log', 'これまでの選択', () =>
      modal('旅の足跡', s.log.map(box).join('') || 'ここから旅が始まります。'),
    ) +
    '</div>' +
    '<div class="answers">' +
    actions +
    '</div></div>' +
    lineup()
  )
}
function awakening(u) {
  const choices = allowed({ ...s, focus })
  const paths = choices
    .map(([name, k, stat, , element]) =>
      button(
        (element ? icon(element, 23) : icon('star', 22)) +
          '<strong>' +
          name +
          '</strong>' +
          sub(k) +
          icon('next', 16),
        () => {
          modal(
            name,
            stack([
              '<div class="recipient">' + avatar(u) + u.name + '</div>',
              box(skill(k)),
              '<p>' + stats[stat] + ' +35%' + (element ? '　' + element + '属性に変化' : '') + '</p>',
              gold('この道に進む', () => step(name)),
            ]),
          )
        },
        'path',
      ),
    )
    .join('')
  return (
    labelHead('覚醒の刻') +
    portrait(u.id) +
    '<div class="parchment awaken"><h3>' +
    u.name +
    'の道を選ぶ' +
    (choices.length > 3 ? '<small>全' + choices.length + '種 ・ 上下にスクロール</small>' : '') +
    '</h3><div class="paths">' +
    paths +
    '</div>' +
    button('修行 ・ 全員 +6%', () => step('修行'), 'link') +
    '</div>' +
    lineup()
  )
}
function plan() {
  order ??= [0, 1, 2]
  return (
    labelHead('最終決戦') +
    portrait(s.team[order[0]].id) +
    '<div class="parchment plan"><h3>先頭に立つ仲間を選ぶ</h3>' +
    row(
      order.map((i, pos) =>
        button(
          avatar(s.team[i]) + '<b>' + s.team[i].name + '</b>' + sub(pos === 0 ? '先頭' : pos + 1 + '番手'),
          () => {
            order = [i, ...order.filter((j) => j !== i)]
            render()
          },
          pos === 0 ? 'front' : '',
        ),
      ),
    ) +
    '<p>作戦を選ぶと編成が確定します</p>' +
    strategies.map((n) => button('作戦 ・ ' + n, () => step(n, { order }), 'choice')).join('') +
    '</div>'
  )
}
const delta = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n)
function growthGrid(u, from) {
  return (
    '<div class="diff">' +
    Object.entries(stats)
      .map(([k, label]) => {
        const d = u[k] - from[k]
        return (
          '<span class="' +
          (d < 0 ? 'loss' : d ? 'rise' : '') +
          '">' +
          label +
          '<b>' +
          u[k] +
          '</b><em>' +
          (d ? delta(d) : '—') +
          '</em></span>'
        )
      })
      .join('') +
    '</div>'
  )
}
function recap(index) {
  const g = s.growth
  const u = s.team[index],
    prev = g.party[index],
    swap = index === s.focus && g.swapped
  const effects = Object.entries(g.triggers[index])
  const missed = prev.fresh.filter((n) => !g.triggers[index][n])
  const tabs =
    '<div class="tabs">' +
    s.team.map((x, i) => button(avatar(x) + x.name, () => recap(i), index === i ? 'on' : '')).join('') +
    '</div>'
  modal(
    '三傑の成長',
    tabs +
      stack([
        swap ? box(prev.name + 'と交代して加入') : box('<b>今回の変化</b>' + growthGrid(u, prev)),
        g.phase === 'battle'
          ? box(
              '<b>この戦いで発動した能力</b>' +
                (effects.length
                  ? effects
                      .map(([name, n]) => '<hr>' + skill(name) + '<b class="times"> ×' + n + '</b>')
                      .join('')
                  : '<br>発動の記録なし') +
                missed
                  .map(
                    (n) =>
                      '<hr><b>' +
                      n +
                      ' は今回未発動</b><br>' +
                      sub(abilities[n].desc) +
                      '<br>' +
                      sub(advice(u, n)),
                  )
                  .join(''),
            )
          : '',
        u.origin ? box('<b>加入時からの変化</b>' + growthGrid(u, u.origin)) : '',
        button('能力・技の一覧', () => team(s.team, index)),
      ]),
  )
}
function training() {
  if (room || dlg.open) return
  const active = s
  const trial = beginTrial(s)
  if (!trial) return
  persist()
  const u = s.team[s.focus],
    stat = stats[trial.key]
  train({
    dialog: dlg,
    name: u.name,
    stat,
    ...trial,
    fx,
    onFinish(_, answers) {
      if (active !== s || (deadline && Date.now() >= deadline) || !trial.complete(answers)) return
      const { rounds, gain } = s.growth.trial
      if (gain) {
        s.log.push(u.name + '　集中鍛錬 ' + rounds + '回成功　' + stat + ' +' + gain)
        fx(rounds === 3 ? 'jackpot' : 'draw')
      }
      render(false)
    },
  })
}
function result(u) {
  const g = s.growth
  const name = g?.skill || (abilities[s.reward] ? s.reward : '')
  const a = abilities[name],
    old = g?.party[s.focus]
  const fight = g?.phase === 'battle'
  const up = g && s.level > g.level
  const heading =
    s.reward === '修行'
      ? '修行の成果'
      : s.reward && s.reward !== name
        ? '覚醒 ・ ' + s.reward
        : g?.duplicate
          ? '重複強化'
          : a
            ? '能力獲得'
            : fight
              ? s.note.startsWith('勝利')
                ? '勝利'
                : '敗北'
              : g?.swapped
                ? '仲間加入'
                : '旅のひと幕'
  const learned = old && !g.swapped && !g.duplicate && a
  const cost = g?.phase === 'draw' && g.gold > s.gold ? '−' + (g.gold - s.gold) + ' G' : ''
  const hasDiff = old && !g.swapped && Object.keys(stats).some((k) => u[k] !== old[k])
  const diffs =
    (hasDiff ? growthGrid(u, old) : '') +
    (cost || g?.erased.length
      ? '<div class="diff changes">' +
        cost +
        (g.erased.length ? '　失った能力　' + g.erased.join('、') : '') +
        '</div>'
      : '')
  const trial = !room && challenge(s)
  const trained = g?.trial
  const activations = fight
    ? g.triggers
        .flatMap((counts, i) =>
          Object.entries(counts).map(([n, count]) => ({
            n,
            count,
            i,
            priority: (g.party[i].fresh.includes(n) ? 4 : 0) + (i === s.focus ? 2 : 0),
          })),
        )
        .sort((x, y) => y.priority - x.priority || y.count - x.count)[0]
    : null
  const highlight = activations
    ? s.team[activations.i].name + '　' + activations.n + ' ×' + activations.count
    : ''
  const note = g?.phase === 'draw' ? '' : s.note
  const more = g
    ? button(
        (highlight ? icon('sword', 18) + '発動　' + highlight : icon('info', 18) + '三人の成長を見る') +
          icon('next', 14),
        () => recap(activations?.i ?? s.focus),
        'recap',
      )
    : ''
  const extra = g?.awards
    .slice(0, -1)
    .map((x) =>
      button(
        'さらに ' + x.name + (x.duplicate ? '（重複強化）' : ''),
        () => modal(x.name, skill(x.name)),
        'extra-skill',
      ),
    )
    .join('')
  return (
    labelHead(heading) +
    portrait(u.id) +
    '<div class="parchment gains"><h3>' +
    icon(u.element, 21) +
    u.name +
    '<span class="growth-lv">' +
    (up ? '全員 Lv.' + g.level + ' → ' + s.level : 'Lv.' + s.level) +
    '</span></h3>' +
    (a
      ? '<div class="new-gift"><h2><span class="quality">' +
        a.rank +
        '</span>' +
        name +
        '</h2>' +
        (g?.duplicate
          ? '<b>習得済みのため、全能力値 +12%</b>'
          : learned
            ? '<b>所持能力　' + old.skills.length + ' → ' + u.skills.length + '</b>'
            : '') +
        '</div><p>' +
        a.desc +
        '</p><div class="tip">' +
        icon('star', 17) +
        advice(u, name) +
        '</div>'
      : '') +
    (extra || '') +
    (note ? '<p class="outcome">' + note + '</p>' : '') +
    diffs +
    more +
    (trained
      ? '<div class="trained">' +
        (trained.gain
          ? '集中鍛錬　' + trained.rounds + '回成功　' + stats[g.trainingStat] + ' +' + trained.gain
          : '集中鍛錬　追加強化なし') +
        '</div>'
      : '') +
    '<div class="row advance">' +
    (trial
      ? button(
          '<b>集中鍛錬</b><small>' +
            stats[trial.key] +
            ' ' +
            trial.values[0] +
            ' → 最大 ' +
            trial.values[3] +
            '</small>',
          training,
          'practice',
        )
      : '') +
    gold('次へ', () => step()) +
    '</div></div>'
  )
}
async function step(n, extra = {}) {
  const debut = s.phase === 'pick'
  const cost = s.gold,
    prev = s.phase
  const a = { n, f: focus, ...extra }
  if (room)
    try {
      await sync('act', { action: a, step: s.step, share: store.share === 'yes' })
    } catch (e) {
      await sync('view')
      toast('再接続しました。現在の進行を確認してください。')
    }
  else act(s, a)
  if (prev === 'event') fx('hit')
  if (s?.phase === 'result') focus = s.focus
  cmd = []
  manual = []
  order = null
  render()
  if (cost !== s?.gold) root.querySelector('.wallet')?.classList.add('change-wallet')
  if (debut && s?.i === 0) entrance(s.team, fx)
}
function render(showReward = true) {
  if (!s) return lobby()
  if (s.phase === 'done') {
    record()
    return room ? lobby() : finale()
  }
  persist()
  const u = s.team[focus],
    p = s.phase
  if (p === 'battle') return battle()
  music(
    {
      awake: 'mystery',
      result: s.note?.startsWith('勝利')
        ? 'win'
        : s.note?.startsWith('敗北')
          ? 'lose'
          : s.reward
            ? 'mystery'
            : 'event',
      draw: 'altar',
      event: s.flags.curse > 1 ? 'dark' : 'event',
    }[p] || 'event',
  )
  page('bg' + Math.max(0, chapter(s)), () => {
    let top = head()
    if (p === 'pick') return top + pick()
    if (p === 'draw') return top + altar(u)
    if (p === 'event' || p === 'talk') return top + conversation(u)
    if (p === 'result') return top + result(u)
    if (p === 'awake') return top + awakening(u)
    return top + plan()
  })
  if (showReward && p === 'result' && s.reward) {
    const rank = abilities[s.reward]?.rank || (s.reward === '修行' ? 'R' : '覚醒')
    reveal({ id: u.id, name: u.name, rank, reward: s.reward, variant: s.step + focus + s.i }, fx, duck)
  }
}
const bar = (u, i) =>
  '<div class="combatant" id="a' +
  i +
  '" style="--sigil:' +
  elementColor(u.element) +
  '">' +
  '<div class="combat-model">' +
  art(u.id) +
  '</div>' +
  '<div class="combat-vitals"><div class="ailments"></div><div class="combat-name"><strong>' +
  u.element +
  '</strong><b style="font-size:' +
  Math.min(13, 86 / u.name.length) +
  'px">' +
  u.name +
  '</b></div>' +
  '<div class="vital-line"><div></div></div><div class="hp-read"><span>' +
  u.hp +
  '</span> / ' +
  u.hp +
  '</div></div>' +
  button('<span>' + u.name + 'の状態</span>', () => inspectCombatant(i, u), 'inspect-unit') +
  '</div>'

function inspectCombatant(i, u) {
  if (playing) return
  const el = $('#a' + i)
  const notes = [...el.querySelectorAll('.ailments span')].map((node) => {
    const name = node.textContent
    if (name.startsWith('毒')) return '毒　残り' + name.slice(1) + 'ターン、最大HPの8%のダメージ'
    return (
      {
        拘束: '拘束　次の行動を封じられている',
        沈黙: '沈黙　魔法を使えない',
        呪: '呪い　HP回復を封じられている',
        威圧: '威圧　物理攻撃力が20%低下',
        防御: '防御　攻撃のダメージを65%軽減',
        竜化: '竜化　攻防が上がり、全体攻撃を習得',
      }[name] || name
    )
  })
  modal(
    u.name,
    stack([
      '<b>' +
        el.querySelector('.combat-name strong').textContent +
        '属性　HP ' +
        el.querySelector('.hp-read').textContent +
        '</b>',
      ...notes.map((text) => '<p>' + text + '</p>'),
      sub('戦闘開始時の能力'),
      describe(u),
    ]),
  )
}

const elementColor = (e) => ({ 火: '#ff724c', 水: '#56c9ff', 風: '#5be7b6', 光: '#ffdc79', 闇: '#da94ff' })[e]
const battleIcon = (key) => {
  const paths = {
    auto: 'M4 5v14l9-7zM14 5v14l8-7z',
    chat: 'M6 4h12q4 0 4 5v4q0 4-5 4H9l-5 4v-5q-2-1-2-4V9q0-5 4-5zm1 6h1m4 0h1m4 0h1',
  }
  if (!paths[key])
    return icon(
      { blade: 'sword', wand: 'book', undo: 'back' }[key] || key,
      key === 'blade' ? 25 : 21,
    ).replace(/>\s+</g, '><')
  return (
    '<svg class="battle-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="' + paths[key] + '"/></svg>'
  )
}
function marks(state, turn, planning) {
  if (!state) return []
  return [
    state.stun && '拘束',
    state.poison && '毒' + state.poison,
    state.silenceUntil >= turn && '沈黙',
    state.curseUntil >= turn && '呪',
    state.fear && '威圧',
    !planning && state.guard && '防御',
    state.dragon && '竜化',
  ].filter(Boolean)
}
function displayOrder(t, n, sequence) {
  const strip = $('.combat-queue')
  const key = [n, ...sequence].join(',')
  if (strip.dataset.order === key) return
  strip.dataset.order = key
  strip.innerHTML =
    '<div class="combat-turn"><b>' +
    n +
    '</b> ターン<small>行動順</small></div>' +
    sequence
      .map(
        (i) =>
          '<div data-seat="' +
          i +
          '" class="portrait-disc ' +
          (i < 3 ? 'ally' : 'rival') +
          '" title="' +
          t[i].name +
          '">' +
          face(t[i].id) +
          '</div>',
      )
      .join('')
}
function nextTurn(frames, t, n) {
  // The auto simulation supplies the already-rolled speed order, not future combat results.
  const turnFrames = frames.filter((f) => f.turn === n)
  const sequence = turnFrames.find((f) => f.initiative?.length)?.initiative || [
    ...new Set(turnFrames.map((f) => f.actor)),
  ]
  displayOrder(t, n, sequence)
}
function arena(t, title, controls, hint, final = false) {
  page(
    'bg' + (final ? 4 : Math.max(0, chapter(s))),
    () =>
      '<section class="clash">' +
      '<header class="combat-header">' +
      battleIcon('blade') +
      '<h2>' +
      title +
      '</h2>' +
      sub('<span id="clock"></span>') +
      '</header>' +
      '<div class="combat-queue"></div><div class="theatre">' +
      '<div class="squad rival">' +
      t
        .slice(3)
        .map((u, i) => bar(u, i + 3))
        .join('') +
      '</div>' +
      '<div class="squad ally">' +
      t.slice(0, 3).map(bar).join('') +
      '</div></div>' +
      '<div class="combat-info">' +
      hint +
      '</div><div id="controls">' +
      controls() +
      '</div></section>',
  )
}
function updateVitals(f, t, animate, planning = false) {
  f.hp.forEach((hp, i) => {
    const el = $('#a' + i)
    const state = f.states?.[i]
    const previous = Number(el.querySelector('.hp-read span').textContent)
    el.className = 'combatant' + (hp <= 0 ? ' fallen' : hp <= t[i].hp * 0.25 ? ' danger' : '')
    el.querySelector('.hp-read span').textContent = hp
    el.querySelector('.vital-line div').style.width = Math.min(100, (hp / t[i].hp) * 100) + '%'
    const statuses = hp ? marks(state, f.turn + Number(planning), planning) : ['戦闘不能']
    el.querySelector('.ailments').innerHTML = statuses.map((text) => '<span>' + text + '</span>').join('')
    const element = state?.element || t[i].element
    el.querySelector('.combat-name strong').textContent = element
    el.style.setProperty('--sigil', elementColor(element))
    if (state?.dragon && !el.dataset.shifted) {
      el.querySelector('.combat-model').innerHTML = art('ancientDragon')
      el.dataset.shifted = '1'
    }
    if (animate && f.actor === i) el.classList.add('attack')
    if (animate && hp < previous) el.classList.add('hurt')
    if (animate && hp > previous) {
      const heal = document.createElement('b')
      heal.className = 'hit-number restore'
      heal.textContent = '+' + (hp - previous)
      el.append(heal)
      heal.onanimationend = () => heal.remove()
      if (!previous) el.classList.add('revive')
    }
  })
}
function showTriggers(f, t) {
  // Anchor the effect to the holder, including allies protecting a target.
  for (let i = 0; i < t.length; i++) {
    const el = $('#a' + i)
    el.querySelector('.skill-flare')?.remove()
    const names = f.triggers.filter((x) => x.i === i).map((x) => x.name)
    if (!names.length) continue
    const fresh = i < 3 && t[i].fresh?.findLast((k) => names.includes(k))
    const name = fresh || names.at(-1)
    const badge = document.createElement('div')
    badge.className = 'skill-flare' + (fresh ? ' new-skill' : '')
    badge.innerHTML =
      '<small>' +
      (fresh ? '新技発動' : '発動') +
      (names.length > 1 ? ' ほか' + (names.length - 1) + '件' : '') +
      '</small><b>' +
      name +
      '</b>'
    el.append(badge)
  }
}
function frame(f, t, animate = true) {
  if (f.initiative?.length) displayOrder(t, f.turn, f.initiative)
  updateVitals(f, t, animate)
  showTriggers(f, t)
  for (const node of document.querySelectorAll('.portrait-disc')) {
    const i = Number(node.dataset.seat)
    node.classList.toggle('now', i === f.actor)
    node.classList.toggle('gone', f.hp[i] <= 0)
  }
  const a = t[f.actor],
    b = t[f.target]
  $('.combat-info').innerHTML =
    '<small class="' +
    (f.actor < 3 ? 'friendly' : 'hostile') +
    '">' +
    (f.actor < 3 ? '味方' : '敵') +
    '　' +
    a.name +
    (f.actor === f.target ? '' : '　→　' + b.name) +
    '</small><b>' +
    f.text +
    '</b>'
}
let playback
function play(frames, t, end) {
  playing = true
  $('.theatre').inert = true
  let i = 0,
    cuts = 0,
    fast = false,
    stopped = false
  const delay =
    s?.phase === 'battle' && s.type === 'battle' && !cmd.length
      ? Math.max(400, Math.min(760, Math.max(10000 / frames.length, Math.min(570, 25000 / frames.length))))
      : 570
  const stop = () => {
    if (stopped) return
    stopped = true
    clearTimeout(playback)
    clearShow()
    if (frames.length) frame(frames.at(-1), t, false)
    $('.theatre').inert = false
    playing = false
    end()
  }
  $('#controls').innerHTML = row([
    button(battleIcon('auto') + '高速', () => {
      fast = !fast
      $('#controls button').innerHTML = battleIcon('auto') + (fast ? '標準に戻す' : '高速')
    }),
    button('スキップ', stop),
  ])
  function tick() {
    if (i === frames.length) return stop()
    const f = frames[i++]
    frame(f, t)
    const cut = combatEffect(f, t, fx, !fast && cuts < 2)
    if (cut) cuts++
    else if (f.text.includes('−')) fx('hit')
    playback = setTimeout(tick, cut ? 810 : fast ? 125 : delay)
  }
  tick()
}
function battle() {
  music(s.type === 'boss' ? 'boss' : 'battle')
  const all = s.team.concat(s.foes)
  const forecast = simulate(s, cmd)
  const run = (one = false) => {
    const b = one ? simulate(s, cmd) : forecast
    const fs = b.frames.filter((f) => f.turn >= cmd.length + (one ? 0 : 1) && (!one || f.turn === cmd.length))
    play(fs, all, () =>
      one && b.turns > cmd.length
        ? battle()
        : step(cmd).catch((e) => {
            toast(e.message)
            battle()
          }),
    )
  }
  const last = forecast.frames.filter((f) => f.turn <= cmd.length).at(-1)
  function choose() {
    while (manual.length < 3 && last?.hp[manual.length] === 0) manual.push('おまかせ')
    if (manual.length === 3) {
      cmd.push(manual)
      manual = []
      return run(true)
    }
    const index = manual.length,
      u = s.team[index],
      state = last?.states[index]
    const hint = state?.stun ? '拘束中' : '行動を選択'
    $('.combat-info').innerHTML = '<small>' + hint + '　' + (index + 1) + ' / 3</small><b>' + u.name + '</b>'
    for (let j = 0; j < 3; j++) $('#a' + j).classList.toggle('selected', index === j)
    function undo() {
      if (!manual.length) {
        battle()
        return
      }
      do {
        manual.pop()
      } while (manual.length && last?.hp[manual.length] === 0)
      choose()
    }
    const command = (name, icon, desc, disabled = false) =>
      button(
        battleIcon(icon) + '<span data-hint="' + (disabled ? '使用不可' : desc) + '">' + name + '</span>',
        () => {
          manual.push(name)
          choose()
        },
        'combat-button',
        disabled,
      )
    $('#controls').innerHTML =
      '<div class="combat-buttons">' +
      [
        command('攻撃', 'blade', '必中'),
        command('特技', 'star', u.move, state?.waitSkill),
        command('魔法', 'wand', u.spell, state?.waitMagic),
        command('防御', 'shield', '65%軽減'),
        button(
          'おまかせ',
          () => {
            manual.push('おまかせ')
            choose()
          },
          'combat-button gold',
        ),
        button(battleIcon('undo') + '戻る', undo, 'combat-button'),
      ].join('') +
      '</div>'
  }
  const talk = s.type === 'special' && !s.negotiated && !cmd.length
  const hint = last
    ? '<small>前の行動</small><b>' + last.text + '</b>'
    : '<small>' + (s.note || '属性の相性') + '</small><b>火 → 風 → 水 → 火　　光 ⇄ 闇</b>'
  arena(
    all,
    { boss: '章の守護者', special: '異形との遭遇', duel: '因縁の対決', battle: '遭遇戦' }[s.type],
    () =>
      row([
        button(battleIcon('blade') + 'コマンド', choose),
        talk ? button(battleIcon('chat') + '交渉', () => step('talk')) : '',
        gold(battleIcon('auto') + 'オート', () => run()),
      ]),
    hint,
  )
  if (!last && s.type === 'boss') $('.theatre').classList.add('boss-entry')
  if (last) updateVitals(last, all, false, true)
  nextTurn(forecast.frames, all, cmd.length + 1)
}
function duel(a, b, id, back, title = '最終決戦', flip = false) {
  music('final')
  const result = fight(a.team, b.team, random(id), [], a.strategy, b.strategy)
  const victory = flip ? !result.win : result.win
  const [own, enemy] = flip ? [b, a] : [a, b]
  const all = own.team.concat(enemy.team)
  // Reverse the camera for player two without recalculating a different battle.
  const swap = (i) => (i + 3) % 6
  const frames = flip
    ? result.frames.map((f) => ({
        ...f,
        actor: swap(f.actor),
        target: swap(f.target),
        triggers: f.triggers.map(({ i, name }) => ({ i: swap(i), name })),
        hp: f.hp.map((_, i) => f.hp[swap(i)]),
        states: f.states.map((_, i) => f.states[swap(i)]),
        initiative: f.initiative.map(swap),
      }))
    : result.frames
  const end = () => {
    music(victory ? 'win' : 'lose')
    const answer = room?.result ? (result.win ? a : b).name + ' 勝利' : victory ? '勝利' : '敗北'
    $('.combat-info').innerHTML =
      '<small>' + result.turns + 'ターンの激闘</small><strong class="verdict">' + answer + '</strong>'
    $('#controls').innerHTML = row([
      button('戦闘記録', () =>
        modal(
          '戦闘記録',
          frames
            .map(
              (f) =>
                '<p>' +
                f.turn +
                'T　' +
                all[f.actor].name +
                (f.actor === f.target ? '' : ' → ' + all[f.target].name) +
                '<br>' +
                f.text +
                f.triggers
                  .map(({ i, name }) => '<br><small>' + all[i].name + '　' + name + ' 発動</small>')
                  .join('') +
                '</p>',
            )
            .join(''),
        ),
      ),
      button(room?.result ? '再生' : '再戦', () => duel(a, b, room?.result ? id : seed(), back, title, flip)),
      gold('結果へ', back),
    ])
  }
  arena(
    all,
    title,
    () =>
      row([
        button('敵の編成', () => team(enemy.team)),
        button('味方の編成', () => team(own.team)),
        gold('決戦開始', () => play(frames, all, end)),
      ]),
    '<small class="hostile">' +
      (enemy.name || '相手') +
      'の作戦　' +
      (enemy.strategy || '先頭') +
      '</small><b>' +
      (own.name || '味方') +
      'の作戦　' +
      (own.strategy || '先頭') +
      '</b>',
    true,
  )
  nextTurn(frames, all, 1)
}
function finale() {
  const enemy = foe || finish(start(s.seed ^ 672340))
  duel(
    s,
    enemy,
    s.seed,
    () => {
      page(
        'bg4',
        () =>
          spacer +
          portrait(s.team[0].id) +
          stack([
            box(
              '<h2>旅の終幕</h2>育成 ' +
                s.wins +
                '勝　Lv.' +
                s.level +
                '<br>' +
                s.team
                  .map(
                    (u) =>
                      '<div class="journey">' +
                      u.name +
                      '<b>能力 ' +
                      u.skills.length +
                      '個</b><small>' +
                      (u.origin ? 'HP ' + u.origin.hp + ' → ' + u.hp : 'HP ' + u.hp) +
                      '</small></div>',
                  )
                  .join(''),
            ),
            row([button('編成', () => team(s.team)), button('共有', () => share(s))]),
            gold('もう一周', () => {
              lab = false
              begin(!!deadline)
            }),
            button('タイトル', home),
          ]),
      )
    },
    foe ? '過去の三傑' : '決戦 ・ CPU三傑',
  )
  if (!lab) save('solo', null)
}
let lastPoll = 0
store.roomKey ??= crypto.randomUUID()
function online() {
  modal(
    '対戦ルーム',
    stack([
      sub('2〜10人 ・ 一斉開始から20分間'),
      '<input id="name" maxlength="10" placeholder="名前"><label><input type="checkbox" id="share"> 伝説級能力の獲得を通知</label><h3>部屋を作る</h3>',
      row([
        button('トーナメント', () => connect('create')),
        button('総当たり', () => connect('create', true)),
      ]),
      '<hr><h3>部屋に入る</h3><input id="code" placeholder="8桁の部屋コード" maxlength="8">',
      row([gold('参加・復帰', () => connect('join')), button('観戦', () => connect('view'))]),
    ]),
  )
  $('#name').value = store.name || ''
  $('#code').value = store.code || ''
  $('#share').checked = store.share === 'yes'
}
async function connect(op, league = false) {
  store.name = $('#name').value
  store.share = $('#share').checked ? 'yes' : 'no'
  await sync(op, { league, code: $('#code').value.trim().toLowerCase(), name: store.name })
  cmd = []
  manual = []
  order = null
  store.code = room.code
  selection = []
  focus = s?.focus ?? 0
  render()
}
async function sync(op, extra = {}) {
  busy = true
  try {
    const res = await fetch('/room', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ op, key: store.roomKey, code: room?.code, ...extra }),
      signal: AbortSignal.timeout(12000),
    })
    let data = await res.json()
    if (data.error) throw Error(data.error)
    clockOffset = data.now - Date.now()
    if (data.news && room?.news !== data.news) toast(data.news)
    room = data
    s = data.s
    deadline = data.end
  } finally {
    busy = false
    lastPoll = Date.now()
  }
}
async function leave() {
  await sync('leave')
  home()
}
function lobby() {
  let { code, me, result, people, end, league } = room
  if (result) {
    deadline = 0
    page('bg4', () =>
      stack([
        '<header><h2>決戦の記録</h2></header>',
        box(
          '優勝　' +
            people[result.champ].name +
            '<hr>' +
            people.map((p, i) => p.name + ' ' + result.score[i] + '勝').join('　'),
        ),
        ...result.matches.map(({ a, b, seed }, i) =>
          button('第' + (i + 1) + '戦　' + people[a].name + ' vs ' + people[b].name, () =>
            duel(people[a], people[b], seed, lobby, '決戦 ・ ' + (i + 1), b === me),
          ),
        ),
        me === 0
          ? gold('再び募る', async () => {
              await sync('reset')
              render()
            })
          : '',
        button('タイトル', home),
      ]),
    )
    return
  }
  page(
    'bg1',
    () =>
      spacer +
      stack([
        box(
          '<h2>部屋　' +
            code +
            '</h2>' +
            sub(
              (league ? '総当たり' : 'トーナメント') +
                '　' +
                people.length +
                ' / 10　<span id="clock"></span>',
            ) +
            '<hr>' +
            people
              .map(
                (p, i) =>
                  '<p>' +
                  (i === me ? '自分 ・ ' : '') +
                  p.name +
                  (end ? (p.ready ? '　準備完了' : '　育成中') : ''),
              )
              .join('') +
            '<p>' +
            (room.news || '') +
            '</p>',
        ),
        !end && me === 0
          ? gold(
              '全員で開始',
              async () => {
                await sync('start')
                render()
              },
              people.length < 2,
            )
          : sub(end ? '全員の育成完了を待っています' : '主催者の開始を待っています'),
        s
          ? row([
              button('編成', () => team(s.team)),
              button('模擬戦', () => {
                lastPoll = Infinity
                duel(
                  s,
                  finish(start(seed())),
                  seed(),
                  () => {
                    lastPoll = 0
                    lobby()
                  },
                  '模擬戦',
                )
              }),
            ])
          : '',
        button('退出', leave),
      ]),
  )
}
setInterval(async () => {
  let remain = Math.ceil((deadline - Date.now() - (room ? clockOffset : 0)) / 1000)
  if (deadline && $('#clock'))
    $('#clock').textContent =
      Math.floor(Math.max(0, remain) / 60) + ':' + String(Math.max(0, remain) % 60).padStart(2, '0')
  if (playing || busy || (dlg.open && room?.result)) return
  try {
    if (
      room &&
      !room.result &&
      ((deadline && remain <= 0) || ((!s || s.phase === 'done') && Date.now() - lastPoll > 3500 && !dlg.open))
    ) {
      await sync('view')
      render()
    } else if (!room && s && deadline && remain <= 0 && s.phase !== 'done') {
      finish(s)
      render()
    }
  } catch (e) {
    toast(e.message)
  }
}, 500)
function startMeter() {
  if ($('#meterView')) return
  let el = document.createElement('output'),
    last = performance.now(),
    count = 0
  el.id = 'meterView'
  document.body.append(el)
  function tick(now) {
    if (!lab) {
      el.remove()
      return
    }
    count++
    if (now - last > 1000) {
      el.textContent =
        Math.round((1000 * count) / (now - last)) +
        ' fps ' +
        (performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) + ' MB' : '')
      last = now
      count = 0
    }
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}
function laboratory() {
  const option = (xs) => xs.map((v) => '<option value="' + v + '">' + v + '</option>').join('')
  modal(
    '開発ラボ',
    stack([
      sub('ローカル検証専用 ・ 履歴には保存されません'),
      'シード<input id="seed" type="number" value="42">場面<input id="scene" type="number" min="1" max="35" value="1">',
      '<label><input type="checkbox" id="meter"> 性能を表示</label>味方',
      ...Array.from(
        { length: 3 },
        (_, i) => '<select id="hero' + i + '">' + option(Object.keys(units)) + '</select>',
      ),
      '敵',
      ...Array.from(
        { length: 3 },
        (_, i) => '<select id="enemy' + i + '">' + option(Object.keys(units)) + '</select>',
      ),
      '抽選・イベント・能力・進化',
      '<select id="pool">' +
        option(Object.keys(pools)) +
        '</select><select id="event">' +
        option(Object.keys(events)) +
        '</select><select id="ability">' +
        option(Object.keys(abilities)) +
        '</select><select id="form">' +
        option(forms.map((f) => f[0])) +
        '</select>',
      ...['場面', 'イベント', '能力・覚醒', '模擬戦', '自動育成', 'ガチャ再現', 'カットイン'].map((v, i) =>
        button(v, () => {
          lab = true
          cmd = []
          manual = []
          order = null
          room = foe = null
          deadline = focus = 0
          let id = Number($('#seed').value)
          s = start(id)
          s.team = [0, 1, 2].map((n) => unit($('#hero' + n).value))
          s.team[0].skills.push($('#ability').value)
          s.i = Math.max(1, Math.min(35, Math.floor(Number($('#scene').value) || 1))) - 2
          scene(s, random(id))
          if (i === 1) {
            s.event = $('#event').value
            s.phase = 'event'
          }
          if (i === 2) {
            let f = forms.find((x) => x[0] === $('#form').value)
            s.phase = 'awake'
            s.flags = { ...f[3] }
            act(s, { n: f[0], f: 0 })
          }
          if (i === 3) {
            s.i = 0
            scene(s, random(id))
          }
          if (i === 4) s = finish(start(id))
          if (i === 5) {
            s.reward = roll($('#pool').value, random(id))
            s.note = $('#pool').value + ' ・ 固定シード ' + id
            s.phase = 'result'
          }
          if (i === 6) {
            s.phase = 'result'
            s.reward = '真覚醒'
            s.note = 'カットイン検証'
          }
          if (i === 3) s.foes = [0, 1, 2].map((n) => unit($('#enemy' + n).value))
          if ($('#meter').checked) startMeter()
          render()
        }),
      ),
    ]),
  )
}
home()
