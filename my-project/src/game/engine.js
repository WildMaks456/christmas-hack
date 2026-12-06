import { TILE, UNITS, BLDS, LEVELS, ECOST, WEATHER } from './data.js'
import { getSprites, paintGround } from './sprites.js'
import { sfx } from './audio.js'
import { store, unlock } from './save.js'

const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]]
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

function rng(seed) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
}

const NIGHT = { calm: '#c6d0ee', snow: '#c3cdeb', blizzard: '#aeb9d8', thaw: '#d2d6e6' }
const LIGHTS = ['#ff4d6d', '#ffd34d', '#4fd0ff', '#7dff9a']

export class Game {
  constructor(canvas, index, hooks) {
    this.cv = canvas
    this.g = canvas.getContext('2d')
    this.hooks = hooks
    this.mc = hooks.mini || null
    this.index = index
    this.L = LEVELS[index]
    this.sp = getSprites()
    this.ents = []
    this.decor = []
    this.drifts = []
    this.projs = []
    this.parts = []
    this.texts = []
    this.marks = []
    this.lights = []
    this.sel = []
    this.uid = 1
    this.time = 0
    this.snow = this.L.snow
    this.wood = this.L.wood || 0
    this.income = 0
    this.st = { kills: 0, lost: 0, snow: 0, wood: 0, trained: 0, ice: 0, blizzards: 0, waves: 0, score: 0 }
    this.cam = { x: 0, y: 0, z: 1 }
    this.keys = {}
    this.ptr = new Map()
    this.mouse = { x: -1, y: -1 }
    this.gpos = null
    this.box = null
    this.paused = false
    this.over = false
    this.placing = null
    this.boxMode = false
    this.amove = false
    this.tut = this.L.tutorial ? 0 : -1
    this.banner = null
    this.bannerId = 0
    this.hudT = 0
    this.achT = 1
    this.fadeT = 0
    this.heroT = 0
    this.wI = 0
    this.wT = WEATHER[0][1]
    this.weather = this.L.weather ? 'snow' : 'calm'
    this.touch = matchMedia('(pointer: coarse)').matches
    this.flakes = Array.from({ length: 520 }, () => ({ x: Math.random(), y: Math.random(), z: 0.3 + Math.random() * 0.7, p: Math.random() * 6 }))
    this.load()
    this.resize()
    this.bind()
    if (this.L.intro) this.say(this.L.intro, null, 7)
    this.last = performance.now()
    this.raf = requestAnimationFrame(this.loop)
  }

