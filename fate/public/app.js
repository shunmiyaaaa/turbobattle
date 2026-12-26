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
import { model } from './visual.js'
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
  $('#sound').innerHTML = '<button aria-label="音楽切替">' + (muted ? '♪ ×' : '♪') + '</button>'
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
let actions = [],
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
    '<div class="bar"><h3>' + name + '</h3>' + button('閉じる', () => dlg.close(), 'small') + '</div>',
    t,
  ])
  dlg.showModal()
  dlg.scrollTop = 0
}
function page(bg, t) {
  clearShow()
  dlg.close()
  actions = []
  $('#sky').style.backgroundImage = 'url(art/' + bg + '.webp)'
  root.innerHTML = t()
  root.scrollTop = 0
}
document.onclick = async (e) => {
  const b = e.target.closest('button[data-do]')
  if (!b || busy) return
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
    '<h3>' +
      u.name +
      ' ・ ' +
      u.element +
      '</h3>' +
      sub((u.forms || []).join(' / ')) +
      '<p>' +
      Object.entries(stats)
        .map(([k, v]) => v + u[k])
        .join('　') +
      '</p>特技 ' +
      u.move +
      '　魔法 ' +
      u.spell +
      '<hr>' +
      u.skills.map(skill).join('<hr>'),
  )
const team = (list) => modal('三傑の記録', stack(list.map(describe)))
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
      '<div class="title"><h1>運命の三傑</h1><div class="crest">✦　TRINITY OF FATE　✦</div>' +
      stack([
        gold('ひとりで遊ぶ', solo),
        button(
          '✦　激熱演出を体験　✦',
          () =>
            reveal({ id: 'lrFelica', name: 'フェリカ', rank: 'EX', reward: '竜神化', demo: true }, fx, duck),
          'sample',
        ),
        sub('右上の ♪ で音をオンにできます'),
        button('対戦ルーム', online),
        row([button('旅の記録', book), button('遊び方', guide)]),
      ]) +
      '</div>',
  )
}
function guide() {
  modal(
    '遊び方',
    stack([
      '<p>七体の候補から三体を選び、全五章、35場面の旅へ。最後に育てた三傑で決戦に挑みます。</p>',
      box(
        '下の顔ぶれから育成する一体を選んでから、行動を決めましょう。旅先での選択や討伐の記憶が、後の出会いや覚醒に影響します。',
      ),
      box(
        '火は風に、風は水に、水は火に有利。光と闇は互いに弱点です。特技と魔法は一度使うと次のターンは休み。戦闘後は全回復。敗北でも旅は続きます。',
      ),
      box(
        '20分モードは時間切れで残りの選択を自動決定。対戦ルームは全員が同時に育成を開始し、編成が揃うと決戦を公開します。',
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
            render()
          })
        : '',
      sub('新しい旅を始めると、途中の記録は置き換わります。'),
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
      button('編成・能力', () => team(s.team)),
      button('これまでの選択', () => modal('旅の足跡', s.log.map(box).join(''))),
      room ? button('部屋を退出', leave) : button('タイトルに戻る', home),
      lab ? button('開発ラボ', laboratory) : '',
    ]),
  )
}
const head = () =>
  '<header>' +
  button('手帳', menu, 'small') +
  '<b>' +
  (s.i < 0 ? '初期召喚' : '第' + (chapter(s) + 1) + '章　' + chapters[chapter(s)]) +
  '</b>' +
  sub('<span id="clock">' + (deadline ? '…' : Math.max(0, s.i + 1) + ' / 35') + '</span>') +
  '</header><progress value="' +
  (s.i + 1) +
  '" max="35"></progress>'
const lineup = () =>
  '<div class="lineup">' +
  s.team
    .map((u, i) =>
      button(
        (i === focus ? '✦ ' : '') + u.name + '<br>' + sub(u.element + '　HP ' + u.hp),
        () => {
          if (i === focus) team([u])
          else {
            focus = i
            render()
          }
        },
        focus === i ? 'on' : '',
      ),
    )
    .join('') +
  '</div>'
