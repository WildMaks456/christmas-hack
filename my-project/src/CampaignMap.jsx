import { useEffect, useRef, useState } from 'react'
import Icon from './Icon.jsx'
import { LEVELS } from './game/data.js'
import { getSprites, icon } from './game/sprites.js'

const WIDE = { w: 1000, h: 560, pts: [[120, 420], [320, 250], [520, 400], [720, 190], [880, 400]] }
const TALL = { w: 560, h: 1000, pts: [[150, 890], [400, 700], [170, 510], [400, 320], [210, 130]] }
const FACE = ['bear', 'candle', 'rat', 'king', 'ayaz']
const DECOR = [
  [['tree', 70, -10, 0.55], ['present', 30, 30, 0.8], ['fir', -60, -40, 0.9], ['fir', -80, 10, 0.8]],
  [['nest', -75, -10, 0.55], ['ctower', 70, -20, 0.6], ['mouse', 55, 40, 0.6]],
  [['terricon', -80, -30, 1], ['terricon', 75, -45, 0.8], ['yurt', 85, 45, 0.55]],
  [['castle', 0, -95, 0.5], ['ctower', -85, -10, 0.55], ['ctower', 85, -10, 0.55]],
  [['ayaz', 65, -15, 0.55], ['drift', -70, 20, 0.7], ['fir', -60, -50, 0.8]],
]

function rnd(seed) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
}

