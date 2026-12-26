import { JSDOM } from 'jsdom'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
import { start, unit } from './public/game.js'
import { abilities } from './public/combat.js'
import { ranks } from './public/data.js'

// Start from an actual solo save at the first altar. All changes after this
// boundary go through the page's delegated click handler and storage.
const { window: w } = new JSDOM(readFileSync(new URL('./public/index.html', import.meta.url), 'utf8'), {
  url: 'https://localhost',
})
Object.assign(globalThis, {
  matchMedia: () => ({ matches: true, addEventListener() {} }),
  IntersectionObserver: class {
    observe() {}
    unobserve() {}
  },
  setInterval: () => 0,
})
for (const k of ['document', 'customElements', 'HTMLElement', 'localStorage', 'Audio']) globalThis[k] = w[k]
w.HTMLDialogElement.prototype.showModal = function () {
  this.open = true
}
w.HTMLDialogElement.prototype.close = function () {
  this.open = false
}
await import('./public/app.js')
const $ = (selector) => document.querySelector(selector)
const dialog = $('dialog')
const state = () => JSON.parse(localStorage.solo).s
function tap(target, detail = 1) {
  if (typeof target === 'string') {
    const label = target
    target = [...(dialog.open ? dialog : $('#stage')).querySelectorAll('button')].find(
      (b) => b.textContent.trim() === label || b.getAttribute('aria-label') === label,
    )
    assert.ok(target, 'Missing button ' + label)
  }
  assert.ok(target && !target.disabled)
  target.dispatchEvent(new w.MouseEvent('click', { bubbles: true, detail }))
  assert.equal($('aside').textContent, '')
}
function resume(gold) {
  $('.bypass')?.click()
  if (dialog.open) tap('閉じる')
  if ($('.hud')) {
    tap('旅の手帳')
    tap('タイトルに戻る')
  }
  const s = { ...start(19), gold, i: 3, phase: 'draw', team: [unit('heroFelica'), unit('am'), unit('linea')] }
  s.team[1].skills.push('鉄壁', '俊足')
  localStorage.solo = JSON.stringify({ s, deadline: 0, foe: null })
  tap('ひとりで遊ぶ')
  tap('続きから')
  assert.equal($('main').dataset.mode, 'draw')
  return s
}
function select(index) {
  tap(document.querySelectorAll('.lineup button')[index].querySelector('strong'))
  assert.equal($('.lineup [aria-pressed=true] strong').textContent, state().team[index].name)
  assert.equal($('.identity b').textContent, state().team[index].name)
}
function checkDraw(before, focus, price) {
  const after = state()
  assert.equal(after.phase, 'result')
  assert.equal(after.focus, focus)
  assert.equal(after.step, before.step + 1)
  assert.equal(after.gold, before.gold - price)
  assert.equal(dialog.open, false)
  assert.ok(abilities[after.reward])
  assert.ok(after.team[focus].skills.includes(after.reward))
  for (const i of [0, 1, 2]) if (i !== focus) assert.deepEqual(after.team[i], before.team[i])
  assert.match($('.gains h3').textContent, new RegExp(after.team[focus].name))
  if (price) assert.ok($('.diff').textContent.includes('−' + price + ' G'))
  $('.bypass')?.click()
  return after
}

test('Target changes update the face, name, details and recipient. Free draw works at zero gold', () => {
  const before = resume(0)
  select(2)
  assert.match($('.altar img').src, /linea\.webp$/)
  assert.match($('.lineup .on .avatar img').src, /face-linea\.webp$/)
  select(1)
  tap($('.identity'))
  assert.match(dialog.textContent, /魔力増幅/)
  assert.match(dialog.textContent, /俊足/)
  tap('閉じる')
  const button = $('.altar-dock .gold')
  tap(button)
  tap(button, 2)
  checkDraw(before, 1, 0)
})

