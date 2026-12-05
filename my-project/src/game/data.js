export const TILE = 32

export const UNITS = {
  nutcracker: { hp: 950, speed: 68, range: 34, dmg: 42, rate: 0.9, r: 15, sight: 230, hero: true, melee: true, splashMelee: 30 },
  bear: { cost: 60, time: 6, hp: 140, speed: 62, range: 24, dmg: 5, rate: 1, r: 11, sight: 150, builder: true, melee: true },
  soldier: { cost: 30, wood: 25, time: 5, hp: 110, speed: 58, range: 150, dmg: 11, rate: 0.9, r: 10, sight: 210, proj: 'snow' },
  hussar: { cost: 40, wood: 55, time: 7, hp: 170, speed: 100, range: 26, dmg: 20, rate: 0.75, r: 13, sight: 210, melee: true },
  roller: { cost: 120, time: 8, hp: 230, speed: 74, range: 24, dmg: 12, rate: 1, r: 14, sight: 230, roller: true },
  snowman: { cost: 160, time: 10, hp: 560, speed: 38, range: 135, dmg: 30, rate: 1.6, r: 16, sight: 220, proj: 'bigsnow', splash: 32, snowy: true },
  cannon: { cost: 90, wood: 130, time: 11, hp: 150, speed: 42, range: 290, dmg: 50, rate: 3, r: 14, sight: 300, proj: 'shell', splash: 56, arc: true },
  mouse: { hp: 75, speed: 72, range: 22, dmg: 8, rate: 0.7, r: 10, sight: 200, melee: true, value: 10 },
  candle: { hp: 95, speed: 60, range: 100, dmg: 11, rate: 1.1, r: 11, sight: 210, proj: 'fire', fire: true, value: 15 },
  rat: { hp: 330, speed: 52, range: 26, dmg: 22, rate: 1, r: 15, sight: 210, melee: true, value: 30 },
  catapult: { hp: 190, speed: 40, range: 270, dmg: 40, rate: 3.2, r: 15, sight: 290, proj: 'cheese', splash: 50, arc: true, value: 40 },
  king: { hp: 4600, speed: 42, range: 46, dmg: 40, rate: 1.4, r: 30, sight: 320, melee: true, splashMelee: 55, boss: true, value: 800 },
}

export const BLDS = {
  tree: { hp: 2600, size: 3, income: 3, trains: ['bear'], drop: true },
  extractor: { cost: 100, time: 8, hp: 500, size: 2, income: 5, upgrade: 60, upWood: 100, snowy: true },
  sawmill: { wood: 40, time: 7, hp: 600, size: 2, drop: true },
  workshop: { cost: 80, wood: 150, time: 14, hp: 1300, size: 3, trains: ['soldier', 'hussar', 'cannon'] },
  fort: { cost: 220, time: 15, hp: 1400, size: 3, trains: ['roller', 'snowman'], snowy: true },
  tower: { cost: 60, wood: 90, time: 10, hp: 750, size: 2, range: 195, dmg: 16, rate: 0.6, proj: 'snow' },
  wall: { cost: 10, time: 2, hp: 320, size: 1, snowy: true },
  nest: { hp: 1300, size: 3 },
  cheese: { hp: 900, time: 18, size: 2 },
  ctower: { hp: 650, time: 16, size: 2, range: 175, dmg: 14, rate: 1, proj: 'fire', fire: true },
  castle: { hp: 3500, size: 4 },
}

export const BUILD_MENU = ['extractor', 'sawmill', 'workshop', 'fort', 'tower', 'wall']

export const ECOST = { mouse: 40, candle: 60, rat: 120, catapult: 180 }

export const WEATHER = [['snow', 40], ['blizzard', 18], ['snow', 34], ['thaw', 18]]


const K = 1.6