function curve(pts) {
  let d = `M${pts[0][0]} ${pts[0][1]}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += ` C${c1[0]} ${c1[1]} ${c2[0]} ${c2[1]} ${p2[0]} ${p2[1]}`
  }
  return d
}

function terricon(g, x, y, k) {
  const w = 90 * k, h = 70 * k
  g.fillStyle = 'rgba(40,52,100,.25)'
  g.beginPath()
  g.ellipse(x, y, w * 0.6, h * 0.12, 0, 0, Math.PI * 2)
  g.fill()
  const gr = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0)
  gr.addColorStop(0, '#4a4458')
  gr.addColorStop(0.5, '#2c2838')
  gr.addColorStop(1, '#1c1a26')
  g.fillStyle = gr
  g.beginPath()
  g.moveTo(x - w / 2, y)
  g.lineTo(x - 6 * k, y - h)
  g.lineTo(x + 6 * k, y - h)
  g.lineTo(x + w / 2, y)
  g.closePath()
  g.fill()
  g.fillStyle = '#ffffff'
  g.beginPath()
  g.moveTo(x - 20 * k, y - h * 0.72)
  g.lineTo(x - 6 * k, y - h)
  g.lineTo(x + 6 * k, y - h)
  g.lineTo(x + 20 * k, y - h * 0.72)
  g.lineTo(x + 8 * k, y - h * 0.78)
  g.lineTo(x, y - h * 0.7)
  g.lineTo(x - 9 * k, y - h * 0.78)
  g.closePath()
  g.fill()
}

function paint(cv, L) {
  const cw = cv.clientWidth, ch = cv.clientHeight
  if (!cw || !ch) return
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  cv.width = Math.round(cw * dpr)
  cv.height = Math.round(ch * dpr)
  const g = cv.getContext('2d')
  const k = (cw / L.w) * dpr
  g.setTransform(k, 0, 0, k, 0, 0)
  const sp = getSprites()
  const r = rnd(7)
  const bg = g.createLinearGradient(0, 0, 0, L.h)
  bg.addColorStop(0, '#e9f1fb')
  bg.addColorStop(1, '#cfdcf0')
  g.fillStyle = bg
  g.fillRect(0, 0, L.w, L.h)
  for (let i = 0; i < 40; i++) {
    const x = r() * L.w, y = r() * L.h, rr = 40 + r() * 90
    const gr = g.createRadialGradient(x, y, 0, x, y, rr)
    gr.addColorStop(0, i % 2 ? 'rgba(255,255,255,.7)' : 'rgba(150,178,222,.25)')
    gr.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = gr
    g.fillRect(x - rr, y - rr, rr * 2, rr * 2)
  }
  const lakes = L.w > L.h ? [[230, 470, 70, 26], [650, 500, 60, 24], [930, 160, 55, 22]] : [[420, 880, 60, 24], [120, 330, 56, 22], [420, 120, 50, 20]]
  for (const [x, y, a, b] of lakes) {
    const gr = g.createRadialGradient(x - a * 0.3, y - b * 0.3, 0, x, y, a)
    gr.addColorStop(0, '#f4fbff')
    gr.addColorStop(1, '#9fc6ec')
    g.fillStyle = gr
    g.strokeStyle = 'rgba(120,160,210,.8)'
    g.lineWidth = 1.5
    g.beginPath()
    g.ellipse(x, y, a, b, 0, 0, Math.PI * 2)
    g.fill()
    g.stroke()
    g.strokeStyle = 'rgba(255,255,255,.9)'
    g.beginPath()
    g.moveTo(x - a * 0.5, y - b * 0.2)
    g.lineTo(x - a * 0.1, y - b * 0.4)
    g.stroke()
  }
  const items = []
  const near = (x, y, d) => L.pts.some(p => Math.hypot(p[0] - x, p[1] - y) < d)
  const samples = []
  for (let i = 0; i < L.pts.length - 1; i++) for (let t = 0; t <= 1; t += 0.1) samples.push([L.pts[i][0] + (L.pts[i + 1][0] - L.pts[i][0]) * t, L.pts[i][1] + (L.pts[i + 1][1] - L.pts[i][1]) * t])
  for (let i = 0; i < 400 && items.length < 120; i++) {
    const x = r() * L.w, y = 20 + r() * (L.h - 20)
    if (near(x, y, 120) || samples.some(p => Math.hypot(p[0] - x, p[1] - y) < 45)) continue
    if (lakes.some(([lx, ly, a, b]) => ((x - lx) / (a + 20)) ** 2 + ((y - ly) / (b + 30)) ** 2 < 1)) continue
    items.push(['fir', x, y, 0.55 + r() * 0.35])
  }
  DECOR.forEach((list, i) => list.forEach(([type, dx, dy, s]) => items.push([type, L.pts[i][0] + dx, L.pts[i][1] + dy, s])))
  items.sort((a, b) => a[2] - b[2])
  for (const [type, x, y, s] of items) {
    if (type === 'terricon') {
      terricon(g, x, y, s)
      continue
    }
    const o = type === 'present' ? sp.present[0] : sp[type]
    if (!o) continue
    g.fillStyle = 'rgba(40,52,100,.18)'
    g.beginPath()
    g.ellipse(x, y, o.w * s * 0.35, o.w * s * 0.1, 0, 0, Math.PI * 2)
    g.fill()
    g.drawImage(o.c, x - o.ox * s, y - o.oy * s, o.w * s, o.h * s)
  }
  const vg = g.createRadialGradient(L.w / 2, L.h / 2, Math.min(L.w, L.h) * 0.35, L.w / 2, L.h / 2, Math.max(L.w, L.h) * 0.7)
  vg.addColorStop(0, 'rgba(10,20,60,0)')
  vg.addColorStop(1, 'rgba(10,20,60,.35)')
  g.fillStyle = vg
  g.fillRect(0, 0, L.w, L.h)
}

function unlockedUpTo(done) {
  let n = 0
  while (n < LEVELS.length - 1 && done[LEVELS[n].id]) n++
  return n
}

export default function CampaignMap({ t, save, onPlay, onLocked }) {
  const cv = useRef(null)
  const [tall, setTall] = useState(() => window.innerWidth < window.innerHeight)
  const open = unlockedUpTo(save.done)
  const [sel, setSel] = useState(open)
  const L = tall ? TALL : WIDE

  const [tick, setTick] = useState(0)

  useEffect(() => {
    const onResize = () => {
      setTall(window.innerWidth < window.innerHeight)
      setTick(n => n + 1)
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    if (cv.current) paint(cv.current, L)
  }, [L, tick])

  const pathAll = curve(L.pts)
  const pathOpen = curve(L.pts.slice(0, open + 1))
  const L2 = LEVELS[sel]
  const locked = sel > open

  return (
    <div className={'cmap-wrap' + (tall ? ' tall' : '')}>
      <div className="cmap" style={{ aspectRatio: `${L.w} / ${L.h}` }}>
        <canvas ref={cv} />
        <svg viewBox={`0 0 ${L.w} ${L.h}`} preserveAspectRatio="none">
          <path d={pathAll} className="cm-road" />
          <path d={pathAll} className="cm-dash" />
          {open > 0 && <path d={pathOpen} className="cm-gold" />}
        </svg>
        {L.pts.map(([x, y], i) => {
          const st = i > open ? 'locked' : save.done[LEVELS[i].id] ? 'done' : 'open'
          return (
            <button
              key={i}
              className={'cm-node ' + st + (sel === i ? ' sel' : '') + (i === 4 ? ' endless' : '')}
              style={{ left: (x / L.w) * 100 + '%', top: (y / L.h) * 100 + '%' }}
              onClick={() => {
                setSel(i)
                if (i > open) onLocked()
              }}
              onDoubleClick={() => i <= open && onPlay(i)}
            >
              <span className="cm-medal">{st === 'locked' ? <Icon name="lock" size={22} /> : <img src={icon(FACE[i])} alt="" />}</span>
              <i className="cm-num">{i < 4 ? i + 1 : '∞'}</i>
              {st === 'done' && (
                <i className="cm-ok">
                  <Icon name="check" size={12} />
                </i>
              )}
              {st === 'open' && <i className="cm-here" />}
            </button>
          )
        })}
      </div>
      <div className={'cm-info' + (locked ? ' locked' : '')} key={sel}>
        <img src={icon(FACE[sel])} alt="" />
        <div className="cm-text">
          <small>{sel < 4 ? `${t('level')} ${sel + 1}` : '∞'}</small>
          <b>{t(`levels.${sel}.title`)}</b>
          <p>{locked ? t('lockedHint') : t(`levels.${sel}.sub`)}</p>
          {!locked && (save.done[L2.id] || save.best[L2.id]) && (
            <span className="cm-meta">
              {save.done[L2.id] && (
                <em className="ok">
                  <Icon name="check" size={13} /> {t('done')}
                </em>
              )}
              {save.best[L2.id] ? (
                <em>
                  <Icon name="star" size={13} /> {save.best[L2.id]}
                </em>
              ) : null}
            </span>
          )}
        </div>
        <button className="btn gold" disabled={locked} onClick={() => onPlay(sel)}>
          {locked ? <Icon name="lock" size={20} /> : <Icon name="swords" size={20} />} {t('toBattle')}
        </button>
      </div>
    </div>
  )
}
