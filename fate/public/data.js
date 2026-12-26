export const ranks = 'N R SR SSR UR LR EX'.split(' ')
export const elements = [...'火水風光闇']
export const pools = {
  通常: ['', 0],
  攻撃: ['攻撃', 1],
  防御: ['防御', 1],
  魔法: ['魔法', 1],
  神の加護: ['防御', 2],
  悪魔の契約: ['攻撃', 2],
  竜族: ['特殊', 2],
  禁断: ['魔法', 2],
  覚醒: ['', 3],
  突然変異: ['特殊', 1],
  伝説の奥義: ['攻撃', 4],
  運命逆転: ['', 2],
}
export const chapters = ['出会い', '試練', '運命の分岐', '覚醒', '最終試練']
export const stages = ['event', 'battle', 'event', 'draw', 'special', 'event', 'boss']
export const units = {}
// Each row picks a stat profile and a passive. E.g. a high DEF becomes
// offense with 鋼の拳 and high SPD feeds 疾風陣 on spell hits.
const profiles = [
  [132, 34, 21, 20, 24],
  [99, 20, 16, 41, 26],
  [154, 27, 29, 18, 15],
  [108, 31, 14, 29, 37],
  [120, 25, 22, 32, 22],
  [97, 39, 14, 22, 32],
  [116, 17, 17, 35, 35],
  [112, 30, 20, 32, 28],
  [140, 21, 25, 28, 17],
  [114, 23, 26, 30, 24],
  [158, 33, 17, 20, 18],
  [112, 24, 17, 31, 39],
]
function group(kind, rows) {
  for (const row of rows.trim().split('\n')) {
    const [id, name, element, role, skill, move, spell] = row.split(' ')
    const [hp, atk, def, mag, spd] = profiles[role]
    if (units[id]) throw Error('重複した登場人物 ' + id)
    units[id] = {
      kind,
      id,
      name,
      element,
      hp,
      atk,
      def,
      mag,
      spd,
      skills: [skill],
      move,
      spell: spell || ['火球', '氷雨', '風刃', '光輪', '影縫い'][elements.indexOf(element)],
    }
  }
}
group(
  'hero',
  `
heroFelica 勇者フェリカ 光 0 連携 星断ち
darkFelica 闇勇者フェリカ 闇 0 吸血 黒月斬
raiou ライオウ 火 0 強打 獅子吼
am アム 光 1 魔力増幅 星図展開
alisa アリサ 水 4 毒刃 香霧
linea リネア 風 3 俊足 花吹雪
superPi チョウピ 火 3 反撃 一閃
fenrir フェンリル 水 3 連携 凍牙
ancientDragon 古竜 風 2 鉄壁 逆鱗
alto アルト 火 5 先駆け 暁の突撃 朝鐘
noah ノア 水 9 流水陣 珊瑚の槍 返し潮
mirei ミレイ 光 6 光輝陣 破邪扇 浄化の雨
kai カイ 水 7 早業 白峰斬 凍風
noxia ノクシア 闇 1 暗黒陣 魔印 紫の帳
gemPrincessHuman リーナ 光 8 後方支援 王家の短剣 宝石の雨
thief 盗賊 闇 3 回避術 袖隠し 煙幕
swordsman 剣士 風 0 闘志 唐竹割り 砂塵
highPriest 大司祭 光 4 聖水 裁きの杖 聖泉
lancer 槍使い 水 5 巨人狩り 穿ち突き 水槍
archer 弓使い 風 11 疾風陣 矢衾 風読み
lordKnight 近衛騎士 光 2 鋼の拳 盾殴り 光の壁
spiceAlchemist 調合師 火 7 毒爆破 火薬瓶 毒霧点火
`,
)
group(
  'enemy',
  `
mossSlime 苔スライム 風 4 再生 胞子
sparkLizard 火花トカゲ 火 3 俊足 火走り
cragGoat 砕角ヤギ 風 0 強打 角突き
dreamTapir 夢喰いバク 闇 1 吸血 悪夢
rockHermitCrab 岩甲ヤドカリ 水 2 鉄壁 岩崩し
wildSlime 野良スライム 水 8 同族共鳴 体当たり 泡沫
wereboar ワーボア 火 10 先駆け 猪突 火柱
armoredWereboar 重装ワーボア 水 2 死守 突進 濁流
minotaur ミノタウロス 火 0 鎧砕き 兜割り 灰の雨
orc オーク 風 2 風の盾 盾押し 旋風
ogre オーガ 闇 10 逆境 大棍棒 落石
bearyu ベアリュウ 水 0 闘志 張り手 鉄砲水
bearKid 熊小僧 風 3 刹那 ひっかき 木の葉隠れ
griffin グリフォン 風 5 速攻 急降下 真空波
mimic ミミック 闇 8 模倣 噛みつき 擬態
basilisk バジリスク 闇 6 拘束術 蛇牙 石化眼
chimera キマイラ 火 7 毒刃 三つ首 猛毒息
behemoth ベヒーモス 風 10 頑健 地響き 地割れ
humbaba 害獣フンババ 風 8 威嚇 山崩れ 崖崩し
wyvern ワイバーン 火 3 奇襲 翼撃 火炎息
moonTideSiren 月潮セイレーン 水 6 流水陣 尾びれ 潮の歌
obsidianGolem 黒曜ゴーレム 闇 2 鋼の拳 岩拳 黒曜弾
thunderhornBeast 雷角獣 光 11 雷撃 雷角 稲妻
silverWolfDrake 銀牙狼竜 水 5 二回攻撃 銀牙連撃 霜の息
reactorSaur 機鋼竜 火 9 火炎陣 鋼翼 核熱
holyBeast 聖獣 光 4 光輝陣 光の尾 清め
jinmenBall 人面ボール 闇 11 鈍化 跳ね返り 呪いの声
championRobot 鉄人ロボ 光 2 対魔障壁 鉄拳 熱線
monsterRaiou 獣王ライオウ 火 0 捨て身 金剛打 熱波
superPiBeast 異形チョウピ 闇 3 追い打ち 爪撃 黒炎
silverBlueDragon 白銀の青竜 水 9 凍てつく鎧 氷爪 零下の息
`,
)
group(
  'boss',
  `
ashenThroneDemon 獄炎魔神 火 0 反撃 炎獄
mirrorDragon ミラージュ 水 1 魔法反射 鏡界
stormDragon 嵐竜ヴォルガディア 風 11 疾風陣 風切り 嵐の目
eclipseBladeDemon 四腕剣鬼 闇 5 剣の舞 四連斬 月蝕
crimsonDragon 真紅の黒竜 火 10 全体攻撃 焼き払い 灼熱息
nightDragon 夜竜ノクティアス 闇 6 沈黙 夜襲 常闇
goreShin ゴアしん 火 0 完全復活 噴火 熔核
endwinterEmperor 終焉の氷帝 水 8 月の加護 氷斧 永久凍土
worldKing 世界の王 光 7 魔王の器 世界斬 裁きの星
bahamut バハムート 闇 1 星降り 星砕き 滅びの息
`,
)
export const ids = (kind) => Object.keys(units).filter((id) => units[id].kind === kind)
export const forms = [
  ['戦旗の守護者', '身代わり', 'def', {}],
  ['聖剣の勇者', '二回攻撃', 'atk', { good: 2 }],
  ['夜の眷属', '吸血', 'mag', { curse: 2 }, '闇'],
  ['竜騎士', '竜殺し', 'hp', { dragon: 1 }, '風'],
  ['双星', '神速', 'spd', { bond: 3 }, '光'],
  ['王道の旗手', '守りの旗', 'hp', { fame: 6 }],
  ['神託の聖者', '蘇生', 'def', { bless: 2, good: 1 }, '光'],
  ['契約の執行者', '処刑人', 'atk', { contract: 1 }, '闇'],
  ['異形の魔人', '戦闘進化', 'hp', { curse: 4 }],
  ['大逆の覇者', '再行動', 'atk', { good: -3, fame: 4 }, '火'],
  ['幸運の道化', '幻影', 'spd', { luck: 3 }],
  ['氷鏡の賢者', '連続詠唱', 'mag', { kill_mirrorDragon: 1 }, '水'],
  ['熔炉の番人', '死亡爆発', 'hp', { kill_ashenThroneDemon: 1 }, '火'],
  ['星界の竜神', '竜神化', 'mag', { dragon: 3, bond: 2 }, '風'],
  ['光冠の神子', '真覚醒', 'def', { bless: 3, fame: 9 }, '光'],
]