function pick() {
  return stack([
    '<h2>旅立つ三傑を選べ　' + selection.length + ' / 3</h2>',
    sub('もう一度タップで選択解除。低レアでも覚醒で逆転できます。'),
    '<div class="grid">' +
      s.candidates
        .map((id) => {
          let u = units[id],
            i = selection.indexOf(id)
          return button(
            art(id) + u.name + '<br>' + sub(u.element + ' ・ ' + u.skills[0]),
            () => {
              if (i >= 0) selection.splice(i, 1)
              else if (selection.length < 3) selection.push(id)
              else return team([u])
              render()
            },
            i < 0 ? 'card' : 'card on selected',
          ).replace('data-do', 'data-index="' + (i + 1) + '" data-do')
        })
        .join('') +
      '</div>',
    selection.length ? box(skill(units[selection.at(-1)].skills[0])) : '',
    gold('旅立つ', () => step(selection), selection.length !== 3),
  ])
}
async function step(n, extra = {}) {
  const debut = s.phase === 'pick'
  const a = { n, f: focus, ...extra }
  if (room)
    try {
      await sync('act', { action: a, step: s.step, share: store.share === 'yes' })
    } catch (e) {
      await sync('view')
      toast('再接続しました。現在の進行を確認してください。')
    }
  else act(s, a)
  cmd = []
  manual = []
  order = null
  render()
  if (debut && s?.i === 0) entrance(s.team, fx)
}
function render() {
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
      draw: 'mystery',
      event: s.flags.curse > 1 ? 'dark' : 'event',
    }[p] || 'event',
  )
  page('bg' + Math.max(0, chapter(s)), () => {
    let top = head()
    if (p === 'pick') return top + pick()
    top +=
      '<div class="bar">' +
      sub('Lv.' + s.level + '　薬 ' + s.med + '　' + s.gold + ' G') +
      sub('育成対象　' + u.name) +
      '</div>'
    if (p === 'event' || p === 'talk') {
      let [name, id, line, options] =
        p === 'talk'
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
      return (
        top +
        portrait(id) +
        stack([
          box('<h3>' + name + '</h3><p>' + line + '</p>'),
          ...options.map(([label, _, fx], i) =>
            button(label + (!payable(s, fx) ? '（不足）' : ''), () => step(i), '', !payable(s, fx)),
          ),
        ]) +
        lineup()
      )
    }
    if (p === 'result') {
      const a = abilities[s.reward]
      return (
        top +
        portrait(u.id) +
        (s.reward ? '<div class="halo"></div>' : '') +
        stack([
          box(
            '<div class="center">' +
              (s.reward
                ? '<h2 class="reward">' +
                  (a ? a.rank + '　' : '') +
                  s.reward +
                  '</h2>' +
                  (a ? sub(a.desc) : '') +
                  '<hr>'
                : '') +
              '<p>' +
              s.note +
              '</p></div>',
          ),
          gold('次へ', () => step()),
        ])
      )
    }
    if (p === 'draw')
      return (
        top +
        portrait(u.id) +
        stack([
          box('<h3>星詠みの祭壇</h3>誰に力を授けますか？　重複すると全能力が12%上がります。'),
          gold('通常召喚 ・ 無料', () => step('通常')),
          row(['攻撃', '防御', '魔法'].map((v) => button(v + ' 80G', () => step(v), '', s.gold < 80))),
          button('追加能力を全て捨てて再抽選 180G', () => step('運命逆転'), '', s.gold < 180),
        ]) +
        lineup()
      )
    if (p === 'awake')
      return (
        top +
        portrait(u.id) +
        stack([
          box('<h3>覚醒の刻</h3>' + u.name + 'の歩む道を選ぶ'),
          ...allowed({ ...s, focus }).map(([n, k]) => button(n + '　' + sub(k), () => step(n))),
          button('修行 ・ 全員 +6%', () => step('修行')),
        ]) +
        lineup()
      )
    order ??= [0, 1, 2]
    return (
      top +
      portrait(s.team[order[0]].id) +
      stack([
        box('<h3>最終決戦</h3>タップした仲間が先頭に立ちます。作戦を選ぶと編成が確定します。'),
        row(
          order.map((i) =>
            button(s.team[i].name, () => {
              order = [i, ...order.filter((j) => j !== i)]
              render()
            }),
          ),
        ),
        ...strategies.map((n) => gold('作戦 ・ ' + n, () => step(n, { order }))),
      ])
    )
  })
  if (p === 'result' && s.reward) {
    const rank = abilities[s.reward]?.rank || (s.reward === '修行' ? 'R' : '覚醒')
    reveal({ id: u.id, name: u.name, rank, reward: s.reward, variant: s.step + focus + s.i }, fx, duck)
  }
}
const bar = (u, i) =>
  '<div class="fighter" id="a' +
  i +
  '">' +
  art(u.id) +
  u.element +
  ' ' +
  u.name +
  '<i><em style="width:100%"></em></i><span>' +
  u.hp +
  '</span></div>'
