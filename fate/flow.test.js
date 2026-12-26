import { JSDOM } from 'jsdom'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
import { api } from './rooms.js'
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
const rooms = new Map()
globalThis.fetch = (path, opts) =>
  api(new Request('https://localhost' + path, opts), {
    read: (k) => rooms.get(k),
    write(k, data, rev) {
      rooms.set(k, { data, rev: rev + 1 })
      return true
    },
  })
await import('./public/app.js')
const buttons = () =>
  [
    ...document.querySelectorAll(document.querySelector('dialog').open ? 'dialog button' : '#stage button'),
  ].filter((b) => !b.disabled)
async function click(label) {
  let target = typeof label === 'string' ? buttons().find((b) => b.textContent.trim() === label) : label
  assert.ok(target, JSON.stringify([label, buttons().map((b) => b.textContent)]))
  await document.onclick({ target })
  assert.equal(document.querySelector('aside').textContent, '')
}
test('title → 35 scenes → CPU → record → create room → leave', async () => {
  await click('ひとりで遊ぶ')
  await click('時間制限なし')
  for (let i = 0; i < 3; i++) await click(document.querySelectorAll('.card')[i])
  await click('旅立つ')
  let manual = false
  for (let i = 0; i < 180; i++) {
    if (localStorage.solo === 'null') break
    const s = JSON.parse(localStorage.solo).s
    switch (s.phase) {
      case 'result':
        await click('次へ')
        break
      case 'battle':
        if (!manual) {
          await click('コマンド')
          for (let n = 0; n < 3; n++) await click('攻撃')
          manual = true
        } else await click('オート')
        await click('スキップ')
        break
      case 'event':
        await click(document.querySelector('.choice:not(:disabled)'))
        break
      case 'draw':
        await click('通常召喚無料')
        break
      case 'awake':
        await click('修行 ・ 全員 +6%')
        break
      case 'plan':
        await click('作戦 ・ 先頭')
        break
      default:
        assert.fail(s.phase)
    }
  }
  await click('決戦開始')
  await click('スキップ')
  await click('結果へ')
  await click('タイトル')
  assert.equal(JSON.parse(localStorage.runs).length, 1)
  await click('対戦ルーム')
  await click('総当たり')
  assert.equal(rooms.size, 1)
  await click('退出')
})