  load() {
    const L = this.L
    const W = L.w, H = L.h
    this.W = W
    this.H = H
    this.r = rng(L.seed)
    this.ter = new Uint8Array(W * H)
    this.occ = new Int32Array(W * H)
    const inE = (x, y, e) => ((x - e[0]) / e[2]) ** 2 + ((y - e[1]) / e[3]) ** 2 <= 1
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const cx = x + 0.5, cy = y + 0.5, i = y * W + x
        if (L.ice.some(e => inE(cx, cy, e))) this.ter[i] = 1
        if (L.deep.some(e => inE(cx, cy, e))) this.ter[i] = 3
        if (L.rocks.some(e => (cx - e[0]) ** 2 + ((cy - e[1]) * 1.3) ** 2 <= e[2] ** 2)) this.ter[i] = 2
      }
    }
    for (const d of L.drifts) this.drifts.push({ tx: d[0], ty: d[1], x: (d[0] + 1) * TILE, y: (d[1] + 1) * TILE, by: 0 })
    this.tree = this.addBld('tree', 0, L.tree[0], L.tree[1], true)
    for (const [type, x, y] of L.units) this.addUnit(type, 0, x * TILE, y * TILE)
    for (const [x, y] of L.nests) {
      const n = this.addBld('nest', 1, x, y, true)
      if (L.inv) n.inv = true
    }
    for (const [x, y] of L.cheese) this.addBld('cheese', 1, x, y, true)
    for (const [x, y] of L.ctowers) this.addBld('ctower', 1, x, y, true)
    if (L.castle) this.castle = this.addBld('castle', 1, L.castle[0], L.castle[1], true)
    for (const [type, x, y] of L.foes) {
      const u = this.addUnit(type, 1, x * TILE, y * TILE)
      u.home = { x: u.x, y: u.y }
      u.order = { t: 'guard' }
    }
    if (L.king) {
      this.king = this.addUnit('king', 1, L.king[0] * TILE, L.king[1] * TILE)
      this.king.home = { x: this.king.x, y: this.king.y }
      this.king.order = { t: 'guard' }
      this.king.sum = 6
    }
    if (L.yurt) {
      const [x, y] = L.yurt
      this.decor.push({ type: 'yurt', x: (x + 1) * TILE, y: (y + 2) * TILE - 4, egg: true })
      for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) this.occ[(y + dy) * W + x + dx] = -1
    }
    if (L.ayaz) this.decor.push({ type: 'ayaz', x: L.ayaz[0] * TILE, y: L.ayaz[1] * TILE })
    const gr = rng(L.seed * 7 + 3)
    const busy = [...this.ents.map(e => [e.x, e.y]), ...this.drifts.map(d => [d.x, d.y])]
    const caches = []
    for (let tries = 0; caches.length < 3 && tries < 3000; tries++) {
      const tx = Math.floor(W * (0.22 + gr() * 0.5)), ty = Math.floor(2 + gr() * (H - 4))
      const px = (tx + 0.5) * TILE, py = (ty + 0.5) * TILE
      if (this.ter[ty * W + tx] === 2 || this.occ[ty * W + tx] !== 0) continue
      if (L.rocks.some(e => dist(tx, ty, e[0], e[1]) < e[2] + 3)) continue
      if (busy.some(([x, y]) => dist(x, y, px, py) < TILE * 5)) continue
      if (caches.some(c => dist(c.x, c.y, px, py) < TILE * 12)) continue
      caches.push({ type: 'cache', v: caches.length % 4, x: px, y: py, rad: 84, p: 0, prize: caches.length % 3 })
    }
    this.decor.push(...caches)
    const keep =[...this.ents.map(e => [e.x, e.y]), ...this.drifts.map(d => [d.x, d.y])]
    for (const d of this.decor) keep.push([d.x, d.y])
    for (const [fx, fy, fr] of L.forests) {
      for (let ty = Math.floor(fy - fr); ty <= fy + fr; ty++) {
        for (let tx = Math.floor(fx - fr); tx <= fx + fr; tx++) {
          if (tx < 1 || ty < 1 || tx >= W - 1 || ty >= H - 1) continue
          const d = dist(tx + 0.5, ty + 0.5, fx, fy) / fr
          if (d > 1 || this.r() > 0.75 - d * 0.35) continue
          const i = ty * W + tx
          if (this.ter[i] !== 0 || this.occ[i] !== 0) continue
          const px = (tx + 0.5) * TILE, py = (ty + 0.5) * TILE
          if (keep.some(([x, y]) => dist(x, y, px, py) < TILE * 2.6)) continue
          this.occ[i] = -1
          this.decor.push({ type: 'fir', tx, ty, x: px, y: py + 12, s: 0.85 + this.r() * 0.4, wood: 60 })
        }
      }
    }
    let placed = 0, tries = 0
    while (placed < L.firs && tries++ < 6000) {
      const tx = Math.floor(this.r() * W), ty = Math.floor(this.r() * H)
      const edge = Math.min(tx, ty, W - 1 - tx, H - 1 - ty)
      if (this.r() > (edge < 2 ? 0.9 : edge < 4 ? 0.35 : 0.06)) continue
      const i = ty * W + tx
      if (this.ter[i] !== 0 || this.occ[i] !== 0) continue
      const px = (tx + 0.5) * TILE, py = (ty + 0.5) * TILE
      if (keep.some(([x, y]) => dist(x, y, px, py) < TILE * 4.5)) continue
      if (L.rocks.some(e => dist(tx, ty, e[0], e[1]) < e[2] + 2.5)) continue
      this.occ[i] = -1
      this.decor.push({ type: 'fir', tx, ty, x: px, y: py + 12, s: 0.8 + this.r() * 0.45, wood: 60 })
      placed++
    }
    for (let k = 0; k < 10; k++) {
      const tx = Math.floor(this.r() * W), ty = Math.floor(this.r() * H)
      const px = (tx + 0.5) * TILE, py = (ty + 0.5) * TILE
      if (this.ter[ty * W + tx] !== 0 || this.occ[ty * W + tx] !== 0 || keep.some(([x, y]) => dist(x, y, px, py) < TILE * 3)) continue
      this.decor.push({ type: 'present', v: k % 4, x: px, y: py + 10, flat: true })
    }
    this.ground = paintGround(W, H, this.ter, L)
    this.trk = document.createElement('canvas')
    this.trk.width = W * 16
    this.trk.height = H * 16
    this.tg = this.trk.getContext('2d')
    this.mini = document.createElement('canvas')
    this.mini.width = 200
    this.mini.height = Math.round((200 * H) / W)
    this.paintMini()
    this.ai = L.ai ? { ...L.ai, t: L.ai.first, n: 0, warned: false, bt: (L.ai.build || 0) * 1.5 } : null
    this.spots = [...L.ctowers.map(([x, y]) => ['ctower', x, y]), ...L.cheese.map(([x, y]) => ['cheese', x, y])]
    this.seen = new Uint8Array(W * H)
    this.vis = new Uint8Array(W * H)
    this.fog = document.createElement('canvas')
    this.fog.width = W * 8
    this.fog.height = H * 8
    this.mem = document.createElement('canvas')
    this.mem.width = W * 8
    this.mem.height = H * 8
    this.fogT = 0
    this.reveal()
  }

  paintMini() {
    const mg = this.mini.getContext('2d')
    const k = this.mini.width / (this.W * TILE)
    mg.drawImage(this.ground, 0, 0, this.mini.width, this.mini.height)
    mg.fillStyle = 'rgba(20,50,40,.75)'
    for (const d of this.decor) if (d.type === 'fir') mg.fillRect(d.x * k - 1, (d.y - 12) * k - 1, 2, 2)
  }

  afford(D, mult = 1) {
    if (this.snow < (D.cost || 0) * mult) return 'noSnow'
    if (this.wood < (D.wood || 0) * mult) return 'noWood'
    return null
  }

  pay(D, sign = 1) {
    this.snow -= (D.cost || 0) * sign
    this.wood -= (D.wood || 0) * sign
  }

  firAt(x, y) {
    return this.decor.find(d => d.type === 'fir' && Math.abs(d.x - x) < 18 && y > d.y - 50 * d.s && y < d.y + 4)
  }

  fell(f) {
    f.type = 'stump'
    f.s = 1
    f.flat = true
    f.y -= 6
    this.occ[f.ty * this.W + f.tx] = 0
    this.puff(f.x, f.y - 20, '#1d7a4c', 8, 'conf', 70)
    this.puff(f.x, f.y - 20, '#ffffff', 8, 'dot', 60)
    sfx('fell')
    this.miniDirty = true
  }

  dropAt(u) {
    let best = null, bd = 1e9
    for (const e of this.ents) {
      if (!e.bld || e.team !== 0 || !e.built || !BLDS[e.type].drop) continue
      const d = this.edist(u, e)
      if (d < bd) {
        bd = d
        best = e
      }
    }
    return best
  }

  chop(u, o, dt) {
    if (u.wood >= 15 || (u.wood > 0 && o.f.wood <= 0)) {
      const b = this.dropAt(u)
      if (!b) {
        u.order = null
        return
      }
      if (this.edist(u, b) > 20) {
        if (!u.path || u.dropTo !== b) {
          u.dropTo = b
          this.goTo(u, b.x, b.y)
        }
        this.steer(u, dt)
        this.unstick(u, dt)
        if (!u.order) u.order = o
        return
      }
      this.wood += u.wood
      this.st.wood += u.wood
      this.text(u.x, u.y - 34, '+' + u.wood, '#e8b46a')
      sfx('wood')
      u.wood = 0
      u.dropTo = null
      u.path = null
      return
    }
    if (o.f.wood <= 0) {
      let best = null, bd = 260
      for (const d of this.decor) {
        if (d.type !== 'fir') continue
        const dd = dist(d.x, d.y, o.f.x, o.f.y)
        if (dd < bd) {
          bd = dd
          best = d
        }
      }
      if (!best) {
        u.order = null
        return
      }
      o.f = best
      u.path = null
    }
    const f = o.f
    const fy = f.y - 12
    if (dist(u.x, u.y, f.x, fy) > 50) {
      if (!u.path) {
        const n = this.nearFree(f.tx, f.ty, Math.floor(u.x / TILE), Math.floor(u.y / TILE))
        if (!n) {
          u.order = null
          return
        }
        this.goTo(u, (n[0] + 0.5) * TILE, (n[1] + 0.5) * TILE)
      }
      if (this.steer(u, dt) && dist(u.x, u.y, f.x, fy) > 50) u.path = null
      this.unstick(u, dt)
      if (!u.order) u.order = o
      return
    }
    this.move(u, 0, 0, dt)
    u.path = null
    u.face = f.x < u.x ? -1 : 1
    u.anim += dt * 2
    o.k = (o.k || 0) + dt
    if (o.k >= 0.5) {
      o.k = 0
      const n = Math.min(3, f.wood)
      f.wood -= n
      u.wood = (u.wood || 0) + n
      f.hitT = this.time
      this.puff(f.x + (Math.random() - 0.5) * 8, fy, '#c98a50', 2, 'dot', 50)
      if (Math.random() < 0.5) this.puff(f.x, fy - 24, '#ffffff', 2, 'dot', 30)
      sfx('chop')
      if (f.wood <= 0) this.fell(f)
    }
  }

  addUnit(type, team, x, y, o = {}) {
    const D = UNITS[type]
    const u = { id: this.uid++, unit: true, type, team, x, y, vx: 0, vy: 0, hp: D.hp, max: D.hp, r: D.r, cd: Math.random() * 0.5, face: team ? -1 : 1, anim: Math.random() * 10, order: null, target: null, path: null, scan: Math.random() * 0.3, flash: 0, atk: 0, ball: 0, lx: x, ly: y, ...o }
    this.ents.push(u)
    return u
  }

  addBld(type, team, tx, ty, done) {
    const B = BLDS[type]
    const s = B.size
    const b = { id: this.uid++, bld: true, type, team, tx, ty, size: s, x: (tx + s / 2) * TILE, y: (ty + s / 2) * TILE, r: (s * TILE) / 2, hp: done ? B.hp : B.hp * 0.1, max: B.hp, built: done, prog: done ? 1 : 0, queue: [], qt: 0, lvl: 1, cd: 0, flash: 0, rally: null, fx: Math.random() * 3, scan: 0 }
    for (let y = ty; y < ty + s; y++) for (let x = tx; x < tx + s; x++) this.occ[y * this.W + x] = b.id
    this.ents.push(b)
    return b
  }

  solid(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= this.W || ty >= this.H) return true
    const i = ty * this.W + tx
    return this.ter[i] === 2 || this.occ[i] !== 0
  }

  solidAt(x, y) {
    return this.solid(Math.floor(x / TILE), Math.floor(y / TILE))
  }

  terAt(x, y) {
    const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE)
    if (tx < 0 || ty < 0 || tx >= this.W || ty >= this.H) return 0
    return this.ter[ty * this.W + tx]
  }

  nearFree(tx, ty, sx = tx, sy = ty) {
    if (!this.solid(tx, ty)) return [tx, ty]
    for (let r = 1; r < 16; r++) {
      let best = null, bd = 1e9
      for (let y = ty - r; y <= ty + r; y++) {
        for (let x = tx - r; x <= tx + r; x++) {
          if (Math.max(Math.abs(x - tx), Math.abs(y - ty)) !== r || this.solid(x, y)) continue
          const d = (x - sx) ** 2 + (y - sy) ** 2
          if (d < bd) {
            bd = d
            best = [x, y]
          }
        }
      }
      if (best) return best
    }
    return null
  }

  los(a, b) {
    const d = dist(a.x, a.y, b.x, b.y)
    if (d < 1) return true
    const n = Math.ceil(d / 8)
    const px = (-(b.y - a.y) / d) * 9, py = ((b.x - a.x) / d) * 9
    for (let k = 1; k <= n; k++) {
      const x = a.x + ((b.x - a.x) * k) / n, y = a.y + ((b.y - a.y) * k) / n
      if (this.solidAt(x, y) || this.solidAt(x + px, y + py) || this.solidAt(x - px, y - py)) return false
    }
    return true
  }

  path(sx, sy, ex, ey) {
    const W = this.W, H = this.H
    const s0 = Math.floor(sx / TILE), s1 = Math.floor(sy / TILE)
    let e = [clamp(Math.floor(ex / TILE), 0, W - 1), clamp(Math.floor(ey / TILE), 0, H - 1)]
    let exact = true
    if (this.solid(e[0], e[1])) {
      e = this.nearFree(e[0], e[1], s0, s1)
      exact = false
    }
    if (!e) return []
    const goal = exact ? { x: clamp(ex, 4, W * TILE - 4), y: clamp(ey, 4, H * TILE - 4) } : { x: (e[0] + 0.5) * TILE, y: (e[1] + 0.5) * TILE }
    const si = s1 * W + s0, ei = e[1] * W + e[0]
    if (si === ei || this.los({ x: sx, y: sy }, goal)) return [goal]
    const N = W * H
    const gs = new Float32Array(N).fill(1e9)
    const from = new Int32Array(N).fill(-1)
    const shut = new Uint8Array(N)
    const heap = []
    const h = i => {
      const dx = Math.abs((i % W) - e[0]), dy = Math.abs(((i / W) | 0) - e[1])
      return dx + dy - 0.586 * Math.min(dx, dy)
    }
    const push = n => {
      heap.push(n)
      let i = heap.length - 1
      while (i > 0) {
        const p = (i - 1) >> 1
        if (heap[p][0] <= heap[i][0]) break
        ;[heap[p], heap[i]] = [heap[i], heap[p]]
        i = p
      }
    }
    const pop = () => {
      const top = heap[0]
      const end = heap.pop()
      if (heap.length) {
        heap[0] = end
        let i = 0
        for (;;) {
          const l = i * 2 + 1, r = l + 1
          let m = i
          if (l < heap.length && heap[l][0] < heap[m][0]) m = l
          if (r < heap.length && heap[r][0] < heap[m][0]) m = r
          if (m === i) break
          ;[heap[m], heap[i]] = [heap[i], heap[m]]
          i = m
        }
      }
      return top
    }
    if (si >= 0 && si < N) {
      gs[si] = 0
      push([h(si), si])
    }
    let found = false, it = 0
    while (heap.length && it++ < 9000) {
      const cur = pop()[1]
      if (cur === ei) {
        found = true
        break
      }
      if (shut[cur]) continue
      shut[cur] = 1
      const cx = cur % W, cy = (cur / W) | 0
      for (const [dx, dy, c] of DIRS) {
        const nx = cx + dx, ny = cy + dy
        if (this.solid(nx, ny)) continue
        if (dx && dy && (this.solid(cx + dx, cy) || this.solid(cx, cy + dy))) continue
        const ni = ny * W + nx
        if (shut[ni]) continue
        const ng = gs[cur] + c * (this.ter[ni] === 3 ? 1.6 : 1)
        if (ng < gs[ni]) {
          gs[ni] = ng
          from[ni] = cur
          push([ng + h(ni), ni])
        }
      }
    }
    if (!found) return [goal]
    const pts = []
    for (let i = from[ei]; i !== -1 && i !== si; i = from[i]) pts.push({ x: ((i % W) + 0.5) * TILE, y: (((i / W) | 0) + 0.5) * TILE })
    pts.reverse()
    pts.push(goal)
    const out = []
    let a = { x: sx, y: sy }, i = 0
    while (i < pts.length) {
      let j = pts.length - 1
      while (j > i && !this.los(a, pts[j])) j--
      out.push(pts[j])
      a = pts[j]
      i = j + 1
    }
    return out
  }

  goTo(u, x, y) {
    u.path = this.path(u.x, u.y, x, y)
    u.gx = x
    u.gy = y
  }

  move(u, dx, dy, dt) {
    const D = UNITS[u.type]
    const t = this.terAt(u.x, u.y)
    const icy = t === 1 && this.weather !== 'thaw'
    let sp = D.speed * (this.weather === 'blizzard' ? 0.8 : 1)
    if (t === 3 && !D.snowy && !D.roller) sp *= 0.6
    if (icy) sp *= 1.45
    const k = Math.min(1, (icy ? 1.6 : 14) * dt)
    u.vx += (dx * sp - u.vx) * k
    u.vy += (dy * sp - u.vy) * k
    const inside = this.solidAt(u.x, u.y)
    const nx = u.x + u.vx * dt, ny = u.y + u.vy * dt
    if (inside || !this.solidAt(nx, u.y)) u.x = nx
    else u.vx *= icy ? -0.4 : 0
    if (inside || !this.solidAt(u.x, ny)) u.y = ny
    else u.vy *= icy ? -0.4 : 0
    const v = Math.hypot(u.vx, u.vy)
    u.moving = v > 8
    if (!u.moving) return
    u.anim += dt
    if (Math.abs(u.vx) > 6) u.face = u.vx < 0 ? -1 : 1
    if (icy && u.team === 0) this.st.ice += v * dt
    if (D.roller) u.ball = Math.min(30, u.ball + v * dt * 0.04 * (t === 3 ? 2.2 : 1) * (this.weather === 'blizzard' ? 1.5 : 1))
    if (t !== 1 && dist(u.x, u.y, u.lx, u.ly) > 7) {
      u.lx = u.x
      u.ly = u.y
      const tg = this.tg
      tg.fillStyle = u.team ? 'rgba(110,100,130,.28)' : 'rgba(120,145,190,.3)'
      const w = D.roller || D.snowy ? 3.4 : 1.6
      tg.beginPath()
      tg.ellipse(u.x / 2, u.y / 2, w, 1.4, 0, 0, Math.PI * 2)
      tg.fill()
    }
  }

  steer(u, dt) {
    let dx = 0, dy = 0
    if (u.path && u.path.length) {
      const p = u.path[0]
      const d = dist(u.x, u.y, p.x, p.y)
      if (d < (u.path.length === 1 ? 6 : 14)) {
        u.path.shift()
        if (!u.path.length) u.path = null
      } else {
        dx = (p.x - u.x) / d
        dy = (p.y - u.y) / d
      }
    } else u.path = null
    this.move(u, dx, dy, dt)
    return !u.path
  }

  unstick(u, dt) {
    u.skT = (u.skT || 0) + dt
    if (u.skT < 1) return
    u.skT = 0
    const m = dist(u.x, u.y, u.skx ?? -999, u.sky ?? -999)
    u.skx = u.x
    u.sky = u.y
    if (m < 5 && u.path) {
      u.skN = (u.skN || 0) + 1
      if (u.skN > 3) {
        u.path = null
        u.order = null
        u.skN = 0
      } else this.goTo(u, u.gx, u.gy)
    } else u.skN = 0
  }

  edist(a, t) {
    if (t.bld) {
      const h = t.r
      const dx = Math.max(Math.abs(a.x - t.x) - h, 0)
      const dy = Math.max(Math.abs(a.y - t.y) - h, 0)
      return Math.hypot(dx, dy) - (a.r || 0) * 0.5
    }
    return dist(a.x, a.y, t.x, t.y) - t.r - (a.r || 0) * 0.5
  }

  enemyNear(e, R) {
    let best = null, bd = 1e9
    for (const o of this.ents) {
      if (o.team === e.team || o.dead || o.inv) continue
      const d = this.edist(e, o) + (o.bld ? 40 : 0)
      if (d < R && d < bd) {
        bd = d
        best = o
      }
    }
    return best
  }

  hunt(u) {
    if ((u.huntT || 0) > this.time) return
    u.huntT = this.time + 2
    let best = null, bd = 1e9
    for (const o of this.ents) {
      if (o.team !== 0 || o.dead) continue
      const d = dist(u.x, u.y, o.x, o.y) * (o.bld ? 0.8 : 1)
      if (d < bd) {
        bd = d
        best = o
      }
    }
    if (best) {
      u.order = { t: 'amove' }
      this.goTo(u, best.x, best.y)
    }
  }

  weatherHeal(e, dt) {
    if (this.weather === 'blizzard') e.hp = Math.min(e.max, e.hp + 6 * dt)
    else if (this.weather === 'thaw' && e.hp > e.max * 0.4) {
      e.hp -= 2.5 * dt
      if (Math.random() < dt * 2) this.parts.push({ x: e.x + (Math.random() - 0.5) * e.r * 2, y: e.y - 10 - Math.random() * 20, vx: 0, vy: 20, gy: 160, life: 0.6, max: 0.6, size: 2, col: '#7cc6ff', kind: 'drop' })
    }
  }

  updUnit(u, dt) {
    const D = UNITS[u.type]
    u.cd -= dt
    u.flash -= dt
    u.atk -= dt
    if (D.hero) u.hp = Math.min(u.max, u.hp + 4 * dt)
    if (D.snowy) this.weatherHeal(u, dt)
    if (!u.path && this.solidAt(u.x, u.y)) {
      const f = this.nearFree(Math.floor(u.x / TILE), Math.floor(u.y / TILE))
      if (f) u.path = [{ x: (f[0] + 0.5) * TILE, y: (f[1] + 0.5) * TILE }]
    }
    if (u.order && u.order.t === 'attack') {
      if (u.order.e.dead) {
        u.order = null
        u.target = null
      } else u.target = u.order.e
    }
    const free = !u.order || u.order.t === 'amove' || u.order.t === 'guard'
    if (free && D.dmg && (u.calm || 0) < this.time) {
      u.scan -= dt
      if (u.scan <= 0) {
        u.scan = 0.3 + Math.random() * 0.2
        if (!u.target || u.target.dead || this.edist(u, u.target) > D.sight) u.target = this.enemyNear(u, D.sight)
      }
    }
    if (u.target && (u.target.dead || u.target.inv)) u.target = null
    if (u.home && u.target && !u.wave && dist(u.x, u.y, u.home.x, u.home.y) > 340) {
      u.target = null
      u.calm = this.time + 3
      u.order = { t: 'move' }
      this.goTo(u, u.home.x, u.home.y)
    }
    if (u.target) {
      this.fight(u, D, dt)
      return
    }
    const o = u.order
    if (o && (o.t === 'move' || o.t === 'amove')) {
      if (this.steer(u, dt)) {
        u.order = u.home && !u.wave ? { t: 'guard' } : null
        if (u.wave) this.hunt(u)
      } else this.unstick(u, dt)
      return
    }
    if (o && o.t === 'build') {
      this.doBuild(u, o.e, dt)
      return
    }
    if (o && o.t === 'chop') {
      this.chop(u, o, dt)
      return
    }
    if (u.path) this.steer(u, dt)
    else this.move(u, 0, 0, dt)
    if (D.builder && u.team === 0) {
      u.help = (u.help || 0) - dt
      if (u.help <= 0) {
        u.help = 1
        const site = this.ents.find(e => e.bld && e.team === 0 && !e.dead && (!e.built || e.hp < e.max * 0.8) && dist(e.x, e.y, u.x, u.y) < 230)
        if (site) u.order = { t: 'build', e: site }
      }
    }
    if (u.wave) this.hunt(u)
  }

  fight(u, D, dt) {
    const t = u.target
    const range = D.roller ? D.range + 5 + u.ball * 0.55 : D.range
    const d = this.edist(u, t)
    if (d <= range) {
      this.move(u, 0, 0, dt)
      u.path = null
      u.face = t.x < u.x ? -1 : 1
      if (u.cd <= 0) this.attack(u, t, D)
      return
    }
    u.rp = (u.rp || 0) - dt
    if (!u.path || u.rp <= 0) {
      u.rp = 0.6 + Math.random() * 0.4
      this.goTo(u, t.x, t.y)
    }
    this.steer(u, dt)
    const forced = u.order && u.order.t === 'attack'
    if (!forced && d > D.sight * 1.6) u.target = null
  }

  attack(u, t, D) {
    u.cd = D.rate * (0.9 + Math.random() * 0.2)
    u.atk = 0.2
    if (D.roller) return this.ram(u, t)
    if (D.melee) {
      if (D.splashMelee) this.splash(t.x, t.y, D.splashMelee, D.dmg, u.team, u, false)
      else this.hit(t, D.dmg, u, D.fire)
      sfx(u.team ? 'bite' : 'hit')
      this.puff(t.x, t.y - 10, u.team ? '#c9c2d4' : '#ffffff', 4)
      if (D.boss) {
        this.puff(t.x, t.y, '#ffffff', 14, 'dot', 120)
        sfx('thump')
      }
      return
    }
    this.shoot(u, t, D, u.x + u.face * 8, u.y - 18)
  }

  shoot(src, t, D, x, y) {
    const tx = t.x, ty = t.y - (t.unit ? 10 : 0)
    const d = dist(x, y, tx, ty)
    const speed = D.arc ? 260 : 430
    this.projs.push({ x, y, sx: x, sy: y, tx, ty, t, k: 0, dur: Math.max(0.12, d / speed), kind: D.proj, dmg: D.dmg, splash: D.splash || 0, fire: !!D.fire, arc: !!D.arc, team: src.team, src, rot: 0 })
    sfx(D.fire ? 'fire' : D.arc ? 'thump' : 'shoot')
  }

  ram(u, t) {
    const R = 24 + u.ball * 1.2
    const dmg = 12 + u.ball * 5
    for (const o of this.ents) {
      if (o.team === u.team || o.dead || !o.unit) continue
      const d = dist(o.x, o.y, t.x, t.y)
      if (d < R + o.r && d > 0.1 && !UNITS[o.type].boss) {
        o.vx += ((o.x - t.x) / d) * (60 + u.ball * 6)
        o.vy += ((o.y - t.y) / d) * (60 + u.ball * 6)
      }
    }
    const kills = this.splash(t.x, t.y, R, dmg, u.team, u, false)
    this.puff(t.x, t.y - 6, '#ffffff', 10 + Math.floor(u.ball), 'dot', 60 + u.ball * 6)
    sfx(u.ball > 10 ? 'boom' : 'pof')
    if (kills >= 5 && u.team === 0) unlock('beshbarmak')
    u.ball = 0
  }

  splash(x, y, R, dmg, team, src, fire) {
    let kills = 0
    for (const o of this.ents) {
      if (o.team === team || o.dead || o.inv) continue
      const d = o.bld ? this.edist({ x, y, r: 0 }, o) : dist(x, y, o.x, o.y) - o.r
      if (d < R) kills += this.hit(o, dmg * (1 - Math.max(0, d) / R * 0.5), src, fire)
    }
    return kills
  }

  hit(t, dmg, src, fire) {
    if (t.dead || t.inv) return 0
    const T = t.unit ? UNITS[t.type] : BLDS[t.type]
    let m = 1
    if (fire && T.snowy) {
      m = 2
      this.puff(t.x, t.y - 14, '#9ad6ff', 3, 'drop')
      sfx('melt')
    }
    t.hp -= dmg * m
    t.flash = 0.1
    if (t.team === 0 && t.type === 'tree' && this.time - (this.treeWarn ?? -99) > 12) {
      this.treeWarn = this.time
      this.say('treeHit')
      sfx('alarm')
    }
    if (t.hp <= 0) {
      this.kill(t, src)
      return 1
    }
    return 0
  }

  kill(e) {
    if (e.dead) return
    e.dead = true
    if (e.unit) {
      const D = UNITS[e.type]
      if (e.team === 1) {
        this.st.kills++
        this.st.score += D.value || 10
        sfx('squeak')
        this.puff(e.x, e.y - 10, '#a39cb0', 9, 'smoke')
        this.puff(e.x, e.y - 10, '#ffd34d', 5, 'star')
      } else {
        this.st.lost++
        sfx('toy')
        this.puff(e.x, e.y - 12, '#ffffff', 6, 'star')
        this.puff(e.x, e.y - 12, '#ff4d6d', 8, 'conf')
        if (e.type === 'nutcracker') {
          this.heroT = 20
          this.say('heroDown')
        }
      }
      if (D.boss) {
        for (let i = 0; i < 6; i++) setTimeout(() => this.boom(e.x + (Math.random() - 0.5) * 80, e.y - Math.random() * 60, 1.4), i * 150)
        this.shake = 1
      }
    } else {
      for (let y = e.ty; y < e.ty + e.size; y++) for (let x = e.tx; x < e.tx + e.size; x++) if (this.occ[y * this.W + x] === e.id) this.occ[y * this.W + x] = 0
      if (e.type === 'extractor') {
        const d = this.drifts.find(q => q.by === e.id)
        if (d) d.by = 0
      }
      this.boom(e.x, e.y, e.size * 0.6)
      if (e.team === 1) this.st.score += e.type === 'nest' ? 200 : 80
      else this.st.lost++
      this.shake = 0.5
    }
    this.sel = this.sel.filter(s => s !== e)
  }

  boom(x, y, s) {
    sfx('boom')
    this.puff(x, y, '#ffb347', Math.floor(10 * s), 'spark', 140 * s)
    this.puff(x, y, '#8a8aa0', Math.floor(8 * s), 'smoke', 50 * s)
    this.puff(x, y, '#ffffff', Math.floor(10 * s), 'dot', 120 * s)
    this.puff(x, y, '#ffd34d', Math.floor(8 * s), 'conf', 140 * s)
  }

  puff(x, y, col, n, kind = 'dot', spd = 50) {
    if (this.parts.length > 700) return
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = spd * (0.3 + Math.random() * 0.7)
      const life = kind === 'smoke' ? 0.9 + Math.random() * 0.5 : 0.4 + Math.random() * 0.5
      this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (kind === 'smoke' ? 20 : 30), gy: kind === 'smoke' ? -20 : kind === 'drop' ? 200 : 160, life, max: life, size: kind === 'smoke' ? 5 + Math.random() * 5 : 1.5 + Math.random() * 2, col, kind, rot: Math.random() * 6 })
    }
  }

  doBuild(u, b, dt) {
    if (b.dead || (b.built && b.hp >= b.max)) {
      u.order = null
      return
    }
    const d = this.edist(u, b)
    if (d > 22) {
      if (!u.path) this.goTo(u, b.x, b.y)
      this.steer(u, dt)
      this.unstick(u, dt)
      return
    }
    this.move(u, 0, 0, dt)
    u.path = null
    u.face = b.x < u.x ? -1 : 1
    u.anim += dt * 2
    if (Math.random() < dt * 4) this.puff(u.x + u.face * 10, u.y - 14, '#ffd34d', 1, 'spark', 40)
    if (!b.built) {
      const B = BLDS[b.type]
      b.prog = Math.min(1, b.prog + dt / B.time)
      b.hp = Math.min(b.max, b.hp + (b.max * 0.9 * dt) / B.time)
      if (b.prog >= 1) {
        b.built = true
        sfx('built')
        this.say('built', { name: b.type })
        this.puff(b.x, b.y, '#ffffff', 16, 'dot', 90)
        this.puff(b.x, b.y - b.r, '#ffd34d', 8, 'star', 80)
      }
    } else b.hp = Math.min(b.max, b.hp + 25 * dt)
  }

  updBld(b, dt) {
    const B = BLDS[b.type]
    b.flash -= dt
    if (!b.built && b.team === 1) {
      const T = B.time || 15
      b.prog = Math.min(1, b.prog + dt / T)
      b.hp = Math.min(b.max, b.hp + (b.max * 0.9 * dt) / T)
      if (Math.random() < dt * 3) this.puff(b.x + (Math.random() - 0.5) * 40, b.y, '#a39cb0', 1, 'smoke', 20)
      if (b.prog >= 1) b.built = true
    }
    if (!b.built) return
    if (B.snowy && b.team === 0) this.weatherHeal(b, dt)
    if (B.dmg) {
      b.cd -= dt
      b.scan -= dt
      if (b.scan <= 0) {
        b.scan = 0.3
        if (!b.target || b.target.dead || this.edist(b, b.target) > B.range) b.target = this.enemyNear(b, B.range)
      }
      if (b.target && !b.target.dead && b.cd <= 0) {
        b.cd = B.rate
        const s = this.sp[b.type]
        const off = s.muzzle || s.flame || [0, -b.r - 20]
        this.shoot(b, b.target, B, b.x + off[0], (b.ty + b.size) * TILE + off[1])
      }
    }
    if (b.queue.length) {
      b.qt += dt
      const type = b.queue[0]
      if (b.qt >= UNITS[type].time) {
        b.qt = 0
        b.queue.shift()
        const f = this.nearFree(Math.floor(b.x / TILE), b.ty + b.size, Math.floor(b.x / TILE), b.ty + b.size + 2)
        const x = f ? (f[0] + 0.5) * TILE : b.x, y = f ? (f[1] + 0.5) * TILE : b.y + b.r + 10
        const u = this.addUnit(type, 0, x, y)
        this.st.trained++
        sfx('ready')
        this.puff(x, y - 10, '#ffd34d', 6, 'star', 50)
        if (b.rally) {
          u.order = { t: 'amove' }
          this.goTo(u, b.rally.x + (Math.random() - 0.5) * 30, b.rally.y + (Math.random() - 0.5) * 30)
        } else {
          u.order = { t: 'move' }
          this.goTo(u, x + (Math.random() - 0.5) * 50, y + 30 + Math.random() * 20)
        }
      }
    }
    b.fx -= dt
    if (b.fx <= 0) {
      b.fx = 0.5 + Math.random() * 0.4
      const s = this.sp[b.type]
      const by = (b.ty + b.size) * TILE
      if (b.type === 'extractor') this.parts.push({ x: b.x + (Math.random() - 0.5) * 20, y: by - 58, vx: (Math.random() - 0.5) * 20, vy: -30, gy: 40, life: 1, max: 1, size: 2 + Math.random() * 2, col: '#ffffff', kind: 'dot' })
      if (b.type === 'workshop' && b.queue.length) this.parts.push({ x: b.x + s.smoke[0], y: by + s.smoke[1], vx: 8, vy: -25, gy: -6, life: 1.6, max: 1.6, size: 5, col: '#c8cbd8', kind: 'smoke' })
    }
  }

  separate() {
    const us = this.ents.filter(e => e.unit && !e.dead)
    for (let i = 0; i < us.length; i++) {
      const a = us[i]
      for (let j = i + 1; j < us.length; j++) {
        const b = us[j]
        const dx = b.x - a.x, dy = b.y - a.y
        const min = (a.r + b.r) * 0.85
        if (Math.abs(dx) > min || Math.abs(dy) > min) continue
        const d = Math.hypot(dx, dy)
        if (d >= min) continue
        const nx = d > 0.01 ? dx / d : Math.random() - 0.5, ny = d > 0.01 ? dy / d : Math.random() - 0.5
        const push = (min - d) * 0.5
        const wa = b.r * b.r / (a.r * a.r + b.r * b.r)
        const ax = a.x - nx * push * wa, ay = a.y - ny * push * wa
        const bx = b.x + nx * push * (1 - wa), by = b.y + ny * push * (1 - wa)
        if (!this.solidAt(ax, ay)) {
          a.x = ax
          a.y = ay
        }
        if (!this.solidAt(bx, by)) {
          b.x = bx
          b.y = by
        }
      }
    }
  }

  update(dt) {
    this.time += dt
    if (this.L.weather) {
      this.wT -= dt
      if (this.wT <= 0) {
        if (this.weather === 'blizzard') this.st.blizzards++
        this.wI = (this.wI + 1) % WEATHER.length
        this.wT = WEATHER[this.wI][1]
        this.weather = WEATHER[this.wI][0]
        this.say('w_' + this.weather)
        sfx('weather')
      }
    }
    const sp = 600 / this.cam.z
    const k = this.keys
    if (k.KeyW || k.ArrowUp) this.cam.y -= sp * dt
    if (k.KeyS || k.ArrowDown) this.cam.y += sp * dt
    if (k.KeyA || k.ArrowLeft) this.cam.x -= sp * dt
    if (k.KeyD || k.ArrowRight) this.cam.x += sp * dt
    this.clampCam()
    if (!this.over) {
      const mult = this.weather === 'blizzard' ? 1.8 : this.weather === 'thaw' ? 0.6 : 1
      let inc = 0
      for (const e of this.ents) {
        if (e.team !== 0 || !e.bld || !e.built) continue
        if (e.type === 'tree') inc += 3
        if (e.type === 'extractor') inc += e.lvl === 2 ? 10 : 5
      }
      this.income = inc * mult
      this.snow += this.income * dt
      this.st.snow += this.income * dt
    }
    const n = this.ents.length
    for (let i = 0; i < n; i++) {
      const e = this.ents[i]
      if (e.dead) continue
      if (e.unit) this.updUnit(e, dt)
      else this.updBld(e, dt)
    }
    this.separate()
    for (const p of this.projs) {
      p.k += dt / p.dur
      if (!p.arc && p.t && !p.t.dead) {
        p.tx = p.t.x
        p.ty = p.t.y - (p.t.unit ? 10 : 0)
      }
      const q = Math.min(1, p.k)
      p.gx = p.sx + (p.tx - p.sx) * q
      p.gy = p.sy + (p.ty - p.sy) * q
      p.x = p.gx
      p.y = p.gy - (p.arc ? Math.sin(q * Math.PI) * Math.min(150, p.dur * 95) : 0)
      p.rot += dt * 10
      if (p.kind === 'fire' && Math.random() < 0.6) this.parts.push({ x: p.x, y: p.y, vx: 0, vy: -10, gy: -10, life: 0.3, max: 0.3, size: 2.5, col: '#ff9a2a', kind: 'spark' })
      if (p.kind === 'shell' && Math.random() < 0.5) this.parts.push({ x: p.x, y: p.y, vx: 0, vy: 0, gy: -10, life: 0.5, max: 0.5, size: 3, col: '#d8dbe6', kind: 'smoke' })
      if (p.k >= 1) {
        p.done = true
        if (p.splash) this.splash(p.tx, p.ty, p.splash, p.dmg, p.team, p.src, p.fire)
        else if (p.t && !p.t.dead) this.hit(p.t, p.dmg, p.src, p.fire)
        if (p.kind === 'fire') this.puff(p.tx, p.ty, '#ff8a2a', 6, 'spark', 50)
        else if (p.kind === 'shell') {
          this.puff(p.tx, p.ty, '#ffffff', 10, 'dot', 90)
          this.puff(p.tx, p.ty, '#ff4d6d', 8, 'conf', 110)
          sfx('boom')
        } else if (p.kind === 'cheese') {
          this.puff(p.tx, p.ty, '#ffd23f', 10, 'dot', 80)
          sfx('thump')
        } else {
          this.puff(p.tx, p.ty, '#ffffff', p.kind === 'bigsnow' ? 10 : 5, 'dot', p.kind === 'bigsnow' ? 80 : 50)
          sfx('pof')
        }
      }
    }
    this.projs = this.projs.filter(p => !p.done)
    for (const p of this.parts) {
      p.life -= dt
      p.vy += p.gy * dt
      p.vx *= 0.97
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.rot += dt * 8
    }
    this.parts = this.parts.filter(p => p.life > 0)
    for (const t of this.texts) {
      t.t -= dt
      t.y -= 22 * dt
    }
    this.texts = this.texts.filter(t => t.t > 0)
    for (const m of this.marks) m.t -= dt
    this.marks = this.marks.filter(m => m.t > 0)
    this.ents = this.ents.filter(e => !e.dead)
    for (const d of this.decor) {
      if (d.type === 'cache' && !d.done) {
        let ours = false, foes = false
        for (const e of this.ents) {
          if (!e.unit || Math.hypot(e.x - d.x, (e.y - d.y) / 0.6) > d.rad) continue
          if (e.team === 0) ours = true
          else foes = true
        }
        d.ours = ours
        d.foes = foes
        if (ours && !foes) d.p = Math.min(1, d.p + dt / 5)
        else if (!ours) d.p = Math.max(0, d.p - dt / 10)
        if (d.p >= 1) {
          d.done = true
          const [s, w] = [[250, 0], [0, 150], [150, 100]][d.prize]
          this.snow += s
          this.wood += w
          this.st.snow += s
          this.st.wood += w
          if (s) this.text(d.x, d.y - 52, `+${s} ❄`, '#ffd34d')
          if (w) this.text(d.x, d.y - (s ? 32 : 52), `+${w}`, '#e8b46a')
          this.puff(d.x, d.y - 16, '#ffd34d', 18, 'star', 90)
          this.puff(d.x, d.y - 16, '#ff3b5c', 14, 'conf', 110)
          this.say('gift')
          sfx('coin')
        }
        continue
      }
      if (!d.egg) continue
      if (this.ents.some(e => e.unit && e.team === 0 && dist(e.x, e.y, d.x, d.y) < 110)) {
        d.egg = false
        this.snow += 300
        this.text(d.x, d.y - 70, '+300 ❄', '#ffd34d')
        this.say('yurt')
        sfx('coin')
        unlock('yurt')
      }
    }
    if (this.heroT > 0) {
      this.heroT -= dt
      if (this.heroT <= 0 && this.tree && !this.tree.dead) {
        const f = this.nearFree(this.tree.tx + 4, this.tree.ty + 1)
        if (f) {
          const u = this.addUnit('nutcracker', 0, (f[0] + 0.5) * TILE, (f[1] + 0.5) * TILE)
          this.puff(u.x, u.y - 20, '#ffd34d', 14, 'star', 80)
          this.say('heroBack')
          sfx('built')
        }
      }
    }
    if (!this.over) {
      this.updAI(dt)
      this.updKing(dt)
      this.tutor()
      this.achT -= dt
      if (this.achT <= 0) {
        this.achT = 1
        this.checkAch()
      }
      this.check()
    }
    this.fogT -= dt
    if (this.fogT <= 0) {
      this.fogT = 0.2
      this.reveal()
    }
    this.fadeT -= dt
    if (this.fadeT <= 0) {
      this.fadeT = 0.4
      const tg = this.tg
      tg.globalCompositeOperation = 'destination-out'
      tg.fillStyle = `rgba(0,0,0,${this.weather === 'blizzard' ? 0.12 : 0.04})`
      tg.fillRect(0, 0, this.trk.width, this.trk.height)
      tg.globalCompositeOperation = 'source-over'
    }
    if (this.banner) {
      this.banner.t -= dt
      if (this.banner.t <= 0) this.banner = null
    }
    if (this.shake > 0) this.shake -= dt
  }

  aiBuild() {
    const A = this.ai
    const srcs = this.ents.filter(e => e.bld && e.team === 1 && (e.type === 'nest' || e.type === 'castle'))
    if (!srcs.length) return
    const own = type => this.ents.filter(e => e.team === 1 && e.type === type).length
    let pick = null
    for (const [type, x, y] of this.spots) {
      if (!this.blockedFoot(x, y, 2, false) && !this.nearMine(x, y)) {
        pick = [type, x, y]
        break
      }
    }
    if (!pick) {
      const towers = own('ctower'), cheese = own('cheese')
      const type = cheese < 1 + Math.floor(A.n / 4) && Math.random() < 0.4 ? 'cheese' : towers < this.L.ctowers.length + 1 + Math.floor(A.n / 3) ? 'ctower' : null
      if (!type) return
      const src = srcs[Math.floor(Math.random() * srcs.length)]
      const t = this.tree || src
      const d = Math.max(1, dist(src.x, src.y, t.x, t.y))
      const dx = (t.x - src.x) / d, dy = (t.y - src.y) / d
      for (let k = 0; k < 25 && !pick; k++) {
        const f = type === 'ctower' ? 4 + Math.random() * 6 : -1 - Math.random() * 3
        const side = (Math.random() - 0.5) * 12
        const tx = Math.round(src.x / TILE + dx * f - dy * side - 1), ty = Math.round(src.y / TILE + dy * f + dx * side - 1)
        if (!this.blockedFoot(tx, ty, 2, false) && !this.nearMine(tx, ty)) pick = [type, tx, ty]
      }
    }
    if (!pick) return
    const [type, tx, ty] = pick
    const b = this.addBld(type, 1, tx, ty, false)
    const src = srcs.reduce((a, c) => (dist(c.x, c.y, b.x, b.y) < dist(a.x, a.y, b.x, b.y) ? c : a))
    for (let i = 0; i < 2; i++) {
      const f = this.nearFree(Math.floor(src.x / TILE), src.ty + src.size)
      if (!f) break
      const u = this.addUnit('mouse', 1, (f[0] + 0.5) * TILE, (f[1] + 0.5) * TILE)
      u.home = { x: b.x + (i ? 40 : -40), y: b.y + b.r + 20 }
      u.order = { t: 'move' }
      this.goTo(u, u.home.x, u.home.y)
    }
    if (this.tileFlag(this.vis, b.x, b.y)) this.say('foeBuilds')
  }

  nearMine(tx, ty) {
    const x = (tx + 1) * TILE, y = (ty + 1) * TILE
    return this.ents.some(e => e.team === 0 && e.bld && dist(e.x, e.y, x, y) < 300)
  }

  updAI(dt) {
    const A = this.ai
    if (!A) return
    if (A.build) {
      A.bt -= dt
      if (A.bt <= 0) {
        A.bt = A.build
        this.aiBuild()
      }
    }
    A.t -= dt
    if (A.t <= 8 && !A.warned) {
      A.warned = true
      this.say('waveSoon')
      sfx('horn')
    }
    if (A.t > 0) return
    A.warned = false
    A.t = Math.max(16, A.every * Math.pow(0.96, A.n))
    const srcs = this.ents.filter(e => e.bld && e.team === 1 && (e.type === 'nest' || e.type === 'castle'))
    if (!srcs.length) return
    const cheese = this.ents.filter(e => e.type === 'cheese' && e.built).length
    let budget = A.base + A.n * A.step + cheese * 60
    const pool = A.pool.filter(p => A.n >= p[1]).map(p => p[0])
    const list = []
    while (budget >= 40 && list.length < 40) {
      const opts = pool.filter(p => ECOST[p] <= budget)
      if (!opts.length) break
      const p = opts[Math.floor(Math.random() * opts.length)]
      list.push(p)
      budget -= ECOST[p]
    }
    list.forEach((type, i) => {
      const s = srcs[i % srcs.length]
      const f = this.nearFree(Math.floor(s.x / TILE) + Math.floor((Math.random() - 0.5) * 4), s.ty + s.size + Math.floor(Math.random() * 2))
      if (!f) return
      const u = this.addUnit(type, 1, (f[0] + 0.5) * TILE, (f[1] + 0.5) * TILE, { wave: true })
      this.puff(u.x, u.y - 8, '#5a4a52', 4, 'smoke')
      this.hunt(u)
    })
    A.n++
    this.st.waves = A.n
    if (this.L.win === 'endless') this.say('waveN', { n: A.n })
    if (this.L.win === 'endless' && A.n >= 10) unlock('endless10')
  }

  updKing(dt) {
    const k = this.king
    if (!k || k.dead) return
    if (!k.awake) {
      const near = this.ents.some(e => e.team === 0 && e.unit && dist(e.x, e.y, k.x, k.y) < 380)
      const castleHurt = this.castle && (this.castle.dead || this.castle.hp < this.castle.max * 0.7)
      if (near || castleHurt || this.time > this.L.kingTime) {
        k.awake = true
        k.wave = true
        k.home = null
        k.order = null
        this.say('kingWakes')
        sfx('roar')
        this.shake = 0.8
        this.hunt(k)
      }
      return
    }
    k.sum -= dt
    if (k.sum <= 0) {
      k.sum = 16
      for (let i = 0; i < 3; i++) {
        const u = this.addUnit('mouse', 1, k.x + (Math.random() - 0.5) * 60, k.y + 20 + Math.random() * 20, { wave: true })
        this.puff(u.x, u.y - 8, '#6a2a8a', 6, 'smoke')
        this.hunt(u)
      }
    }
  }

  tutor() {
    if (this.tut < 0) return
    const has = (type, built) => this.ents.some(e => e.team === 0 && e.type === type && (!built || e.built))
    if (this.tut === 0 && this.sel.some(e => e.type === 'bear')) this.tut = 1
    else if (this.tut === 1 && has('extractor')) this.tut = 2
    else if (this.tut === 2 && has('extractor', true)) this.tut = 3
    else if (this.tut === 3 && this.wood >= BLDS.workshop.wood) this.tut = 4
    else if (this.tut === 4 && has('workshop', true)) this.tut = 5
    else if (this.tut === 5 && this.st.trained >= 3) this.tut = 6
  }

  tutPoint() {
    const t = this.tut
    const bear = this.ents.find(e => e.type === 'bear' && e.team === 0)
    const bearSel = this.sel.some(e => e.type === 'bear')
    if ((t === 0 || ((t === 1 || t === 3 || t === 4) && !bearSel)) && bear) return { x: bear.x, y: bear.y - 34 }
    if (t === 3 && bear && !(bear.order && bear.order.t === 'chop')) {
      const f = this.decor.filter(d => d.type === 'fir').sort((a, b) => dist(a.x, a.y, bear.x, bear.y) - dist(b.x, b.y, bear.x, bear.y))[0]
      if (f) return { x: f.x, y: f.y - 70 }
    }
    if (t === 1) {
      const d = this.drifts.find(q => !q.by)
      if (d) return { x: d.x, y: d.y - 34 }
    }
    if (t === 5) {
      const w = this.ents.find(e => e.type === 'workshop' && e.team === 0)
      if (w && !this.sel.includes(w)) return { x: w.x, y: (w.ty) * TILE - 70 }
    }
    if (t === 6) {
      const n = this.ents.find(e => e.type === 'nest')
      if (n) return { x: n.x, y: n.ty * TILE - 30 }
    }
    return null
  }

  checkAch() {
    const mine = this.ents.filter(e => e.team === 0)
    if (this.st.snow >= 100) unlock('first_snow')
    if (store.get().snowTotal + this.st.snow >= 5000) unlock('miner')
    if (mine.filter(e => e.type === 'extractor' && e.built).length >= 6) unlock('terricon')
    if (mine.filter(e => e.unit).length >= 30) unlock('baiterek')
    if (mine.filter(e => e.type === 'tower' && e.built).length >= 5) unlock('bauyrsak')
    if (this.st.ice >= 3000) unlock('medeu')
    if (this.st.blizzards >= 3) unlock('blizzard')
  }

  check() {
    if (!this.ents.some(e => e.team === 0 && e.type === 'tree')) return this.end(false)
    const w = this.L.win
    const nests = this.ents.some(e => e.team === 1 && (e.type === 'nest' || e.type === 'castle') && !e.inv)
    if (w === 'nests' && !nests) this.end(true)
    if (w === 'survive' && (this.time >= this.L.survive || !nests)) this.end(true)
    if (w === 'king' && this.king.dead) this.end(true)
  }

  end(win) {
    this.over = true
    this.win = win
    this.sel = []
    this.placing = null
    const L = this.L
    let score = this.st.score + Math.floor(this.st.snow / 10)
    if (L.win === 'endless') score += this.st.waves * 150 + Math.floor(this.time)
    else if (win) score += 1000 + Math.max(0, Math.floor((L.par - this.time) * 3)) + Math.max(0, 300 - this.st.lost * 15)
    sfx(win ? 'win' : 'lose')
    if (win && L.id === 'eve') unlock('tutorial')
    if (win && L.id === 'terricons') unlock('shakhter')
    if (win && L.id === 'king') unlock('nutcracker')
    this.checkAch()
    const s = store.get()
    store.set({ snowTotal: s.snowTotal + this.st.snow, done: win ? { ...s.done, [L.id]: true } : s.done })
    const res = { ...this.st, win, score, level: this.index, id: L.id, time: this.time, endless: L.win === 'endless' }
    if (win) for (let i = 0; i < 5; i++) setTimeout(() => this.tree && this.puff(this.tree.x + (Math.random() - 0.5) * 300, this.tree.y - 100 - Math.random() * 100, LIGHTS[i % 4], 20, 'conf', 160), i * 250)
    this.endT = setTimeout(() => this.hooks.onEnd(res), 2200)
  }

  say(key, vars, t = 4) {
    this.banner = { key, vars, t, id: ++this.bannerId }
  }

  text(x, y, s, col) {
    this.texts.push({ x, y, s, col, t: 1.6 })
  }

  mark(x, y, col) {
    this.marks.push({ x, y, col, t: 0.6 })
  }

  world(sx, sy) {
    return { x: this.cam.x + sx / this.cam.z, y: this.cam.y + sy / this.cam.z }
  }

  reveal() {
    const W = this.W, H = this.H
    this.vis.fill(0)
    for (const e of this.ents) {
      if (e.team !== 0 || e.dead) continue
      const R = (e.unit ? UNITS[e.type].sight + 30 : e.type === 'tree' ? 330 : 210) / TILE
      const cx = e.x / TILE, cy = e.y / TILE
      const y0 = Math.max(0, Math.floor(cy - R)), y1 = Math.min(H - 1, Math.ceil(cy + R))
      const x0 = Math.max(0, Math.floor(cx - R)), x1 = Math.min(W - 1, Math.ceil(cx + R))
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 > R * R) continue
          this.vis[y * W + x] = 1
          this.seen[y * W + x] = 1
        }
      }
    }
    const k = 8 / TILE
    const circles = []
    for (const e of this.ents) {
      if (e.team !== 0 || e.dead) continue
      circles.push([e.x * k, e.y * k, (e.unit ? UNITS[e.type].sight + 30 : e.type === 'tree' ? 330 : 210) * k])
    }
    const soft = (g, [x, y, r]) => {
      const gr = g.createRadialGradient(x, y, r * 0.55, x, y, r)
      gr.addColorStop(0, 'rgba(255,255,255,1)')
      gr.addColorStop(1, 'rgba(255,255,255,0)')
      g.fillStyle = gr
      g.fillRect(x - r, y - r, r * 2, r * 2)
    }
    const mg = this.mem.getContext('2d')
    mg.globalCompositeOperation = 'lighten'
    for (const c of circles) soft(mg, c)
    const fg = this.fog.getContext('2d')
    fg.globalCompositeOperation = 'source-over'
    fg.clearRect(0, 0, this.fog.width, this.fog.height)
    fg.fillStyle = 'rgba(6,10,28,0.96)'
    fg.fillRect(0, 0, this.fog.width, this.fog.height)
    fg.globalCompositeOperation = 'destination-out'
    fg.globalAlpha = 0.52
    fg.drawImage(this.mem, 0, 0)
    fg.globalAlpha = 1
    for (const c of circles) soft(fg, c)
    fg.globalCompositeOperation = 'source-over'
  }

  tileFlag(arr, x, y) {
    const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE)
    if (tx < 0 || ty < 0 || tx >= this.W || ty >= this.H) return false
    return arr[ty * this.W + tx] === 1
  }

  shown(e) {
    if (e.team === 0) return true
    if (e.unit || !e.built) return this.tileFlag(this.vis, e.x, e.y)
    return this.tileFlag(this.seen, e.x, e.y)
  }

  entAt(x, y) {
    let best = null, by = -1e9
    for (const e of this.ents) {
      if (e.dead || !this.shown(e)) continue
      const hit = e.unit
        ? dist(x, y, e.x, e.y - e.r * 0.8) < e.r + 10
        : x > e.tx * TILE && x < (e.tx + e.size) * TILE && y > e.ty * TILE - e.size * 14 && y < (e.ty + e.size) * TILE
      const score = e.y + (e.unit ? 1000 : 0)
      if (hit && score > by) {
        by = score
        best = e
      }
    }
    return best
  }

  selectBox(b) {
    const a = this.world(Math.min(b.x0, b.x1), Math.min(b.y0, b.y1))
    const c = this.world(Math.max(b.x0, b.x1), Math.max(b.y0, b.y1))
    const inside = e => e.x > a.x && e.x < c.x && e.y - 8 > a.y && e.y - 8 < c.y
    const units = this.ents.filter(e => e.team === 0 && e.unit && inside(e))
    if (units.length) this.sel = units
    else {
      const b2 = this.ents.find(e => e.team === 0 && e.bld && inside(e))
      this.sel = b2 ? [b2] : []
    }
    if (this.sel.length) sfx('select')
  }

  selectArmy() {
    this.sel = this.ents.filter(e => e.team === 0 && e.unit && e.type !== 'bear')
    if (this.sel.length) sfx('select')
  }

  selectType(e) {
    const a = this.world(0, 0), c = this.world(this.vw, this.vh)
    this.sel = this.ents.filter(o => o.team === 0 && o.type === e.type && o.x > a.x && o.x < c.x && o.y > a.y && o.y < c.y)
  }

  pick(id) {
    const e = this.sel.find(u => u.id === id)
    if (e) this.sel = [e]
  }

  stop() {
    for (const u of this.sel) {
      if (!u.unit) continue
      u.order = null
      u.target = null
      u.path = null
    }
  }

  focus() {
    const t = this.sel[0] || this.tree
    if (!t) return
    this.cam.x = t.x - this.vw / this.cam.z / 2
    this.cam.y = t.y - (this.vh - this.hudBox().h) / this.cam.z / 2
    this.clampCam()
  }

  command(wx, wy, attackMove) {
    const units = this.sel.filter(e => e.unit && e.team === 0)
    const t = this.entAt(wx, wy)
    if (!units.length) {
      const b = this.sel[0]
      if (b && b.bld && BLDS[b.type].trains) {
        b.rally = { x: wx, y: wy }
        this.mark(wx, wy, '#7dffb0')
        sfx('order')
      }
      return
    }
    if (t && t.team === 1 && !t.inv) {
      for (const u of units) {
        u.order = { t: 'attack', e: t }
        u.target = t
        u.path = null
      }
      this.mark(t.x, t.y, '#ff5a6a')
      sfx('order')
      this.amove = false
      return
    }
    if (t && t.team === 0 && t.bld && (!t.built || t.hp < t.max)) {
      const bears = units.filter(u => UNITS[u.type].builder)
      if (bears.length) {
        for (const u of bears) {
          u.order = { t: 'build', e: t }
          u.target = null
          u.path = null
        }
        this.mark(t.x, t.y, '#ffd34d')
        sfx('order')
        return
      }
    }
    const fir = !t && this.firAt(wx, wy)
    const lumber = fir ? units.filter(u => UNITS[u.type].builder) : []
    if (lumber.length) {
      for (const u of lumber) {
        u.order = { t: 'chop', f: fir }
        u.target = null
        u.path = null
      }
      this.mark(fir.x, fir.y - 12, '#e8b46a')
      sfx('order')
      if (lumber.length === units.length) return
    }
    const am = attackMove || this.amove
    const k = Math.ceil(Math.sqrt(units.length))
    units.filter(u => !lumber.includes(u)).forEach((u, i) => {
      const ox = ((i % k) - (k - 1) / 2) * 26, oy = (Math.floor(i / k) - (k - 1) / 2) * 26
      u.order = { t: am ? 'amove' : 'move' }
      u.target = null
      u.skN = 0
      this.goTo(u, wx + ox, wy + oy)
    })
    this.mark(wx, wy, am ? '#ffb347' : '#7dffb0')
    sfx('order')
    this.amove = false
  }

  ghost() {
    if (!this.placing || !this.gpos) return null
    const type = this.placing
    const s = BLDS[type].size
    const w = this.gpos
    if (type === 'extractor') {
      let best = null, bd = 110
      for (const d of this.drifts) {
        const dd = dist(d.x, d.y, w.x, w.y)
        if (!d.by && dd < bd) {
          bd = dd
          best = d
        }
      }
      if (best) return { type, tx: best.tx, ty: best.ty, ok: !this.blockedFoot(best.tx, best.ty, 2, true), drift: best }
      return { type, tx: Math.round(w.x / TILE - 1), ty: Math.round(w.y / TILE - 1), ok: false }
    }
    const tx = Math.round(w.x / TILE - s / 2), ty = Math.round(w.y / TILE - s / 2)
    return { type, tx, ty, ok: !this.blockedFoot(tx, ty, s, false) }
  }

  blockedFoot(tx, ty, s, onDrift) {
    for (let y = ty; y < ty + s; y++) {
      for (let x = tx; x < tx + s; x++) {
        if (this.solid(x, y)) return true
        if (!onDrift && this.drifts.some(d => !d.by && x >= d.tx && x < d.tx + 2 && y >= d.ty && y < d.ty + 2)) return true
      }
    }
    for (const e of this.ents) {
      if (e.unit && e.team === 1 && e.x > tx * TILE - 8 && e.x < (tx + s) * TILE + 8 && e.y > ty * TILE - 8 && e.y < (ty + s) * TILE + 8) return true
    }
    return false
  }

  startPlace(type) {
    const no = this.afford(BLDS[type])
    if (no) {
      this.say(no)
      sfx('error')
      return
    }
    this.placing = type
    this.amove = false
    if (this.touch) this.gpos = this.world(this.vw / 2, this.vh / 2)
    sfx('click')
  }

  place() {
    const gh = this.ghost()
    if (!gh) return
    const B = BLDS[gh.type]
    if (!gh.ok) {
      this.say(gh.type === 'extractor' && !gh.drift ? 'needDrift' : 'badPlace')
      sfx('error')
      return
    }
    const no = this.afford(B)
    if (no) {
      this.say(no)
      sfx('error')
      return
    }
    this.pay(B)
    const b = this.addBld(gh.type, 0, gh.tx, gh.ty, false)
    if (gh.drift) gh.drift.by = b.id
    for (const u of this.ents) {
      if (u.unit && u.team === 0 && u.x > b.tx * TILE - 4 && u.x < (b.tx + b.size) * TILE + 4 && u.y > b.ty * TILE - 4 && u.y < (b.ty + b.size) * TILE + 4) {
        const f = this.nearFree(b.tx + b.size, b.ty + b.size)
        if (f) {
          u.order = { t: 'move' }
          u.path = [{ x: (f[0] + 0.5) * TILE, y: (f[1] + 0.5) * TILE }]
        }
      }
    }
    const bears = this.sel.filter(u => u.unit && UNITS[u.type].builder)
    for (const u of bears) {
      u.order = { t: 'build', e: b }
      u.path = null
      u.target = null
    }
    sfx('place')
    this.puff(b.x, b.y, '#ffffff', 10, 'dot', 60)
    if (gh.type !== 'wall' && !this.keys.ShiftLeft && !this.keys.ShiftRight) this.placing = null
  }

  train(type) {
    const b = this.sel[0]
    if (!b || !b.bld || !b.built) return
    if (b.queue.length >= 6) return
    const U = UNITS[type]
    const no = this.afford(U)
    if (no) {
      this.say(no)
      sfx('error')
      return
    }
    this.pay(U)
    b.queue.push(type)
    sfx('click')
  }

  unqueue(i) {
    const b = this.sel[0]
    if (!b || !b.bld || !b.queue[i]) return
    this.pay(UNITS[b.queue[i]], -1)
    b.queue.splice(i, 1)
    if (i === 0) b.qt = 0
    sfx('click')
  }

  upgrade() {
    const b = this.sel[0]
    if (!b || b.type !== 'extractor' || b.lvl !== 1 || !b.built) return
    const up = { cost: BLDS.extractor.upgrade, wood: BLDS.extractor.upWood }
    const no = this.afford(up)
    if (no) {
      this.say(no)
      sfx('error')
      return
    }
    this.pay(up)
    b.lvl = 2
    b.max += 250
    b.hp += 250
    sfx('built')
    this.puff(b.x, b.y - 30, '#ffd34d', 10, 'star', 70)
  }

  snap() {
    const sel = this.sel
    let panel = null
    if (sel.length) {
      const e = sel[0]
      const types = {}
      for (const s of sel) types[s.type] = (types[s.type] || 0) + 1
      const one = sel.length === 1
      panel = {
        main: e.type,
        count: sel.length,
        types,
        hp: Math.ceil(sel.reduce((a, s) => a + s.hp, 0)),
        max: Math.ceil(sel.reduce((a, s) => a + s.max, 0)),
        bld: !!e.bld,
        built: e.bld ? e.built : true,
        prog: e.bld ? e.prog : 1,
        build: sel.some(s => s.type === 'bear'),
        train: one && e.bld && e.built ? BLDS[e.type].trains || null : null,
        queue: one && e.bld ? e.queue.slice() : null,
        qp: one && e.bld && e.queue.length ? e.qt / UNITS[e.queue[0]].time : 0,
        upgrade: one && e.type === 'extractor' && e.built && e.lvl === 1,
        lvl: e.lvl || 1,
        ball: e.type === 'roller' ? Math.round(e.ball) : null,
        list: sel.length > 1 ? sel.slice(0, 16).map(u => ({ id: u.id, type: u.type, k: u.hp / u.max })) : null,
      }
    }
    const L = this.L
    let obj = null
    if (L.win === 'nests') obj = { key: 'obj_nests', n: this.ents.filter(e => e.type === 'nest' && e.team === 1).length }
    if (L.win === 'survive') obj = { key: 'obj_survive', n: Math.max(0, Math.ceil(L.survive - this.time)) }
    if (L.win === 'king') obj = { key: 'obj_king' }
    if (L.win === 'endless') obj = { key: 'obj_endless', n: this.st.waves }
    const k = this.king
    return {
      snow: Math.floor(this.snow),
      wood: Math.floor(this.wood),
      income: Math.round(this.income * 10) / 10,
      weather: this.weather,
      wLeft: this.L.weather ? Math.ceil(this.wT) : null,
      time: Math.floor(this.time),
      obj,
      wave: this.ai && this.ents.some(e => e.team === 1 && (e.type === 'nest' || e.type === 'castle')) ? Math.ceil(this.ai.t) : null,
      panel,
      tut: this.tut,
      banner: this.banner ? { key: this.banner.key, vars: this.banner.vars, id: this.banner.id } : null,
      placing: this.placing,
      amove: this.amove,
      boxMode: this.boxMode,
      boss: k && !k.dead && k.awake ? { hp: k.hp, max: k.max } : null,
      kills: this.st.kills,
      touch: this.touch,
      paused: this.paused,
    }
  }

  loop = now => {
    if (this.dead) return
    const dt = Math.min(0.05, (now - this.last) / 1000)
    this.last = now
    if (!this.paused) this.update(dt)
    this.render(this.paused ? 0 : dt)
    this.hudT -= dt
    if (this.hudT <= 0) {
      this.hudT = 0.12
      this.hooks.onHud(this.snap())
    }
    this.raf = requestAnimationFrame(this.loop)
  }

  clampCam() {
    const c = this.cam
    const vw = this.vw / c.z, vh = this.vh / c.z
    const mw = this.W * TILE, mh = this.H * TILE
    c.x = vw > mw + 200 ? (mw - vw) / 2 : clamp(c.x, -100, mw - vw + 100)
    const pb = this.hudBox().h / c.z
    c.y = vh > mh + 200 ? (mh - vh) / 2 : clamp(c.y, -100, mh - vh + 100 + pb)
  }

  zoomAt(sx, sy, z) {
    const w = this.world(sx, sy)
    this.cam.z = clamp(z, this.touch ? 0.36 : 0.42, 2)
    this.cam.x = w.x - sx / this.cam.z
    this.cam.y = w.y - sy / this.cam.z
    this.clampCam()
  }

  resize = () => {
    this.dpr = Math.min(2, window.devicePixelRatio || 1)
    this.vw = this.cv.clientWidth || window.innerWidth
    this.vh = this.cv.clientHeight || window.innerHeight
    this.cv.width = Math.round(this.vw * this.dpr)
    this.cv.height = Math.round(this.vh * this.dpr)
    if (!this.sized) {
      this.sized = true
      this.cam.z = this.vw < 700 ? 0.75 : clamp(this.vw / 1100, 1, 1.45)
      this.focus()
    }
    this.clampCam()
  }

  hudBox() {
    return this.vw < 760 ? { h: 132, left: 116 } : { h: 158, left: 200 }
  }

  miniRect() {
    const cw = this.mc ? this.mc.clientWidth : 1, ch = this.mc ? this.mc.clientHeight : 1
    let w = cw
    let h = (w * this.H) / this.W
    if (h > ch) {
      h = ch
      w = (h * this.W) / this.H
    }
    return { x: (cw - w) / 2, y: (ch - h) / 2, w, h }
  }

  miniJump(x, y) {
    const m = this.miniRect()
    const wx = ((x - m.x) / m.w) * this.W * TILE, wy = ((y - m.y) / m.h) * this.H * TILE
    this.cam.x = wx - this.vw / this.cam.z / 2
    this.cam.y = wy - (this.vh - this.hudBox().h) / this.cam.z / 2
    this.clampCam()
  }

  md = e => {
    this.mc.setPointerCapture(e.pointerId)
    this.miniDrag = true
    this.miniJump(e.offsetX, e.offsetY)
  }

  mm = e => {
    if (this.miniDrag) this.miniJump(e.offsetX, e.offsetY)
  }

  mu = () => {
    this.miniDrag = false
  }

  click(w, shift) {
    if (this.amove) {
      this.command(w.x, w.y, true)
      return
    }
    const e = this.entAt(w.x, w.y)
    const now = performance.now()
    if (e && e.team === 0) {
      if (now - (this.lastClick || 0) < 320 && this.lastE === e && e.unit) this.selectType(e)
      else if (shift) this.sel = this.sel.includes(e) ? this.sel.filter(s => s !== e) : [...this.sel, e]
      else this.sel = [e]
      sfx('select')
    } else if (!shift) this.sel = []
    this.lastClick = now
    this.lastE = e
  }

  tap(w) {
    if (this.placing) {
      this.gpos = w
      return
    }
    if (this.amove) {
      this.command(w.x, w.y, true)
      return
    }
    const e = this.entAt(w.x, w.y)
    const units = this.sel.filter(s => s.unit)
    const now = performance.now()
    if (e && e.team === 0) {
      if (units.length && e.bld && (!e.built || e.hp < e.max) && units.some(u => UNITS[u.type].builder) && !this.sel.includes(e)) {
        this.command(w.x, w.y)
        return
      }
      if (now - (this.lastClick || 0) < 350 && this.lastE === e && e.unit) this.selectType(e)
      else this.sel = [e]
      this.lastClick = now
      this.lastE = e
      sfx('select')
      return
    }
    const first = this.sel[0]
    if (units.length || (first && first.bld && BLDS[first.type].trains)) {
      this.command(w.x, w.y)
      return
    }
    this.sel = []
  }

  pd = e => {
    const x = e.offsetX, y = e.offsetY
    this.cv.setPointerCapture(e.pointerId)
    const p = { x, y, sx: x, sy: y, moved: false, type: e.pointerType, btn: e.button }
    this.ptr.set(e.pointerId, p)
    if (this.paused || this.over) return
    if (e.pointerType === 'mouse') {
      if (e.button === 2) {
        if (this.placing) this.placing = null
        else if (this.amove) this.amove = false
        else {
          const w = this.world(x, y)
          this.command(w.x, w.y)
        }
        p.done = true
      } else if (e.button === 1) p.pan = true
      else if (e.button === 0) {
        if (this.placing) {
          this.gpos = this.world(x, y)
          this.place()
          p.done = true
        } else this.box = { x0: x, y0: y, x1: x, y1: y, on: false }
      }
    } else if (this.ptr.size === 2) {
      this.box = null
      const [a, b] = [...this.ptr.values()]
      this.pinch = { d: dist(a.x, a.y, b.x, b.y), z: this.cam.z }
    }
  }

  pm = e => {
    const x = e.offsetX, y = e.offsetY
    this.mouse = { x, y }
    if (e.pointerType === 'mouse' && this.placing) this.gpos = this.world(x, y)
    const p = this.ptr.get(e.pointerId)
    if (!p) return
    const dx = x - p.x, dy = y - p.y
    p.x = x
    p.y = y
    if (dist(x, y, p.sx, p.sy) > 9) p.moved = true
    if (p.type === 'mouse') {
      if (p.pan) {
        this.cam.x -= dx / this.cam.z
        this.cam.y -= dy / this.cam.z
      } else if (this.box) {
        this.box.x1 = x
        this.box.y1 = y
        if (p.moved) this.box.on = true
      }
      return
    }
    if (this.ptr.size >= 2 && this.pinch) {
      const [a, b] = [...this.ptr.values()]
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2
      this.zoomAt(mx, my, (this.pinch.z * dist(a.x, a.y, b.x, b.y)) / this.pinch.d)
      this.cam.x -= dx / this.cam.z / 2
      this.cam.y -= dy / this.cam.z / 2
      this.pinching = true
      return
    }
    if (!p.moved) return
    if (this.boxMode) {
      if (!this.box) this.box = { x0: p.sx, y0: p.sy }
      this.box.x1 = x
      this.box.y1 = y
      this.box.on = true
    } else {
      this.cam.x -= dx / this.cam.z
      this.cam.y -= dy / this.cam.z
    }
  }

  pu = e => {
    const p = this.ptr.get(e.pointerId)
    this.ptr.delete(e.pointerId)
    if (this.ptr.size < 2) this.pinch = null
    if (!p) return
    if (p.done || this.paused || this.over) {
      this.box = null
      return
    }
    if (p.type === 'mouse') {
      if (p.btn === 0 && this.box) {
        if (this.box.on) this.selectBox(this.box)
        else this.click(this.world(p.x, p.y), e.shiftKey)
      }
      this.box = null
      return
    }
    if (this.pinching) {
      if (this.ptr.size === 0) this.pinching = false
      return
    }
    if (this.box && this.box.on) {
      this.selectBox(this.box)
      this.box = null
      return
    }
    this.box = null
    if (!p.moved) this.tap(this.world(p.x, p.y))
  }

  wh = e => {
    e.preventDefault()
    this.zoomAt(e.offsetX, e.offsetY, this.cam.z * (e.deltaY > 0 ? 0.9 : 1.1))
  }

  cm = e => e.preventDefault()

  kd = e => {
    if (e.target && e.target.tagName === 'INPUT') return
    this.keys[e.code] = true
    if (this.over) return
    const c = e.code
    if (c === 'Escape') {
      if (this.placing) this.placing = null
      else if (this.amove) this.amove = false
      else if (this.sel.length) this.sel = []
      else this.hooks.onPause()
    }
    if (c === 'KeyP') this.hooks.onPause()
    if (this.paused) return
    if (c === 'KeyQ') this.selectArmy()
    if (c === 'KeyE') this.amove = !this.amove
    if (c === 'KeyX') this.stop()
    if (c === 'Space') {
      e.preventDefault()
      this.focus()
    }
  }

  ku = e => {
    this.keys[e.code] = false
  }

  bind() {
    const c = this.cv
    c.addEventListener('pointerdown', this.pd)
    c.addEventListener('pointermove', this.pm)
    c.addEventListener('pointerup', this.pu)
    c.addEventListener('pointercancel', this.pu)
    c.addEventListener('wheel', this.wh, { passive: false })
    c.addEventListener('contextmenu', this.cm)
    window.addEventListener('keydown', this.kd)
    window.addEventListener('keyup', this.ku)
    window.addEventListener('resize', this.resize)
    if (this.mc) {
      this.mc.addEventListener('pointerdown', this.md)
      this.mc.addEventListener('pointermove', this.mm)
      this.mc.addEventListener('pointerup', this.mu)
      this.mc.addEventListener('pointercancel', this.mu)
    }
  }

  destroy() {
    this.dead = true
    cancelAnimationFrame(this.raf)
    clearTimeout(this.endT)
    const c = this.cv
    c.removeEventListener('pointerdown', this.pd)
    c.removeEventListener('pointermove', this.pm)
    c.removeEventListener('pointerup', this.pu)
    c.removeEventListener('pointercancel', this.pu)
    c.removeEventListener('wheel', this.wh)
    c.removeEventListener('contextmenu', this.cm)
    window.removeEventListener('keydown', this.kd)
    window.removeEventListener('keyup', this.ku)
    window.removeEventListener('resize', this.resize)
    if (this.mc) {
      this.mc.removeEventListener('pointerdown', this.md)
      this.mc.removeEventListener('pointermove', this.mm)
      this.mc.removeEventListener('pointerup', this.mu)
      this.mc.removeEventListener('pointercancel', this.mu)
    }
  }

  render(dt) {
    const g = this.g, dpr = this.dpr, z = this.cam.z
    const vw = this.vw, vh = this.vh
    this.lights = []
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.fillStyle = '#0b1328'
    g.fillRect(0, 0, vw, vh)
    let shx = 0, shy = 0
    if (this.shake > 0) {
      shx = (Math.random() - 0.5) * 10 * this.shake
      shy = (Math.random() - 0.5) * 10 * this.shake
    }
    const cx = this.cam.x + shx, cy = this.cam.y + shy
    g.setTransform(dpr * z, 0, 0, dpr * z, -cx * dpr * z, -cy * dpr * z)
    const x0 = cx, y0 = cy, x1 = cx + vw / z, y1 = cy + vh / z
    const mw = this.W * TILE, mh = this.H * TILE
    const sx = clamp(x0, 0, mw), sy = clamp(y0, 0, mh), ex = clamp(x1, 0, mw), ey = clamp(y1, 0, mh)
    if (ex > sx && ey > sy) {
      g.drawImage(this.ground, sx, sy, ex - sx, ey - sy, sx, sy, ex - sx, ey - sy)
      g.drawImage(this.trk, sx / 2, sy / 2, (ex - sx) / 2, (ey - sy) / 2, sx, sy, ex - sx, ey - sy)
    }
    const vis = (x, y, m) => x > x0 - m && x < x1 + m && y > y0 - m && y < y1 + m * 2
    for (const d of this.drifts) {
      if (d.by || !vis(d.x, d.y, 60)) continue
      const s = this.sp.drift
      g.drawImage(s.c, d.x - s.ox, d.y - s.oy, s.w, s.h)
      s.sparks.forEach(([ox, oy], i) => {
        const a = (Math.sin(this.time * 3 + i * 1.7 + d.x) + 1) / 2
        g.globalAlpha = a
        g.fillStyle = '#ffffff'
        g.beginPath()
        const px = d.x + ox, py = d.y + oy, r = 1 + a * 2.5
        g.moveTo(px, py - r * 2)
        g.lineTo(px + r * 0.5, py)
        g.lineTo(px, py + r * 2)
        g.lineTo(px - r * 0.5, py)
        g.moveTo(px - r * 2, py)
        g.lineTo(px, py + r * 0.5)
        g.lineTo(px + r * 2, py)
        g.lineTo(px, py - r * 0.5)
        g.fill()
        g.globalAlpha = 1
      })
      if (this.tileFlag(this.vis, d.x, d.y)) this.lights.push({ x: d.x, y: d.y, r: 50, c: 'cold', a: 0.25 })
    }
    for (const d of this.decor) {
      if (d.type !== 'cache' || d.done || !vis(d.x, d.y, 100) || !this.tileFlag(this.seen, d.x, d.y)) continue
      const rx = d.rad, ry = d.rad * 0.6
      g.fillStyle = d.foes ? 'rgba(255,80,100,.12)' : 'rgba(255,220,120,.12)'
      g.beginPath()
      g.ellipse(d.x, d.y, rx, ry, 0, 0, Math.PI * 2)
      g.fill()
      if (d.p > 0) {
        g.fillStyle = 'rgba(255,211,77,.42)'
        g.beginPath()
        g.moveTo(d.x, d.y)
        g.ellipse(d.x, d.y, rx, ry, 0, -Math.PI / 2, -Math.PI / 2 + d.p * Math.PI * 2)
        g.closePath()
        g.fill()
      }
      g.lineWidth = 2.5
      g.strokeStyle = d.foes ? '#ff5c70' : d.ours ? '#ffd34d' : 'rgba(255,255,255,.85)'
      g.setLineDash([10, 8])
      g.lineDashOffset = -this.time * 20
      g.beginPath()
      g.ellipse(d.x, d.y, rx, ry, 0, 0, Math.PI * 2)
      g.stroke()
      g.setLineDash([])
      if (d.p > 0) {
        g.lineWidth = 4
        g.strokeStyle = '#ffd34d'
        g.beginPath()
        g.ellipse(d.x, d.y, rx, ry, 0, -Math.PI / 2, -Math.PI / 2 + d.p * Math.PI * 2)
        g.stroke()
      }
      if (this.tileFlag(this.vis, d.x, d.y)) this.lights.push({ x: d.x, y: d.y - 10, r: 46, c: 'gold', a: 0.35 + Math.sin(this.time * 3) * 0.12 })
    }
    for (const e of this.sel) {
      g.strokeStyle = '#7dffb0'
      g.lineWidth = 2
      g.beginPath()
      if (e.unit) g.ellipse(e.x, e.y + 1, e.r + 4, (e.r + 4) * 0.45, 0, 0, Math.PI * 2)
      else g.roundRect(e.tx * TILE + 2, e.ty * TILE + 2, e.size * TILE - 4, e.size * TILE - 4, 6)
      g.stroke()
    }
    const list = []
    for (const e of this.ents) if (vis(e.x, e.y, 120) && this.shown(e)) list.push(e)
    for (const d of this.decor) if (vis(d.x, d.y, 80)) list.push(d)
    list.sort((a, b) => this.sortY(a) - this.sortY(b))
    for (const e of list) {
      if (e.unit) this.drawUnit(g, e)
      else if (e.bld) this.drawBld(g, e)
      else this.drawDecor(g, e)
    }
    for (const p of this.projs) this.drawProj(g, p)
    for (const p of this.parts) {
      const a = Math.max(0, p.life / p.max)
      g.globalAlpha = p.kind === 'smoke' ? a * 0.5 : a
      g.fillStyle = p.col
      if (p.kind === 'conf') {
        g.save()
        g.translate(p.x, p.y)
        g.rotate(p.rot)
        g.fillRect(-2.5, -1.2, 5, 2.4)
        g.restore()
      } else if (p.kind === 'star') {
        this.star(g, p.x, p.y, p.size + 1.5)
      } else {
        g.beginPath()
        g.arc(p.x, p.y, p.kind === 'smoke' ? p.size * (2 - a) : p.size, 0, Math.PI * 2)
        g.fill()
      }
      if (p.kind === 'spark' && this.tileFlag(this.vis, p.x, p.y)) this.lights.push({ x: p.x, y: p.y, r: 16, c: 'warm', a: a * 0.6 })
    }
    g.globalAlpha = 1
    g.imageSmoothingEnabled = true
    g.drawImage(this.fog, 0, 0, mw, mh)
    for (const m of this.marks) {
      const k = 1 - m.t / 0.6
      g.strokeStyle = m.col
      g.globalAlpha = 1 - k
      g.lineWidth = 2.4
      g.beginPath()
      g.ellipse(m.x, m.y, 6 + k * 16, (6 + k * 16) * 0.5, 0, 0, Math.PI * 2)
      g.stroke()
    }
    g.globalAlpha = 1
    for (const e of list) {
      if (!e.unit && !e.bld) continue
      const selected = this.sel.includes(e)
      if (!selected && e.hp >= e.max && e.built !== false) continue
      if (e.inv) continue
      const s = this.sp[e.type]
      const w = e.unit ? Math.max(22, e.r * 2.4) : e.size * 26
      const top = e.unit ? e.y - s.oy - 6 : (e.ty + e.size) * TILE - s.oy - 4
      const k = clamp(e.hp / e.max, 0, 1)
      g.fillStyle = 'rgba(20,14,30,.75)'
      g.fillRect(e.x - w / 2 - 1, top - 1, w + 2, 5)
      g.fillStyle = e.team === 1 ? '#ff4d5e' : k > 0.6 ? '#5cff8a' : k > 0.3 ? '#ffd34d' : '#ff6a4d'
      g.fillRect(e.x - w / 2, top, w * k, 3)
      if (e.bld && !e.built) {
        g.fillStyle = '#4fd0ff'
        g.fillRect(e.x - w / 2, top + 5, w * e.prog, 2.5)
      }
    }
    if (this.placing) this.drawGhost(g)
    const sel = this.sel[0]
    if (sel && sel.bld && sel.rally && this.sel.length === 1) {
      g.setLineDash([5, 5])
      g.strokeStyle = 'rgba(125,255,176,.7)'
      g.lineWidth = 1.5
      g.beginPath()
      g.moveTo(sel.x, sel.y)
      g.lineTo(sel.rally.x, sel.rally.y)
      g.stroke()
      g.setLineDash([])
      g.fillStyle = '#7dffb0'
      g.fillRect(sel.rally.x, sel.rally.y - 18, 2, 18)
      g.beginPath()
      g.moveTo(sel.rally.x + 2, sel.rally.y - 18)
      g.lineTo(sel.rally.x + 14, sel.rally.y - 14)
      g.lineTo(sel.rally.x + 2, sel.rally.y - 10)
      g.fill()
    }
    const tp = this.tut >= 0 && !this.over ? this.tutPoint() : null
    if (tp) {
      const b = Math.sin(this.time * 6) * 6
      g.fillStyle = '#ffd34d'
      g.strokeStyle = '#7a4a00'
      g.lineWidth = 2
      g.beginPath()
      g.moveTo(tp.x, tp.y + b)
      g.lineTo(tp.x - 12, tp.y - 14 + b)
      g.lineTo(tp.x - 5, tp.y - 14 + b)
      g.lineTo(tp.x - 5, tp.y - 30 + b)
      g.lineTo(tp.x + 5, tp.y - 30 + b)
      g.lineTo(tp.x + 5, tp.y - 14 + b)
      g.lineTo(tp.x + 12, tp.y - 14 + b)
      g.closePath()
      g.fill()
      g.stroke()
      this.lights.push({ x: tp.x, y: tp.y - 14, r: 40, c: 'gold', a: 0.6 })
    }
    g.font = 'bold 14px system-ui, sans-serif'
    g.textAlign = 'center'
    for (const t of this.texts) {
      g.globalAlpha = Math.min(1, t.t)
      g.lineWidth = 3
      g.strokeStyle = 'rgba(20,14,30,.8)'
      g.strokeText(t.s, t.x, t.y)
      g.fillStyle = t.col
      g.fillText(t.s, t.x, t.y)
    }
    g.globalAlpha = 1
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.globalCompositeOperation = 'multiply'
    g.fillStyle = NIGHT[this.weather]
    g.fillRect(0, 0, vw, vh)
    g.globalCompositeOperation = 'lighter'
    for (const l of this.lights) {
      const px = (l.x - cx) * z, py = (l.y - cy) * z, r = l.r * z
      if (px < -r || py < -r || px > vw + r || py > vh + r) continue
      g.globalAlpha = l.a
      g.drawImage(this.sp.glow[l.c], px - r, py - r, r * 2, r * 2)
    }
    g.globalAlpha = 1
    g.globalCompositeOperation = 'source-over'
    this.drawSnowfall(g, dt)
    g.drawImage(this.sp.vignette, 0, 0, vw, vh)
    if (this.box && this.box.on) {
      const b = this.box
      g.fillStyle = 'rgba(125,255,176,.12)'
      g.strokeStyle = '#7dffb0'
      g.lineWidth = 1.5
      g.setLineDash([6, 4])
      g.fillRect(Math.min(b.x0, b.x1), Math.min(b.y0, b.y1), Math.abs(b.x1 - b.x0), Math.abs(b.y1 - b.y0))
      g.strokeRect(Math.min(b.x0, b.x1), Math.min(b.y0, b.y1), Math.abs(b.x1 - b.x0), Math.abs(b.y1 - b.y0))
      g.setLineDash([])
    }
    this.drawMini()
  }

  sortY(e) {
    if (e.bld) return (e.ty + e.size) * TILE - 6
    if (e.flat) return e.y - 30
    return e.y
  }

  star(g, x, y, r) {
    g.beginPath()
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5
      const rr = i % 2 ? r * 0.45 : r
      g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr)
    }
    g.closePath()
    g.fill()
  }

  flame(g, x, y, s) {
    const f = 1 + Math.sin(this.time * 22 + x) * 0.12 + Math.sin(this.time * 13 + y) * 0.08
    g.fillStyle = '#ff6a1a'
    g.beginPath()
    g.moveTo(x, y - 10 * s * f)
    g.quadraticCurveTo(x + 5.5 * s, y - 2 * s, x, y + 2 * s)
    g.quadraticCurveTo(x - 5.5 * s, y - 2 * s, x, y - 10 * s * f)
    g.fill()
    g.fillStyle = '#ffe27a'
    g.beginPath()
    g.moveTo(x, y - 6 * s * f)
    g.quadraticCurveTo(x + 2.8 * s, y - 1 * s, x, y + 1.4 * s)
    g.quadraticCurveTo(x - 2.8 * s, y - 1 * s, x, y - 6 * s * f)
    g.fill()
    this.lights.push({ x, y: y - 3, r: 46 * s, c: 'warm', a: 0.7 })
  }

  shadow(g, x, y, rx) {
    g.fillStyle = 'rgba(40,52,100,.26)'
    g.beginPath()
    g.ellipse(x, y + 1, rx, rx * 0.38, 0, 0, Math.PI * 2)
    g.fill()
  }

  drawUnit(g, u) {
    const s = this.sp[u.type]
    const D = UNITS[u.type]
    let bob = 0, rot = 0, sy = 1, lunge = 0
    if (u.moving) {
      const ph = u.anim * (D.speed / 6)
      if (u.type === 'hussar') rot = Math.sin(ph * 0.7) * 0.13
      else if (u.type === 'snowman' || u.type === 'roller' || u.type === 'cannon' || u.type === 'catapult' || u.type === 'king') {
        rot = Math.sin(ph) * 0.035
        bob = u.type === 'king' ? -Math.abs(Math.sin(ph * 0.5)) * 3 : 0
      } else {
        bob = -Math.abs(Math.sin(ph)) * 2.6
        rot = Math.sin(ph) * 0.07
      }
    } else sy = 1 + Math.sin(this.time * 3 + u.id) * 0.018
    if (u.atk > 0) lunge = u.face * (D.melee ? 4 : -2) * (u.atk / 0.2)
    if (u.order && (u.order.t === 'build' || u.order.t === 'chop') && !u.moving) bob = -Math.abs(Math.sin(this.time * 12)) * 2
    this.shadow(g, u.x, u.y, u.r * 1.1)
    if (D.hero) {
      g.strokeStyle = `rgba(255,211,77,${0.4 + Math.sin(this.time * 4) * 0.2})`
      g.lineWidth = 1.5
      g.beginPath()
      g.ellipse(u.x, u.y + 1, u.r + 7, (u.r + 7) * 0.42, 0, 0, Math.PI * 2)
      g.stroke()
    }
    g.save()
    g.translate(u.x + lunge, u.y + bob)
    g.rotate(rot)
    g.scale(u.face, sy)
    g.drawImage(s.c, -s.ox, -s.oy, s.w, s.h)
    if (u.flash > 0) {
      g.globalCompositeOperation = 'lighter'
      g.globalAlpha = 0.55
      g.drawImage(s.c, -s.ox, -s.oy, s.w, s.h)
    }
    g.restore()
    if (s.flame) this.flame(g, u.x + lunge + u.face * s.flame[0], u.y + bob + s.flame[1], 0.6)
    if (u.wood >= 9) {
      const l = this.sp.log
      g.drawImage(l.c, u.x - l.ox, u.y + bob - s.oy - 4, l.w, l.h)
    }
    if (D.roller) {
      const br = 5 + u.ball * 0.55
      const bx = u.x + u.face * (22 + br * 0.8), by = u.y - br + 2
      this.shadow(g, bx, u.y, br)
      g.fillStyle = (() => {
        const gr = g.createRadialGradient(bx - br * 0.35, by - br * 0.35, 0, bx, by, br)
        gr.addColorStop(0, '#ffffff')
        gr.addColorStop(0.7, '#e6eefa')
        gr.addColorStop(1, '#a9c1e0')
        return gr
      })()
      g.strokeStyle = '#7f9cc8'
      g.lineWidth = 1
      g.beginPath()
      g.arc(bx, by, br, 0, Math.PI * 2)
      g.fill()
      g.stroke()
      const a = u.x / (br + 2)
      g.strokeStyle = 'rgba(140,170,210,.6)'
      g.beginPath()
      g.arc(bx, by, br * 0.6, a, a + 1.6)
      g.stroke()
    }
    if (D.boss) this.lights.push({ x: u.x, y: u.y - 60, r: 90, c: 'red', a: 0.35 })
  }

  drawBld(g, b) {
    const s = this.sp[b.type]
    const by = (b.ty + b.size) * TILE
    this.shadow(g, b.x, by - 6, b.r * 1.05)
    if (b.inv) {
      const a = 0.5 + Math.sin(this.time * 2) * 0.2
      this.lights.push({ x: b.x, y: by - 30, r: 110, c: 'purple', a })
    }
    if (!b.built) {
      g.globalAlpha = 0.28
      g.drawImage(s.c, b.x - s.ox, by - s.oy, s.w, s.h)
      g.globalAlpha = 1
      const h = s.h * b.prog
      g.save()
      g.beginPath()
      g.rect(b.x - s.ox, by - s.oy + s.h - h, s.w, h)
      g.clip()
      g.drawImage(s.c, b.x - s.ox, by - s.oy, s.w, s.h)
      g.restore()
      g.strokeStyle = '#8a5a30'
      g.lineWidth = 2
      const x0 = b.tx * TILE + 4, x1 = (b.tx + b.size) * TILE - 4, top = by - s.h * 0.8
      g.beginPath()
      g.moveTo(x0, by)
      g.lineTo(x0, top)
      g.moveTo(x1, by)
      g.lineTo(x1, top)
      g.moveTo(x0, top + 10)
      g.lineTo(x1, top + 10)
      g.moveTo(x0, by - 10)
      g.lineTo(x1, top + 10)
      g.stroke()
      return
    }
    g.drawImage(s.c, b.x - s.ox, by - s.oy, s.w, s.h)
    if (b.flash > 0) {
      g.globalCompositeOperation = 'lighter'
      g.globalAlpha = 0.45
      g.drawImage(s.c, b.x - s.ox, by - s.oy, s.w, s.h)
      g.globalAlpha = 1
      g.globalCompositeOperation = 'source-over'
    }
    if (b.type === 'tree') {
      s.lights.forEach(([lx, ly, c], i) => {
        const on = Math.sin(this.time * 3 + i * 0.9) > -0.3
        const col = LIGHTS[(c + Math.floor(this.time * 1.5)) % 4]
        g.fillStyle = on ? col : 'rgba(60,60,80,.8)'
        g.beginPath()
        g.arc(b.x + lx, by + ly, on ? 2.2 : 1.6, 0, Math.PI * 2)
        g.fill()
        if (on && i % 2 === 0) this.lights.push({ x: b.x + lx, y: by + ly, r: 14, c: c === 1 ? 'gold' : c === 2 ? 'cold' : c === 3 ? 'green' : 'red', a: 0.7 })
      })
      this.lights.push({ x: b.x, y: by + s.star[1], r: 60 + Math.sin(this.time * 2) * 8, c: 'gold', a: 0.9 })
      this.lights.push({ x: b.x, y: by - 60, r: 170, c: 'warm', a: 0.35 })
    }
    if (b.type === 'workshop' || b.type === 'castle') {
      for (const [wx, wy] of s.windows) this.lights.push({ x: b.x + wx, y: by + wy, r: 34, c: b.type === 'castle' ? 'red' : 'warm', a: 0.75 })
    }
    if (b.type === 'extractor') {
      const gs = this.sp.gear
      g.save()
      g.translate(b.x + s.gear[0], by + s.gear[1])
      g.rotate(this.time * (this.weather === 'blizzard' ? 5 : this.weather === 'thaw' ? 1 : 2.5))
      g.drawImage(gs.c, -gs.ox, -gs.oy, gs.w, gs.h)
      g.restore()
      if (b.lvl === 2) {
        g.fillStyle = '#ffd34d'
        this.star(g, b.x - 22, by - 52, 6)
        this.lights.push({ x: b.x - 22, y: by - 52, r: 20, c: 'gold', a: 0.7 })
      }
    }
    if (b.type === 'ctower') this.flame(g, b.x + s.flame[0], by + s.flame[1], 1.3)
    if (b.type === 'nest') this.lights.push({ x: b.x, y: by - 24, r: 40, c: 'red', a: 0.4 + Math.sin(this.time * 3) * 0.15 })
    if (b.queue.length) {
      g.fillStyle = 'rgba(20,14,30,.6)'
      g.fillRect(b.x - 20, by + 2, 40, 4)
      g.fillStyle = '#ffd34d'
      g.fillRect(b.x - 20, by + 2, 40 * (b.qt / UNITS[b.queue[0]].time), 4)
    }
  }

  drawDecor(g, d) {
    if (d.type === 'cache') {
      if (d.done || !this.tileFlag(this.seen, d.x, d.y)) return
      const s = this.sp.present[d.v], k = 1.7
      const hop = d.ours && !d.foes ? Math.abs(Math.sin(this.time * 8)) * 4 : Math.abs(Math.sin(this.time * 2)) * 2
      this.shadow(g, d.x, d.y + 2, 16)
      g.drawImage(s.c, d.x - s.ox * k, d.y - s.oy * k - hop, s.w * k, s.h * k)
      return
    }
    if (d.type === 'present') {
      const s = this.sp.present[d.v]
      g.drawImage(s.c, d.x - s.ox, d.y - s.oy, s.w, s.h)
      return
    }
    const s = this.sp[d.type]
    const k = d.s || 1
    const sh = d.hitT && this.time - d.hitT < 0.15 ? Math.sin(this.time * 90) * 2 : 0
    if (d.type !== 'stump') this.shadow(g, d.x, d.y - 2, (s.w / 2.6) * k)
    g.drawImage(s.c, d.x - s.ox * k + sh, d.y - s.oy * k, s.w * k, s.h * k)
    if (!this.tileFlag(this.seen, d.x, d.y - 16)) return
    if (d.type === 'yurt') this.lights.push({ x: d.x, y: d.y - 14, r: 40, c: 'warm', a: d.egg ? 0.5 + Math.sin(this.time * 3) * 0.3 : 0.4 })
    if (d.type === 'ayaz') this.lights.push({ x: d.x + 23, y: d.y - 82, r: 40, c: 'cold', a: 0.8 })
  }

  drawProj(g, p) {
    g.fillStyle = 'rgba(40,52,100,.22)'
    g.beginPath()
    g.ellipse(p.gx, p.gy + (p.arc ? 0 : 12), 3, 1.3, 0, 0, Math.PI * 2)
    g.fill()
    if (p.kind === 'fire') {
      g.fillStyle = '#ffb347'
      g.beginPath()
      g.arc(p.x, p.y, 3.6, 0, Math.PI * 2)
      g.fill()
      g.fillStyle = '#fff2b0'
      g.beginPath()
      g.arc(p.x, p.y, 1.8, 0, Math.PI * 2)
      g.fill()
      if (this.tileFlag(this.vis, p.x, p.y)) this.lights.push({ x: p.x, y: p.y, r: 26, c: 'warm', a: 0.8 })
      return
    }
    if (p.kind === 'cheese') {
      g.save()
      g.translate(p.x, p.y)
      g.rotate(p.rot)
      g.fillStyle = '#ffd23f'
      g.strokeStyle = '#a86a00'
      g.lineWidth = 1
      g.beginPath()
      g.moveTo(-6, 4)
      g.lineTo(6, 4)
      g.lineTo(-4, -5)
      g.closePath()
      g.fill()
      g.stroke()
      g.restore()
      return
    }
    if (p.kind === 'shell') {
      g.fillStyle = '#ffffff'
      g.strokeStyle = '#e0203c'
      g.lineWidth = 2
      g.beginPath()
      g.arc(p.x, p.y, 4.5, 0, Math.PI * 2)
      g.fill()
      g.beginPath()
      g.arc(p.x, p.y, 3, p.rot, p.rot + 2)
      g.stroke()
      return
    }
    const r = p.kind === 'bigsnow' ? 5 : 3
    g.fillStyle = '#ffffff'
    g.strokeStyle = '#8aa6d0'
    g.lineWidth = 0.8
    g.beginPath()
    g.arc(p.x, p.y, r, 0, Math.PI * 2)
    g.fill()
    g.stroke()
  }

  drawGhost(g) {
    const gh = this.ghost()
    if (!gh) return
    const s = BLDS[gh.type].size
    g.fillStyle = gh.ok ? 'rgba(90,255,150,.25)' : 'rgba(255,80,90,.3)'
    g.strokeStyle = gh.ok ? '#5cff8a' : '#ff4d5e'
    g.lineWidth = 2
    g.fillRect(gh.tx * TILE, gh.ty * TILE, s * TILE, s * TILE)
    g.strokeRect(gh.tx * TILE, gh.ty * TILE, s * TILE, s * TILE)
    const sp = this.sp[gh.type]
    g.globalAlpha = 0.6
    g.drawImage(sp.c, (gh.tx + s / 2) * TILE - sp.ox, (gh.ty + s) * TILE - sp.oy, sp.w, sp.h)
    g.globalAlpha = 1
    const B = BLDS[gh.type]
    if (B.range) {
      g.strokeStyle = 'rgba(255,255,255,.35)'
      g.setLineDash([4, 6])
      g.beginPath()
      g.arc((gh.tx + s / 2) * TILE, (gh.ty + s / 2) * TILE, B.range, 0, Math.PI * 2)
      g.stroke()
      g.setLineDash([])
    }
  }

  drawSnowfall(g, dt) {
    const w = this.weather
    const n = w === 'blizzard' ? 520 : w === 'thaw' ? 70 : 220
    const wind = w === 'blizzard' ? 260 : 25
    const fall = w === 'thaw' ? 160 : w === 'blizzard' ? 90 : 45
    g.fillStyle = w === 'thaw' ? 'rgba(200,225,250,.7)' : '#ffffff'
    for (let i = 0; i < n; i++) {
      const f = this.flakes[i]
      f.y += ((fall * f.z) / this.vh) * dt
      f.x += ((wind * f.z + Math.sin(this.time + f.p) * 12) / this.vw) * dt
      if (f.y > 1) f.y -= 1
      if (f.x > 1) f.x -= 1
      if (f.x < 0) f.x += 1
      g.globalAlpha = 0.35 + f.z * 0.55
      if (w === 'thaw') g.fillRect(f.x * this.vw, f.y * this.vh, 1, 5 * f.z)
      else {
        g.beginPath()
        g.arc(f.x * this.vw, f.y * this.vh, f.z * (w === 'blizzard' ? 2.2 : 2.6), 0, Math.PI * 2)
        g.fill()
      }
    }
    g.globalAlpha = 1
  }

  drawMini() {
    const mc = this.mc
    if (!mc) return
    if (this.miniDirty) {
      this.miniDirty = false
      this.paintMini()
    }
    const cw = mc.clientWidth, ch = mc.clientHeight
    if (mc.width !== Math.round(cw * this.dpr) || mc.height !== Math.round(ch * this.dpr)) {
      mc.width = Math.round(cw * this.dpr)
      mc.height = Math.round(ch * this.dpr)
    }
    const g = mc.getContext('2d')
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
    g.clearRect(0, 0, cw, ch)
    const m = this.miniRect()
    g.save()
    g.beginPath()
    g.rect(m.x, m.y, m.w, m.h)
    g.clip()
    g.fillStyle = '#060a1c'
    g.fillRect(m.x, m.y, m.w, m.h)
    g.drawImage(this.mini, m.x, m.y, m.w, m.h)
    g.drawImage(this.fog, m.x, m.y, m.w, m.h)
    const kx = m.w / (this.W * TILE), ky = m.h / (this.H * TILE)
    for (const d of this.drifts) {
      if (!this.tileFlag(this.seen, d.x, d.y)) continue
      g.fillStyle = d.by ? '#4fd0ff' : 'rgba(255,255,255,.9)'
      g.fillRect(m.x + d.x * kx - 2, m.y + d.y * ky - 2, 4, 4)
    }
    for (const d of this.decor) {
      if (d.type !== 'cache' || d.done || !this.tileFlag(this.seen, d.x, d.y)) continue
      g.fillStyle = Math.sin(this.time * 4) > 0 ? '#ffd34d' : '#ff3b5c'
      g.fillRect(m.x + d.x * kx - 3, m.y + d.y * ky - 3, 6, 6)
    }
    for (const e of this.ents) {
      if (!this.shown(e)) continue
      g.fillStyle = e.team === 0 ? '#5cff8a' : e.inv ? '#b06cff' : '#ff4d5e'
      const s = e.bld ? Math.max(4, e.size * TILE * kx) : e.type === 'king' ? 6 : 2.6
      g.fillRect(m.x + e.x * kx - s / 2, m.y + e.y * ky - s / 2, s, s)
    }
    if (this.ai && this.ai.warned && Math.sin(this.time * 10) > 0) {
      for (const e of this.ents) {
        if (e.team !== 1 || (e.type !== 'nest' && e.type !== 'castle')) continue
        g.strokeStyle = '#ff4d5e'
        g.lineWidth = 2
        g.beginPath()
        g.arc(m.x + e.x * kx, m.y + e.y * ky, 8, 0, Math.PI * 2)
        g.stroke()
      }
    }
    g.strokeStyle = '#ffffff'
    g.lineWidth = 1
    g.strokeRect(m.x + this.cam.x * kx, m.y + this.cam.y * ky, (this.vw / this.cam.z) * kx, ((this.vh - this.hudBox().h) / this.cam.z) * ky)
    g.restore()
  }
}