function arena(l, r, title, controls) {
  page(
    'bg' + (s ? Math.max(0, chapter(s)) : 4),
    () =>
      '<header><h2>' +
      title +
      '</h2>' +
      sub('<span id="clock"></span>') +
      '</header><div class="field"><div class="row foes">' +
      r.map((u, i) => bar(u, i + 3)).join('') +
      '</div><div class="center">✦　VS　✦</div><div class="row">' +
      l.map(bar).join('') +
      '</div></div><div class="box log">火 › 風 › 水 › 火　　光 ⇄ 闇</div><div id="controls">' +
      controls() +
      '</div>',
  )
}
function frame(f, t) {
  f.hp.forEach((hp, i) => {
    let el = $('#a' + i)
    el.querySelector('span').textContent = hp
    el.querySelector('em').style.width = Math.min(100, (hp / t[i].hp) * 100) + '%'
    el.className =
      'fighter' + (hp <= 0 ? ' dead' : '') + (f.actor === i ? ' attack' : f.target === i ? ' hurt' : '')
  })
  const actor = t[f.actor],
    victim = t[f.target]
  $('#a' + f.actor).style.setProperty(
    '--spark',
    { 火: '#ff834d', 水: '#71dbff', 風: '#82ffbf', 光: '#ffe693', 闇: '#cc93ff' }[actor.element],
  )
  $('.log').innerHTML =
    sub(f.turn + 'T　' + actor.name + (actor === victim ? '' : '　›　' + victim.name)) + '<br>' + f.text
  if (/復活|蘇生|不死鳥/.test(f.text)) $('#a' + f.target).classList.add('revive')
}
let playback
function play(frames, t, end) {
  playing = true
  let i = 0,
    cuts = 0,
    delay =
      s?.phase === 'battle' && s.type === 'battle' && !cmd.length
        ? Math.max(400, Math.min(760, Math.max(10000 / frames.length, Math.min(570, 25000 / frames.length))))
        : 570
  const stop = () => {
    clearTimeout(playback)
    clearShow()
    if (frames.length) frame(frames.at(-1), t)
    playing = false
    end()
  }
  $('#controls').innerHTML = row([button('高速', () => (delay = 125)), button('スキップ', stop)])
  function tick() {
    if (i === frames.length) return stop()
    const f = frames[i++]
    frame(f, t)
    const cut = combatEffect(f, t, fx, delay > 150 && cuts < 2)
    if (cut) cuts++
    else fx('hit')
    playback = setTimeout(tick, cut ? 810 : delay)
  }
  tick()
}
function battle() {
  music(s.type === 'boss' ? 'boss' : 'battle')
  const all = s.team.concat(s.foes)
  const run = (one = false) => {
    let b = simulate(s, cmd)
    let fs = b.frames.filter((f) => f.turn >= cmd.length + (one ? 0 : 1) && (!one || f.turn === cmd.length))
    play(fs, all, () =>
      one && b.turns > cmd.length
        ? battle()
        : step(cmd).catch((e) => {
            toast(e.message)
            battle()
          }),
    )
  }
  let last = cmd.length
    ? simulate(s, cmd)
        .frames.filter((f) => f.turn <= cmd.length)
        .at(-1)
    : null
  function choose() {
    while (manual.length < 3 && last?.hp[manual.length] === 0) manual.push('おまかせ')
    if (manual.length === 3) {
      cmd.push(manual)
      manual = []
      return run(true)
    }
    let u = s.team[manual.length]
    $('#controls').innerHTML = stack([
      sub(u.name + ' の行動　特技・魔法は連続使用不可'),
      row(
        ['攻撃', '特技', '魔法', '防御', 'おまかせ'].map((c) =>
          button(
            c,
            () => {
              manual.push(c)
              choose()
            },
            'small',
          ),
        ),
      ),
      sub('特技 ' + u.move + '　魔法 ' + u.spell),
    ])
  }
  arena(
    s.team,
    s.foes,
    { boss: '章の守護者', special: '異形との遭遇', duel: '因縁の対決', battle: '遭遇戦' }[s.type],
    () =>
      stack([
        row([button('コマンド', choose), gold('オート', () => run())]),
        s.type === 'special' && !s.negotiated && !cmd.length ? button('交渉する', () => step('talk')) : '',
      ]),
  )
  if (!last && s.type === 'boss') $('.field').classList.add('arrival')
  if (last) frame(last, all)
  else if (s.note) $('.log').textContent = s.note
}
function duel(a, b, id, back, title = '最終決戦', flip = false) {
  music('final')
  let result = fight(a.team, b.team, random(id), [], a.strategy, b.strategy)
  let victory = flip ? !result.win : result.win
  const end = () => {
    music(victory ? 'win' : 'lose')
    $('#controls').innerHTML = stack([
      '<h2 class="center reward">' +
        (room?.result ? (result.win ? a : b).name + ' 勝利' : victory ? '勝利' : '敗北') +
        ' ・ ' +
        result.turns +
        'ターン</h2>',
      row([
        button('戦闘記録', () =>
          modal('戦闘記録', result.frames.map((f) => '<p>' + f.turn + 'T ' + f.text + '</p>').join('')),
        ),
        button(room?.result ? '再生' : '再戦', () =>
          duel(a, b, room?.result ? id : seed(), back, title, flip),
        ),
      ]),
      gold('結果へ', back),
    ])
  }
  arena(a.team, b.team, title, () =>
    stack([
      row([
        button('上段 ・ ' + (b.name || '相手'), () => team(b.team)),
        button('下段 ・ ' + (a.name || '味方'), () => team(a.team)),
      ]),
      gold('決戦開始', () => play(result.frames, a.team.concat(b.team), end)),
    ]),
  )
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
                s.team.map((u) => u.name).join('・'),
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
      '<input id="name" maxlength="10" placeholder="名前"><label><input type="checkbox" id="share"> 伝説級能力の獲得を通知</label>',
      row([
        button('トーナメント', () => connect('create')),
        button('総当たり', () => connect('create', true)),
      ]),
      '<input id="code" placeholder="8桁の部屋コード" maxlength="8">',
      row([button('参加・復帰', () => connect('join')), button('観戦', () => connect('view'))]),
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
  focus = 0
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
                  (i === me ? '✦ ' : '') +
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
