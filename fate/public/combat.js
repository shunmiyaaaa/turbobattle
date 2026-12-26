// One source of truth for the codex, rewards and battle rules.
export const abilities = Object.create(null)
function pool(type, rows) {
  for (const [name, rank, desc] of rows) {
    if (abilities[name]) throw Error('重複能力 ' + name)
    abilities[name] = { rank, desc, type }
  }
}
pool('攻撃', [
  ['強打', 'N', '物理威力が20%上昇。'],
  ['毒刃', 'R', '35%で毒。次の2ターン、最大HPの8%を奪う。'],
  ['吸血', 'R', '与えたダメージの25%を吸収。'],
  ['二回攻撃', 'SR', '攻撃の後、威力65%で追撃。'],
  ['全体攻撃', 'SSR', '敵全員に攻撃。2体目以降の威力は60%。'],
  ['竜殺し', 'SSR', '竜やドラゴンには威力3倍。他の相手にも10%増。'],
  ['三回攻撃', 'UR', '攻撃の後、威力65%で2回追撃。'],
  ['防御無視', 'UR', '防御力と防御コマンドを無視。'],
  ['先駆け', 'N', '先頭に立つと攻撃威力が25%増。'],
  ['背水の陣', 'SR', 'HPが減るほど威力が上昇。最大で3倍。'],
  ['追い打ち', 'N', 'HPが3割以下の相手に威力50%増。'],
  ['速攻', 'R', '素早さが上回る敵に威力30%増。'],
  ['鎧砕き', 'SR', '物理攻撃で相手の防御力を20%削る。3回まで。'],
  ['処刑人', 'SSR', '攻撃で敵のHPが15%以下になると即座に仕留める。'],
  ['毒爆破', 'R', '毒の敵に威力2倍。毒を消費する。'],
  ['会心率50%', 'SR', '攻撃の半分が会心の一撃になる。'],
  ['必中', 'N', '相手の回避を封じる。'],
  ['鋼の拳', 'R', '物理攻撃に自身の防御力の半分を加算。'],
  ['巨人狩り', 'R', '最大HPが自分の1.25倍以上の敵に威力60%増。'],
  ['魔狩り', 'R', '魔力が攻撃力を上回る敵に威力40%増。'],
  ['剣の舞', 'SR', '特技後の通常攻撃・魔法の威力が2倍。'],
  ['捨て身', 'SSR', '威力70%増。自分の受けるダメージも30%増。'],
  ['復讐', 'SR', '最後に自分を攻撃した相手を狙い、威力50%増。'],
  ['再行動', 'UR', '撃破すると即座に再行動。1ターン1回。'],
  ['闘志', 'R', '攻撃が命中するたび攻防と素早さが10%上昇。'],
  ['初撃五倍', 'LR', '最初の一撃の威力が5倍。'],
  ['地裂斬', 'EX', '特技で敵の最大HPの35%を追加で削る。'],
])
pool('防御', [
  ['鉄壁', 'N', '受けるダメージが15%減少。'],
  ['反撃', 'R', '被弾時35%で攻撃力の70%のダメージを返す。'],
  ['再生', 'SR', '毎ターン、最大HPの10%を回復。'],
  ['身代わり', 'SR', 'ターンに一度、瀕死の仲間をかばい、ダメージ半減。'],
  ['絶対領域', 'UR', '最初の2回の被弾を無効化。'],
  ['不死鳥', 'LR', '倒れるとHP半分で復活し、攻防が30%上昇。戦闘中2回まで。'],
  ['不屈', 'SR', '一度だけ致死ダメージをHP1で耐える。'],
  ['被ダメージ半減', 'UR', '攻撃のダメージを半減。'],
  ['幻影', 'SSR', '25%の確率で敵の一撃を無効化。'],
  ['完全復活', 'UR', '一度だけ倒れた瞬間にHP満タンで復活。'],
  ['鍛錬', 'SR', '攻撃を受けるたび防御力が20%上昇。5回まで。'],
  ['回避術', 'R', '回避率が15ポイント上昇。'],
  ['対魔障壁', 'R', '魔法によるダメージを35%減らす。'],
  ['茨の鎧', 'SR', '物理攻撃で受けた実ダメージの40%を返す。'],
  ['深呼吸', 'N', '防御コマンドで最大HPの30%を回復。'],
  ['死守', 'R', 'HPが半分以下の時、攻撃のダメージを30%軽減。'],
  ['守りの旗', 'SR', '生存中、他の仲間が受けるダメージを20%軽減。'],
  ['風の盾', 'N', 'まだ行動していない時、攻撃のダメージを25%軽減。'],
  ['毒消し', 'N', '毒を防ぎ、代わりにHPを10%回復。'],
  ['盾の極意', 'R', '防御中に受けた攻撃に必ず反撃。'],
  ['頑健', 'N', '行動封印と毒を受けない。'],
  ['威嚇', 'R', '自分を狙った相手の攻撃力をその後20%下げる。重複しない。'],
  ['凍てつく鎧', 'SR', '最初に攻撃してきた相手の次の行動を封じる。'],
  ['月の加護', 'SSR', '偶数ターンの初被弾を無効化。'],
  ['守護神', 'EX', '毎ターン、最初の一撃を無効にして全員のHPを12%回復。'],
])
pool('魔法', [
  ['魔力増幅', 'N', '魔法威力が25%上昇。'],
  ['雷撃', 'SR', '魔法が命中すると25%で相手の次の行動を封じる。'],
  ['蘇生', 'SSR', '行動前に戦闘不能の仲間をHP半分で復活。戦闘中1回。'],
  ['魔法反射', 'SSR', '最初に受ける魔法を無効にして跳ね返す。'],
  ['星降り', 'LR', '毎ターン開始時、生きた敵にランダムな魔法を1発放つ。'],
  ['魔法追撃', 'SSR', '物理攻撃が命中すると魔力の50%で追加ダメージ。'],
  ['神癒', 'UR', '行動前に最も消耗した味方のHPを魔力の80%回復。'],
  ['吸魔', 'R', '魔法が命中すると相手の魔力を10%吸収。最大3回。'],
  ['流水陣', 'R', '味方に水属性がいると魔法命中時に全員のHPを5%回復。'],
  ['火炎陣', 'N', '味方に火属性がいると魔法の会心率が20ポイント上昇。'],
  ['光輝陣', 'N', '味方に光属性がいると魔法命中時に味方の毒を消す。'],
  ['暗黒陣', 'R', '味方に闇属性がいると魔法が敵の回復を次のターンまで封じる。'],
  ['疾風陣', 'R', '味方に風属性がいると魔法に素早さの半分を加算。'],
  ['拘束術', 'SR', '最初の魔法で相手の次の行動を封じる。'],
  ['沈黙', 'SR', '命中した魔法で相手の魔法コマンドを次のターンまで封じる。'],
  ['呪詛', 'SR', '最初に魔法を当てた敵の強化倍率を0.8倍に固定し直す。'],
  ['鈍化', 'N', '最初に魔法を当てた敵の素早さを半減する。'],
  ['聖水', 'N', '味方全員の受ける回復を30%増やす。'],
  ['虚無', 'UR', '魔法が絶対領域、幻影、魔法反射、守護神、月の加護を貫通。'],
  ['魔剣', 'SR', '特技の威力に魔力の70%を加算。'],
  ['彗星', 'EX', '3ターン目の開始時、敵全員に魔力の2倍の固定ダメージ。'],
  ['連続詠唱', 'SR', '魔法を毎ターン使える。'],
  ['転換術', 'R', '魔力が低くても攻撃力の90%を魔力として使える。'],
])
pool('特殊', [
  ['俊足', 'N', '素早さが40%上昇。'],
  ['連携', 'R', '仲間が先に攻撃していると威力35%増。'],
  ['神速', 'UR', '開戦と同時に通常攻撃。'],
  ['魔王の器', 'LR', '敵を倒すたび、攻防と素早さが40%上昇。'],
  ['捕食者', 'LR', '敵を倒すと能力を一つ吸収。戦闘中のみ。'],
  ['竜神化', 'EX', '2ターン目に竜化。攻防が倍になり、全体攻撃を得る。'],
  ['運命改変', 'EX', '一度だけ致命傷を取り消し、HPを全回復。'],
  ['限界突破', 'EX', '攻防と素早さが50%上昇。強化上限が3倍から6倍に。'],
  ['弔いの誓い', 'SR', '味方が倒れるたび、攻防と素早さが50%上昇。'],
  ['模倣', 'SSR', '開戦時、狙った相手の能力を一つコピー。'],
  ['封印', 'SSR', '開戦時、狙った敵の能力を一つ消す。'],
  ['死亡爆発', 'UR', '自分が倒れると最後の一撃を与えた敵に最大HPの80%のダメージ。'],
  ['蜘蛛の糸', 'R', '開戦時、狙った敵の最初の行動を封じる。'],
  ['時間停止', 'LR', '行動前に20%で敵全員の次の行動を封じる。戦闘中1回。'],
  ['戦闘進化', 'SSR', '3ターン目に敵の弱点属性に変化し、攻防と素早さが70%上昇。'],
  ['後方支援', 'N', '最後尾に立つと仲間の攻防と素早さが10%上昇。'],
  ['分析', 'R', '同じ敵に連続攻撃すると威力30%増。'],
  ['奇襲', 'R', '初ターンだけ素早さが3倍。'],
  ['逆境', 'R', '味方が敵より少ない時、威力50%増。'],
  ['真覚醒', 'UR', '初めてHPが半分以下で行動すると全回復し、会心率50%を得る。'],
  ['刹那', 'N', '一撃を回避すると素早さが30%増。3回まで。'],
  ['魂の絆', 'SR', '初めて仲間が倒れると自分のHP半分を分けて蘇生する。'],
  ['早業', 'R', '特技を毎ターン使える。'],
  ['同族共鳴', 'N', '味方に同じ属性の仲間がいると開戦時に攻防と素早さが25%増。'],
  ['虹の祝福', 'SR', '味方全員の属性が異なると開戦時に全員の攻防と素早さが20%増。'],
  ['弱点看破', 'SR', '弱点属性で攻撃した時、必ず会心。'],
  ['挑発', 'N', '先頭にいると相手の狙いを引きつける。'],
])

