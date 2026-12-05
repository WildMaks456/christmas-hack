const KEY = 'nutcracker-snow-war'

const base = { lang: 'ru', name: '', music: true, sfx: true, ach: {}, done: {}, best: {}, board: [], snowTotal: 0, seen: false }

export const ACH = ['tutorial', 'first_snow', 'miner', 'terricon', 'medeu', 'beshbarmak', 'baiterek', 'blizzard', 'bauyrsak', 'yurt', 'ayaz', 'shakhter', 'nutcracker', 'endless10']

function load() {
  try {
    return { ...base, ...JSON.parse(localStorage.getItem(KEY) || '{}') }
  } catch {
    return { ...base }
  }
}

let data = load()
let listener = null

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(data))
  } catch {
    return
  }
}

export const store = {
  get: () => data,
  set(patch) {
    data = { ...data, ...patch }
    persist()
  },
}

export function resetAll() {
  data = { ...base, lang: data.lang, music: data.music, sfx: data.sfx, name: data.name }
  persist()
}

export function onAch(fn) {
  listener = fn
}

export function unlock(id) {
  if (data.ach[id]) return
  data = { ...data, ach: { ...data.ach, [id]: Date.now() } }
  persist()
  if (listener) listener(id)
}

export function addScore(level, score, name) {
  const best = { ...data.best }
  const record = !best[level] || score > best[level]
  if (record) best[level] = score
  const board = [...data.board, { name: name || '???', score, level, date: Date.now() }].sort((a, b) => b.score - a.score).slice(0, 10)
  data = { ...data, best, board }
  persist()
  return record
}
