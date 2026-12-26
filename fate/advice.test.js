import test from 'node:test'
import assert from 'node:assert/strict'
import { abilities } from './public/combat.js'
import { units } from './public/data.js'
import { advice } from './public/advice.js'

test('能力別のヒントは１行26文字以内、重複説明やマークアップなし', () => {
  const names = Object.keys(abilities)
  const defaults = new Set()
  for (const n of names) {
    defaults.add(advice({ skills: [n] }, n))
    for (const u of [...Object.values(units), ...names.map(m => ({ skills: [n,m] }))]) {
      const hint = advice(u,n)
      assert.ok(hint && hint.length <= 26 && !/[<>\n\r]/.test(hint), n + ' ' + hint)
      assert.notEqual(hint, abilities[n].desc)
    }
  }
  assert.equal(defaults.size, names.length)
  assert.equal(advice({}, '未登録'), '')
})

test('能力の取得順、連撃の優先順位、本人の属性を考慮する', () => {
  for (const skills of [['全体攻撃','吸血'],['二回攻撃','魔法追撃'],['死亡爆発','完全復活']]) {
    assert.equal(advice({skills},skills[0]), advice({skills},skills[1]))
  }
  assert.match(advice({skills:['二回攻撃','三回攻撃']}, '二回攻撃'), /増えない/)
  for (const [n,element] of Object.entries({流水陣:'水',暗黒陣:'闇',火炎陣:'火',光輝陣:'光',疾風陣:'風'}))
    assert.notEqual(advice({element},n), advice({},n))
})