function grow(L) {
  const s = v => Math.round(v * K)
  const p = ([x, y, ...r]) => [s(x), s(y), ...r]
  const tree = p(L.tree)
  const near = ([type, x, y]) => [type, x + tree[0] - L.tree[0], y + tree[1] - L.tree[1]]
  const box = ([x, y, a, b]) => [x * K, y * K, a * K, b * K]
  const home = (x, y) => (Math.hypot(x - L.tree[0], y - L.tree[1]) < 12 ? [x + tree[0] - L.tree[0], y + tree[1] - L.tree[1]] : [x * K, y * K])
  return {
    ...L,
    w: s(L.w),
    h: s(L.h),
    tree,
    units: L.units.map(near),
    foes: L.foes.map(([type, x, y]) => [type, x * K, y * K]),
    drifts: L.drifts.map(([x, y]) => home(x, y).map(Math.round)),
    nests: L.nests.map(p),
    cheese: L.cheese.map(p),
    ctowers: L.ctowers.map(p),
    castle: L.castle && p(L.castle),
    king: L.king && [L.king[0] * K, L.king[1] * K],
    yurt: L.yurt && p(L.yurt),
    ayaz: L.ayaz && near(['', ...L.ayaz]).slice(1),
    ice: L.ice.map(box),
    deep: L.deep.map(box),
    rocks: L.rocks.map(([x, y, r]) => [x * K, y * K, r * K]),
    forests: L.forests.map(([x, y, r]) => [...home(x, y), r * K]),
    firs: Math.round(L.firs * K * 1.3),
  }
}