test('Repeated target changes preserve the altar and duplicate free draws increase all five stats', () => {
  const before = resume(300)
  const dock = $('.altar-dock')
  for (const i of [1, 2, 1, 0]) {
    select(i)
    assert.equal($('.altar-dock'), dock)
    assert.equal(document.querySelectorAll('.lineup mark').length, 1)
    assert.match($('.altar img').src, new RegExp('/' + before.team[i].id + '\\.webp$'))
    tap($('.lineup .on .avatar'))
    assert.ok(dialog.textContent.includes(before.team[i].skills[0]))
    tap('閉じる')
  }
  // Seed 19 at step one rolls 連携, already intrinsic to 勇者フェリカ.
  tap($('.free'))
  const after = checkDraw(before, 0, 0)
  assert.equal(after.reward, '連携')
  assert.deepEqual(after.team[0].skills, before.team[0].skills)
  for (const stat of ['hp', 'atk', 'def', 'mag', 'spd']) {
    assert.equal(after.team[0][stat], Math.round(before.team[0][stat] * 1.12))
  }
  assert.equal($('.wallet .money').textContent, '300 G')
  assert.equal(document.querySelectorAll('.diff span').length, 5)
})

for (const name of ['攻撃', '防御', '魔法'])
  test(name + ' draw previews costs, permits cancellation and charges exactly 80 G', () => {
    const before = resume(80)
    select(1)
    const open = [...document.querySelectorAll('.schools button')].find((b) => b.textContent.includes(name))
    tap(open)
    assert.equal(dialog.open, true)
    assert.equal($('.recipient h3').textContent, 'アム')
    assert.match($('.samples').textContent, /出現する能力/)
    assert.deepEqual(
      [...dialog.querySelectorAll('.money')].map((x) => x.textContent),
      ['80 G', '0 G'],
    )
    tap('やめる')
    assert.equal(dialog.open, false)
    assert.deepEqual(state(), before)
    tap(open)
    const confirm = $('dialog .gold')
    tap(confirm, 2) // rapid second tap on the newly opened confirmation
    assert.equal(dialog.open, true)
    assert.deepEqual(state(), before)
    tap(confirm)
    const after = checkDraw(before, 1, 80)
    assert.equal(abilities[after.reward].type, name)
    assert.deepEqual(after.team[1].skills.slice(0, -1), before.team[1].skills)
  })

test('Reroll preview names the recipient, separates intrinsic and lost skills, and costs 180 G once', () => {
  const before = resume(180)
  select(1)
  tap($('.reroll'))
  assert.equal($('.recipient h3').textContent, 'アム')
  assert.match(dialog.textContent, /固有能力「魔力増幅」/)
  assert.match($('.losses').textContent, /失う能力（2）/)
  assert.equal($('.losses p').textContent, '鉄壁、俊足')
  assert.doesNotMatch($('.losses').textContent, /魔力増幅/)
  const cancelled = $('dialog .danger')
  tap('やめる')
  // A queued click on a hidden dialog must never spend the player's gold.
  tap(cancelled)
  assert.deepEqual(state(), before)
  select(2)
  tap($('.reroll'))
  assert.equal($('.recipient h3').textContent, 'リネア')
  assert.equal($('.losses p').textContent, 'なし')
  tap('やめる')
  select(1)
  tap($('.reroll'))
  const pay = $('dialog .danger')
  tap(pay)
  const after = checkDraw(before, 1, 180)
  assert.deepEqual(after.team[1].skills, ['魔力増幅', after.reward])
  assert.ok(ranks.indexOf(abilities[after.reward].rank) >= ranks.indexOf('SR'))
  assert.match($('.diff').textContent, /鉄壁、俊足/)
  tap(pay, 2)
  assert.deepEqual(state(), after)
})

test('Insufficient funds show the exact shortfall and disable purchases without deleting skills', () => {
  for (const [balance, selector, confirm] of [
    [79, '.schools button', '.gold'],
    [179, '.reroll', '.danger'],
  ]) {
    const before = resume(balance)
    select(1)
    assert.match($('.shortfall').textContent, /あと 1 G/)
    tap($(selector))
    assert.match($('dialog .error').textContent, /1 G 不足/)
    const pay = dialog.querySelector(confirm)
    assert.equal(pay.disabled, true)
    pay.click()
    assert.equal(dialog.open, true)
    tap('やめる')
    assert.deepEqual(state(), before)
  }
})