const beats = { 火: '風', 風: '水', 水: '火', 光: '闇', 闇: '光' }
const live = (x) => x.life > 0
const clamp = (v, max = 1) => Math.max(0, Math.min(max, v))
const minimum = (n) => Math.max(1, Math.round(n))
const hpRate = (x) => x.life / x.hp
const byHealth = (a, b) => a.life - b.life
const threat = (x) => Math.max(x.atk, x.mag) * x.power
const byThreat = (a, b) => threat(b) - threat(a)
const turnLimit = 12
const frameLimit = 180

// All mutable fields and skill copies live only within one replay.
export function fight(left, right, rng, commands = [], strategy = '先頭', otherStrategy = '先頭') {
  const all = [...left, ...right].map((u, i) => {
    const skills = new Set(u.skills)
    return {
      ...u,
      i,
      team: +(i >= 3),
      life: u.hp,
      skills,
      has: (k) => skills.has(k),
      power: skills.has('限界突破') ? 1.5 : 1,
      guard: false,
      used: {},
      cooldown: {},
      poison: 0,
      stun: false,
      immune: 0,
      attacks: 0,
      hits: 0,
      kills: 0,
      curse: 0,
      silence: 0,
      fear: false,
    }
  })
  const sides = [all.slice(0, 3), all.slice(3)]
  const plans = [strategy, otherStrategy]
  const friends = (x) => sides[x.team].filter(live)
  const foes = (x) => sides[1 - x.team].filter(live)
  const frames = []
  const chance = (p) => rng() < p
  const pick = (arr) => arr[Math.floor(rng() * arr.length)]
  let turn = 1
  // UI snapshots only. Reuse the already rolled initiative, never draw extra RNG for previews.
  let initiative = []
  // Collect successful effects at the point they run, including shields and allies.
  // Drained at the next existing log entry, so playback and RNG stay in sync.
  const pending = []
  function trigger(owner, name) {
    if (!pending.some((t) => t.i === owner.i && t.name === name)) pending.push({ i: owner.i, name })
  }
  const snapshot = () => ({
    triggers: pending.splice(0),
    initiative,
    states: all.map((x) => ({
      element: x.element,
      dragon: !!x.dragon,
      poison: x.poison,
      stun: x.stun,
      guard: x.guard,
      curseUntil: x.curse,
      silenceUntil: x.silence,
      fear: x.fear,
      waitSkill: x.cooldown['特技'] === turn + 1,
      waitMagic: x.cooldown['魔法'] === turn + 1 || x.silence > turn,
    })),
  })
  const ended = () => !sides[0].some(live) || !sides[1].some(live) || frames.length >= frameLimit - 1
  const log = (a, b, text) => {
    if (frames.length < frameLimit - 1)
      frames.push({ actor: a.i, target: b.i, hp: all.map((x) => x.life), text, turn, ...snapshot() })
  }
  const boost = (x, n) => {
    x.power = clamp(x.power + n, x.has('限界突破') ? 6 : 3)
  }
  const speed = (x) => x.spd * x.power * (x.has('俊足') ? 1.4 : 1) * (turn === 1 && x.has('奇襲') ? 3 : 1)
  const heal = (x, n) => {
    if (live(x) && x.curse >= turn) return
    const priest = sides[x.team].find((y) => live(y) && y.has('聖水'))
    if (priest && x.life < x.hp) trigger(priest, '聖水')
    const ratio = priest ? 1.3 : 1
    x.life = Math.min(x.hp, x.life + minimum(n * ratio))
  }
  function consume(x, k, limit = 1) {
    if (!x.has(k) || x.used[k] >= limit) return false
    x.used[k] = (x.used[k] || 0) + 1
    trigger(x, k)
    return true
  }
  function acquire(x, k) {
    x.skills.add(k)
    if (k === '限界突破') boost(x, 0.5)
  }
  function aim(x) {
    const pool = foes(x)
    const tank = pool.find((y) => y.has('挑発') && y.i % 3 === 0)
    if (tank) return tank
    const rival = pool.find((y) => y.i === x.rival)
    if (rival && x.has('復讐')) return rival
    if (plans[x.team] === '弱者狙い') pool.sort(byHealth)
    if (plans[x.team] === '強敵狙い') pool.sort(byThreat)
    return pool[0]
  }
  function bind(x, effects) {
    // Never chain crowd control on successive turns.
    if (x.immune >= turn || x.stun || x.has('頑健')) {
      if (x.has('頑健')) trigger(x, '頑健')
      return
    }
    x.stun = true
    x.immune = turn + 1
    effects.push('行動封印')
  }
  function damage(a, b, n, why, leech = 0, explosion = false) {
    if (!live(b)) return
    if (why === '反撃') trigger(a, a.guard && a.has('盾の極意') ? '盾の極意' : '反撃')
    if (['死亡爆発', '茨の鎧', '魔法追撃', '彗星'].includes(why)) trigger(a, why)
    if (why === '毒') trigger(a, '毒刃')
    const taken = Math.min(b.life, minimum(n))
    b.life -= taken
    if (live(a) && leech > 0) heal(a, taken * leech)
    log(a, b, why + '　−' + taken)
    if (live(b)) return
    if (consume(b, '不屈')) {
      b.life = 1
      return log(b, b, '不屈！ HP1で耐えた')
    }
    if (consume(b, '運命改変')) {
      b.life = b.hp
      log(b, b, '運命改変！ 全快')
      return
    }
    a.kills++
    for (const x of friends(b))
      if (x.has('弔いの誓い')) {
        boost(x, 0.5)
        trigger(x, '弔いの誓い')
        log(x, x, '弔いの誓い　全能力上昇')
      }
    if (a.has('魔王の器')) {
      boost(a, 0.4)
      trigger(a, '魔王の器')
      log(a, a, '魔王の器　全能力上昇')
    }
    if (a.has('捕食者')) {
      const skill = pick([...b.skills].filter((k) => !a.has(k)))
      if (skill) {
        acquire(a, skill)
        trigger(a, '捕食者')
        log(a, b, '捕食者　' + skill + 'を吸収')
      }
    }
    if (consume(b, '完全復活')) {
      b.life = b.hp
      log(b, b, '完全復活！')
    } else if (consume(b, '不死鳥', 2)) {
      heal(b, b.hp * 0.5)
      boost(b, 0.3)
      log(b, b, '不死鳥！ 復活・強化')
    } else {
      const donor = friends(b).find((x) => x.life >= 2 && consume(x, '魂の絆'))
      if (donor) {
        b.life = Math.min(b.hp, Math.floor(donor.life / 2))
        donor.life -= b.life
        log(donor, b, '魂の絆　命を分けて蘇生')
      }
    }
    // An explosion may not trigger a second explosion, even after revivals.
    if (!explosion && b.has('死亡爆発')) damage(b, a, b.hp * 0.8, '死亡爆発', 0, true)
  }

  // Follow-ups may cause damage, but never enqueue another full action.
  function hit(a, b, magic, ratio, title, skill = false) {
    const effects = [title]
    if (hpRate(b) < 0.4) {
      const shield = friends(b).find((x) => x !== b && x.has('身代わり') && x.protectedTurn !== turn)
      if (shield) {
        b = shield
        trigger(b, '身代わり')
        b.protectedTurn = turn
        effects.push('身代わり')
        ratio *= 0.5
      }
    }
    if (magic && a.has('虚無')) trigger(a, '虚無')
    if (!(magic && a.has('虚無'))) {
      if (consume(b, '絶対領域', 2)) return log(a, b, '絶対領域　無効')
      if (b.has('月の加護') && turn % 2 === 0 && b.lunar !== turn) {
        b.lunar = turn
        trigger(b, '月の加護')
        return log(a, b, '月の加護　無効')
      }
      if (b.has('幻影') && chance(0.25)) {
        trigger(b, '幻影')
        return log(a, b, '幻影　無効')
      }
      if (b.has('守護神') && b.barrier !== turn) {
        b.barrier = turn
        friends(b).forEach((y) => heal(y, y.hp * 0.12))
        trigger(b, '守護神')
        return log(b, b, '守護神　味方全員を回復')
      }
    }
    const dodge = clamp(0.04 + ((speed(b) - speed(a)) * 0.12) / (speed(a) + 1), 0.22) + (b.has('回避術') ? 0.15 : 0)
    if ((magic || skill) && !a.has('必中') && chance(dodge)) {
      if (b.has('回避術')) trigger(b, '回避術')
      if (consume(b, '刹那', 3)) b.spd *= 1.3
      return log(a, b, '回避！')
    }
    if ((magic || skill) && a.has('必中')) trigger(a, '必中')
    const multiply = (k, v) => {
      if (k === '会心') {
        if (weak && a.has('弱点看破')) trigger(a, '弱点看破')
        else {
          if (a.has('会心率50%')) trigger(a, '会心率50%')
          if (aura('火炎陣', '火')) trigger(a, '火炎陣')
        }
      } else if (k === '守りの旗')
        trigger(
          friends(b).find((y) => y !== b && y.has(k)),
          k,
        )
      else if (k === '半減') trigger(b, '被ダメージ半減')
      else if (k === '隙') trigger(b, '捨て身')
      else if (k === '背水' && v > 1) trigger(a, '背水の陣')
      else if (['対魔障壁', '死守', '風の盾', '鉄壁'].includes(k)) trigger(b, k)
      else if (a.has(k)) trigger(a, k)
      effects.push(k)
      ratio *= v
    }
    const weak = beats[a.element] === b.element
    if (weak) multiply('弱点', 1.5)
    else if (beats[b.element] === a.element) multiply('耐性', 0.75)
    const aura = (key, element) => magic && a.has(key) && friends(a).some((x) => x.element === element)
    const crit = (a.has('会心率50%') ? 0.5 : 0.09) + (aura('火炎陣', '火') ? 0.2 : 0)
    if ((weak && a.has('弱点看破')) || chance(crit)) multiply('会心', 1.65)
    if (a.has('強打') && !magic) multiply('強打', 1.2)
    if (a.has('魔力増幅') && magic) multiply('魔力増幅', 1.25)
    if (a.has('竜殺し'))
      multiply('竜殺し', b.dragon || /竜|龍|ドラゴン|dragon|wyvern|bahamut/i.test(b.name + b.id) ? 3 : 1.1)
    if (a.has('連携') && friends(a).some((x) => x !== a && x.acted === turn)) multiply('連携', 1.35)
    if (a.has('先駆け') && a.i % 3 === 0) multiply('先駆け', 1.25)
    if (a.has('背水の陣')) multiply('背水', 3 - 2 * hpRate(a))
    if (a.has('追い打ち') && hpRate(b) <= 0.3) multiply('追い打ち', 1.5)
    if (a.has('速攻') && speed(a) > speed(b)) multiply('速攻', 1.3)
    if (a.has('毒爆破') && b.poison) {
      multiply('毒爆破', 2)
      b.poison = 0
    }
    if (a.has('巨人狩り') && b.hp >= a.hp * 1.25) multiply('巨人狩り', 1.6)
    if (a.has('魔狩り') && b.mag > b.atk) multiply('魔狩り', 1.4)
    if (a.has('剣の舞') && !skill && a.dance) {
      multiply('剣の舞', 2)
      a.dance = false
    }
    if (a.has('捨て身')) multiply('捨て身', 1.7)
    if (b.has('捨て身')) multiply('隙', 1.3)
    if (a.has('復讐') && a.rival === b.i) multiply('復讐', 1.5)
    if (a.has('初撃五倍') && a.attacks === 1) multiply('初撃五倍', 5)
    if (a.has('分析') && a.previous === b.i) multiply('分析', 1.3)
    if (a.has('逆境') && friends(a).length < friends(b).length) multiply('逆境', 1.5)
    if (b.has('被ダメージ半減')) multiply('半減', 0.5)
    if (b.has('対魔障壁') && magic) multiply('対魔障壁', 0.65)
    if (b.has('死守') && hpRate(b) <= 0.5) multiply('死守', 0.7)
    if (b.has('風の盾') && b.acted !== turn) multiply('風の盾', 0.75)
    if (friends(b).some((x) => x !== b && x.has('守りの旗'))) multiply('守りの旗', 0.8)
    if (b.has('鉄壁')) multiply('鉄壁', 0.85)
    if (b.guard && !a.has('防御無視')) multiply('防御', 0.35)
    if (magic && a.has('転換術') && a.atk * 0.9 > a.mag) trigger(a, '転換術')
    if (skill && a.has('魔剣')) trigger(a, '魔剣')
    if (!magic && a.has('鋼の拳')) trigger(a, '鋼の拳')
    if (aura('疾風陣', '風')) trigger(a, '疾風陣')
    if (a.has('防御無視')) trigger(a, '防御無視')
    const mag = a.has('転換術') ? Math.max(a.atk * 0.9, a.mag) : a.mag
    let stat = magic ? mag : a.atk * (a.fear ? 0.8 : 1)
    if (skill && a.has('魔剣')) stat += a.mag * 0.7
    if (!magic && a.has('鋼の拳')) stat += a.def * 0.5
    if (aura('疾風陣', '風')) stat += a.spd * 0.5
    stat *= a.power
    const def = b.def * b.power * (magic ? 0.3 : 0.5)
    if (a.has('防御無視')) effects.push('貫通')
    const raw = a.has('防御無視') ? stat : Math.max(stat * 0.24, stat - def)
    let n = raw * ratio * (0.9 + rng() * 0.2)
    if (skill && a.has('地裂斬')) {
      n += b.hp * 0.35
      trigger(a, '地裂斬')
      effects.push('地裂斬')
    }
    if (magic && !a.has('虚無') && consume(b, '魔法反射')) return damage(b, a, n, '魔法反射')
    if (a.has('処刑人') && b.life > n && b.life - n <= b.hp * 0.15) {
      n = b.life
      trigger(a, '処刑人')
      effects.push('処刑人')
    }
    if (a.has('毒刃') && b.has('頑健')) trigger(b, '頑健')
    if (a.has('毒刃') && !b.has('頑健') && chance(0.35)) {
      trigger(a, '毒刃')
      if (b.has('毒消し')) {
        heal(b, b.hp * 0.1)
        trigger(b, '毒消し')
        effects.push('毒消し')
      } else {
        b.poison = 2
        b.source = a.i
        effects.push('毒')
      }
    }
    a.previous = b.i
    b.rival = a.i
    if (!magic && consume(a, '鎧砕き', 3)) {
      b.def *= 0.8
      effects.push('鎧砕き')
    }
    if (consume(b, '鍛錬', 5)) b.def *= 1.2
    if (b.has('威嚇')) {
      trigger(b, '威嚇')
      a.fear = true
    }
    if (consume(b, '凍てつく鎧')) {
      effects.push('凍てつく鎧')
      bind(a, effects)
    }
    if (magic) {
      if (consume(a, '拘束術')) bind(b, effects)
      else if (a.has('雷撃') && chance(0.25)) {
        trigger(a, '雷撃')
        bind(b, effects)
      }
      if (consume(a, '吸魔', 3)) {
        a.mag += b.mag * 0.1
        b.mag *= 0.9
        effects.push('吸魔')
      }
      if (aura('流水陣', '水') && friends(a).some((y) => y.life < y.hp && y.curse < turn)) trigger(a, '流水陣')
      if (aura('光輝陣', '光') && friends(a).some((y) => y.poison)) trigger(a, '光輝陣')
      if (aura('暗黒陣', '闇')) trigger(a, '暗黒陣')
      if (aura('流水陣', '水')) friends(a).forEach((y) => heal(y, 0.05 * y.hp))
      if (aura('光輝陣', '光'))
        friends(a).forEach((y) => {
          y.poison = 0
        })
      if (aura('暗黒陣', '闇')) {
        b.curse = turn + 1
        effects.push('回復封印')
      }
      if (a.has('沈黙')) {
        b.silence = turn + 1
        trigger(a, '沈黙')
        effects.push('沈黙')
      }
      if (consume(a, '呪詛')) {
        b.power = 0.8
        effects.push('呪詛')
      }
      if (consume(a, '鈍化')) {
        b.spd *= 0.5
        effects.push('鈍化')
      }
    }
    if (a.has('吸血')) {
      if (a.life < a.hp && a.curse < turn) trigger(a, '吸血')
      effects.push('吸血')
    }
    if (a.has('闘志') && a.power < (a.has('限界突破') ? 6 : 3)) trigger(a, '闘志')
    b.hits++
    const before = b.life
    damage(a, b, n, effects.join('・'), a.has('吸血') ? 0.25 : 0)
    if (a.has('闘志')) boost(a, 0.1)
    if (live(a) && !magic && b.has('茨の鎧')) damage(b, a, Math.min(before, minimum(n)) * 0.4, '茨の鎧')
    if (live(a) && live(b) && ((b.guard && b.has('盾の極意')) || (b.has('反撃') && chance(0.35))))
      damage(b, a, b.atk * b.power * 0.7, '反撃')
    if (live(a) && live(b) && !magic && a.has('魔法追撃')) damage(a, b, a.mag * a.power * 0.5, '魔法追撃')
  }
  function act(x, bonus = '') {
    if (ended() || !live(x)) return
    const kills = x.kills
    if (x.stun) {
      x.stun = false
      x.immune = turn + 1
      return log(x, x, '拘束されて動けない')
    }
    if (hpRate(x) <= 0.5 && consume(x, '真覚醒')) {
      x.life = x.hp
      x.skills.add('会心率50%')
      log(x, x, '真覚醒　会心率50%')
    }
    if (x.has('時間停止') && !x.used['時間停止'] && chance(0.2)) {
      consume(x, '時間停止')
      foes(x).forEach((y) => bind(y, []))
      log(x, x, '時間停止')
    }
    if (x.has('神癒')) {
      const ally = friends(x).sort((a, b) => hpRate(a) - hpRate(b))[0]
      if (ally.life < ally.hp && ally.curse < turn) {
        const before = ally.life
        heal(ally, x.mag * 0.8)
        trigger(x, '神癒')
        log(x, ally, '神癒　＋' + (ally.life - before))
      }
    }
    const fallen = sides[x.team].find((y) => !live(y))
    if (fallen && consume(x, '蘇生')) {
      heal(fallen, fallen.hp * 0.5)
      log(x, fallen, '蘇生！')
    }
    let command = bonus ? '攻撃' : x.team ? 'おまかせ' : commands[turn - 1]?.[x.i]
    if (!command || command === 'おまかせ') {
      const options = x.mag > x.atk ? ['魔法', '特技'] : ['特技', '魔法']
      command =
        options.find(
          (k) =>
            x.cooldown[k] !== turn &&
            (k !== '魔法' || x.silence < turn) &&
            (k === '魔法' ? x.mag : x.atk) >= 0.65 * Math.max(x.atk, x.mag),
        ) || '攻撃'
    }
    if (command === '防御') {
      const before = x.life
      if (x.has('深呼吸')) {
        heal(x, x.hp * 0.3)
        if (x.life > before) trigger(x, '深呼吸')
      }
      return log(x, x, '防御の構え' + (x.life > before ? '　深呼吸 ＋' + (x.life - before) : ''))
    }
    if (x.cooldown[command] === turn || (command === '魔法' && x.silence >= turn)) command = '攻撃'
    const magic = command === '魔法',
      skill = command === '特技'
    if ((magic && !x.has('連続詠唱')) || (skill && !x.has('早業'))) x.cooldown[command] = turn + 1
    if (magic && x.has('連続詠唱')) trigger(x, '連続詠唱')
    if (skill && x.has('早業')) trigger(x, '早業')
    if (bonus) trigger(x, bonus)
    if (skill) x.dance = true
    const title = bonus || (magic ? x.spell || '魔法' : skill ? x.move || '特技' : '攻撃')
    const first = aim(x)
    if (first.has('挑発') && first.i % 3 === 0) trigger(first, '挑発')
    const targets = x.has('全体攻撃') ? [first, ...foes(x).filter((y) => y !== first)] : [first]
    const repeat = x.has('三回攻撃') ? 3 : x.has('二回攻撃') ? 2 : 1
    x.acted = turn
    for (let i = 0; i < repeat; i++) {
      for (const target of targets) {
        if (!live(x) || ended()) return
        if (!live(target)) continue
        x.attacks++
        if (i) trigger(x, repeat === 3 ? '三回攻撃' : '二回攻撃')
        if (target !== first) trigger(x, '全体攻撃')
        const ratio = (magic ? 1.24 : skill ? 1.38 : 1) * (i ? 0.65 : 1) * (target === first ? 1 : 0.6)
        hit(x, target, magic, ratio, i ? '追撃' : target === first ? title : '全体攻撃', skill)
      }
    }
    if (x.kills > kills && x.has('再行動') && x.bonus !== turn && !ended() && live(x)) {
      x.bonus = turn
      act(x, '再行動')
    }
  }
  function ordered() {
    const order = all.filter(live).map((x) => [x, speed(x) * (0.9 + rng() * 0.2)])
    return order.sort((a, b) => b[1] - a[1]).map((pair) => pair[0])
  }
  // Resolve in randomised speed order to avoid left-side tie advantages.
  for (const x of ordered()) {
    for (const k of ['限界突破', '俊足', '奇襲']) if (x.has(k)) trigger(x, k)
    const enemy = aim(x)
    const own = friends(x)
    if (x.has('模倣')) {
      const skill = pick([...enemy.skills].filter((k) => !x.has(k)))
      if (skill) {
        acquire(x, skill)
        trigger(x, '模倣')
        log(x, enemy, '模倣　' + skill)
      }
    }
    if (x.has('封印') && enemy.skills.size) {
      const skill = pick([...enemy.skills])
      enemy.skills.delete(skill)
      if (skill === '限界突破') enemy.power -= 0.5
      trigger(x, '封印')
      log(x, enemy, '封印　' + skill)
    }
    if (x.has('蜘蛛の糸')) {
      bind(enemy, [])
      trigger(x, '蜘蛛の糸')
      log(x, enemy, enemy.stun ? '蜘蛛の糸　行動封印' : '蜘蛛の糸　無効')
    }
    if (x.has('後方支援') && x.i % 3 === 2)
      own.forEach((y) => {
        if (y !== x) {
          trigger(x, '後方支援')
          boost(y, 0.1)
        }
      })
    if (x.has('同族共鳴') && own.some((y) => y !== x && y.element === x.element)) {
      trigger(x, '同族共鳴')
      boost(x, 0.25)
    }
    if (x.has('虹の祝福') && new Set(own.map((y) => y.element)).size === 3) {
      trigger(x, '虹の祝福')
      own.forEach((y) => boost(y, 0.2))
    }
  }
  for (; turn <= turnLimit; turn++) {
    initiative = []
    for (const x of all) {
      x.guard = !x.team && commands[turn - 1]?.[x.i] === '防御' && !x.stun
    }
    for (const x of ordered()) {
      if (!live(x)) continue
      if (turn === 3 && x.has('戦闘進化')) {
        x.element = Object.keys(beats).find((k) => beats[k] === aim(x).element) || x.element
        boost(x, 0.7)
        trigger(x, '戦闘進化')
        log(x, x, '戦闘進化　' + x.element + '属性')
      }
      if (turn === 2 && x.has('竜神化')) {
        x.dragon = true
        boost(x, x.power)
        x.skills.add('全体攻撃')
        trigger(x, '竜神化')
        log(x, x, '竜神化！ 全体攻撃に変化')
      }
      if (x.poison > 0) {
        x.poison--
        damage(all[x.source], x, x.hp * 0.08, '毒')
        if (ended()) break
      }
      if (live(x) && x.life < x.hp && x.curse < turn && x.has('再生')) {
        const before = x.life
        heal(x, x.hp * 0.1)
        trigger(x, '再生')
        log(x, x, '再生　＋' + (x.life - before))
      }
      if (live(x) && turn === 3 && x.has('彗星')) {
        for (const y of foes(x)) {
          if (!live(x) || ended()) break
          damage(x, y, x.mag * 2, '彗星')
        }
        if (ended()) break
      }
      if (live(x) && x.has('星降り')) {
        x.attacks++
        trigger(x, '星降り')
        hit(x, pick(foes(x)), true, 0.6 + rng(), '星降り')
        if (ended()) break
      }
    }
    const order = ordered()
    initiative = order.map((x) => x.i)
    if (turn === 1) for (const x of order) if (x.has('神速')) act(x, '神速')
    for (const x of order) act(x)
    if (ended()) break
  }
  const score = (s) => s.reduce((v, x) => v + hpRate(x), 0)
  const diff = score(sides[0]) - score(sides[1])
  const win = diff ? diff > 0 : chance(0.5)
  turn = Math.min(turn, turnLimit)
  if (sides.every((s) => s.some(live)) || !sides.some((s) => s.some(live))) {
    const actor = win ? 0 : 3
    frames.push({
      actor,
      target: actor,
      hp: all.map((x) => x.life),
      ...snapshot(),
      turn,
      text: diff ? '判定　残りHPの割合で決着' : '判定　同率のため抽選',
    })
  } else if (frames.length === frameLimit - 1) {
    frames.at(-1).hp = all.map((x) => x.life)
  }
  return { win, frames, turns: turn }
}