const RAW = [
  {
    id: 'eve', w: 44, h: 30, seed: 11, snow: 300, wood: 120, tutorial: true, weather: false, win: 'nests', par: 240,
    tree: [3, 13],
    units: [['nutcracker', 8, 13.5], ['bear', 7.5, 17.5], ['soldier', 8.5, 12], ['soldier', 8.5, 15.5]],
    drifts: [[10, 8], [10, 20], [17, 13], [25, 4], [25, 23], [16, 25], [30, 15]],
    forests: [[8, 3.5, 2.5], [6, 25, 2.5], [20, 21, 2.6], [28, 9, 2.8]],
    nests: [[37, 13]], cheese: [], ctowers: [],
    foes: [['mouse', 34.5, 13.5], ['mouse', 34.5, 16.5], ['mouse', 35.5, 15]],
    ice: [[22, 22, 4, 2.2]], deep: [[18, 5, 3.5, 2]], rocks: [], firs: 70,
    ai: { first: 150, every: 60, base: 80, step: 40, pool: [['mouse', 0]] },
  },
  {
    id: 'midnight', w: 56, h: 38, seed: 23, snow: 400, wood: 200, weather: true, win: 'survive', survive: 210, par: 210, intro: 'intro1',
    tree: [4, 17],
    units: [['nutcracker', 9, 18.5], ['bear', 8, 22], ['bear', 9, 15], ['soldier', 10, 17], ['soldier', 10, 20], ['soldier', 11, 18.5], ['hussar', 11.5, 21]],
    drifts: [[11, 9], [11, 26], [19, 5], [19, 30], [21, 17], [37, 6], [37, 29], [30, 2], [30, 34], [42, 17]],
    forests: [[9, 3.5, 3], [9, 33, 3], [27, 11, 3], [27, 26, 3], [44, 24, 2.6]],
    nests: [[49, 6], [49, 29]], cheese: [], ctowers: [],
    foes: [['mouse', 47, 10], ['mouse', 47, 27], ['candle', 46, 11], ['candle', 46, 26]],
    ice: [[31, 18.5, 6.5, 5]], deep: [[24, 32, 4, 2.5], [24, 5, 4, 2.5]], rocks: [], firs: 90,
    ai: { first: 35, every: 32, base: 120, step: 60, build: 40, pool: [['mouse', 0], ['candle', 1], ['rat', 3]] },
  },
  {
    id: 'terricons', w: 64, h: 44, seed: 37, snow: 450, wood: 250, weather: true, win: 'nests', par: 360, intro: 'intro2',
    tree: [4, 20],
    units: [['nutcracker', 9, 21.5], ['bear', 8, 25], ['bear', 9, 18], ['soldier', 10, 20], ['soldier', 10, 23], ['soldier', 11, 21.5], ['soldier', 11, 24], ['roller', 12, 19]],
    drifts: [[11, 11], [11, 31], [21, 6], [21, 36], [27, 20], [39, 9], [39, 33], [5, 6], [30, 40]],
    forests: [[12, 4, 3], [13, 39, 2.6], [24, 26, 2.5], [36, 16, 2.4], [44, 39, 2.8]],
    nests: [[56, 7], [56, 33], [53, 20]], cheese: [[59, 17], [59, 25]], ctowers: [[48, 9], [48, 32], [47, 20]],
    foes: [['mouse', 52, 11], ['candle', 51, 12], ['mouse', 52, 31], ['candle', 51, 30], ['rat', 50, 21], ['mouse', 50, 23]],
    ice: [[33, 38, 4, 2.4]], deep: [[14, 39, 4, 3], [44, 5, 4, 2], [33, 26, 3, 2]],
    rocks: [[18, 16, 2.6], [18, 28, 2.4], [30, 11, 2.2], [31, 31, 2.6], [41, 21, 2.4], [45, 14, 1.8]],
    yurt: [3, 38], firs: 80,
    ai: { first: 60, every: 42, base: 110, step: 45, build: 38, pool: [['mouse', 0], ['candle', 0], ['rat', 2], ['catapult', 4]] },
  },
  {
    id: 'king', w: 60, h: 42, seed: 53, snow: 500, wood: 300, weather: true, win: 'king', par: 360, intro: 'intro3', kingTime: 200,
    tree: [4, 19],
    units: [['nutcracker', 9, 20.5], ['bear', 8, 24], ['bear', 9, 17], ['soldier', 10, 19], ['soldier', 10, 22], ['soldier', 11, 20.5], ['soldier', 11, 23], ['snowman', 12, 18], ['cannon', 8.5, 21.5]],
    drifts: [[11, 10], [11, 29], [21, 5], [21, 34], [24, 19], [37, 8], [37, 31], [4, 33], [33, 20]],
    forests: [[10, 4, 3], [10, 36, 3], [28, 12, 3], [28, 29, 3]],
    nests: [[45, 5], [45, 33]], castle: [51, 17], cheese: [[56, 10], [56, 29]], ctowers: [[45, 15], [45, 24], [49, 12], [49, 28]],
    king: [48.5, 21.5],
    foes: [['rat', 47, 18.5], ['rat', 47, 25], ['candle', 46, 21.5], ['mouse', 43, 9], ['mouse', 43, 32], ['catapult', 53, 23]],
    ice: [[31, 21, 3.5, 6]], deep: [[19, 20, 3, 3]], rocks: [[16, 13, 2], [16, 28, 2], [40, 15, 1.8], [40, 27, 1.8]], firs: 80,
    ai: { first: 60, every: 42, base: 100, step: 32, build: 38, pool: [['mouse', 0], ['candle', 0], ['rat', 2], ['catapult', 3]] },
  },
  {
    id: 'endless', w: 56, h: 40, seed: 71, snow: 400, wood: 200, weather: true, win: 'endless', intro: 'intro4', ayaz: [9.5, 14],
    tree: [5, 18],
    units: [['nutcracker', 10, 19.5], ['bear', 9, 23], ['bear', 10, 16], ['soldier', 11, 18], ['soldier', 11, 21], ['soldier', 12, 19.5]],
    drifts: [[13, 10], [13, 28], [22, 5], [22, 33], [24, 19], [34, 11], [34, 27], [5, 32], [44, 30]],
    forests: [[12, 4, 3], [12, 35, 3], [40, 7, 2.5], [40, 32, 2.5], [21, 25, 2.5]],
    nests: [[51, 4], [51, 18], [51, 32]], inv: true, cheese: [], ctowers: [],
    foes: [], ice: [[40, 19.5, 4, 6]], deep: [[29, 20, 2.5, 3]], rocks: [[30, 8, 2], [30, 31, 2]], firs: 80,
    ai: { first: 35, every: 32, base: 90, step: 55, build: 32, pool: [['mouse', 0], ['candle', 1], ['rat', 3], ['catapult', 5]] },
  },
]

export const LEVELS = RAW.map(grow)
