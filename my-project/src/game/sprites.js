const S = 2
const OL = '#2a1b33'
let cache = null
const icons = {}

function mk(w, h, ox, oy, draw, extra = {}) {
  const c = document.createElement('canvas')
  c.width = w * S
  c.height = h * S
  const g = c.getContext('2d')
  g.scale(S, S)
  g.lineJoin = 'round'
  g.lineCap = 'round'
  draw(g)
  return { c, w, h, ox, oy, ...extra }
}

function lg(g, x0, y0, x1, y1, cols) {
  const gr = g.createLinearGradient(x0, y0, x1, y1)
  cols.forEach((c, i) => gr.addColorStop(i / (cols.length - 1), c))
  return gr
}

function rg(g, x, y, r, cols, fx, fy) {
  const gr = g.createRadialGradient(fx ?? x, fy ?? y, 0, x, y, r)
  cols.forEach((c, i) => gr.addColorStop(i / (cols.length - 1), c))
  return gr
}

function paint(g, fill, stroke, lw) {
  if (fill) {
    g.fillStyle = fill
    g.fill()
  }
  if (stroke !== null) {
    g.strokeStyle = stroke || OL
    g.lineWidth = lw || 1.2
    g.stroke()
  }
}

function ell(g, x, y, rx, ry, fill, stroke, lw) {
  g.beginPath()
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  paint(g, fill, stroke, lw)
}

function rect(g, x, y, w, h, r, fill, stroke, lw) {
  g.beginPath()
  g.roundRect(x, y, w, h, r)
  paint(g, fill, stroke, lw)
}

function poly(g, pts, fill, stroke, lw) {
  g.beginPath()
  g.moveTo(pts[0], pts[1])
  for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1])
  g.closePath()
  paint(g, fill, stroke, lw)
}

function ln(g, x0, y0, x1, y1, col, lw) {
  g.beginPath()
  g.moveTo(x0, y0)
  g.lineTo(x1, y1)
  g.strokeStyle = col
  g.lineWidth = lw
  g.stroke()
}

function stick(g, x0, y0, x1, y1, col, lw) {
  ln(g, x0, y0, x1, y1, OL, lw + 1.4)
  ln(g, x0, y0, x1, y1, col, lw)
}

function star(g, x, y, r1, r2, n, fill, stroke, lw) {
  g.beginPath()
  for (let i = 0; i < n * 2; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / n
    const r = i % 2 ? r2 : r1
    g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r)
  }
  g.closePath()
  paint(g, fill, stroke, lw)
}

function flake(g, x, y, r, col, lw) {
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI) / 3
    ln(g, x - Math.cos(a) * r, y - Math.sin(a) * r, x + Math.cos(a) * r, y + Math.sin(a) * r, col, lw)
  }
}

function rnd(seed) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
}

const SNOWBALL = ['#ffffff', '#eaf2fc', '#b4c9e8']

function firTier(g, cx, yb, hw, ht, cols, snow = true) {
  const n = Math.max(3, Math.round(hw / 9))
  const edge = () => {
    g.moveTo(cx - hw, yb)
    for (let k = 0; k < n; k++) {
      const x0 = cx - hw + (2 * hw * k) / n
      const x1 = cx - hw + (2 * hw * (k + 1)) / n
      g.quadraticCurveTo((x0 + x1) / 2, yb + hw * 0.12 + 2, x1, yb)
    }
  }
  g.beginPath()
  edge()
  g.lineTo(cx, yb - ht)
  g.closePath()
  paint(g, lg(g, cx - hw, 0, cx + hw, 0, cols))
  if (!snow) return
  g.beginPath()
  edge()
  g.strokeStyle = '#ffffff'
  g.lineWidth = Math.max(2, hw * 0.07)
  g.stroke()
  poly(g, [cx, yb - ht, cx - hw * 0.3, yb - ht * 0.6, cx - hw * 0.12, yb - ht * 0.67, cx + hw * 0.04, yb - ht * 0.57, cx + hw * 0.26, yb - ht * 0.64], '#ffffff', null)
}

function mouseBody(g, c1, c2, c3) {
  g.beginPath()
  g.moveTo(10, 28)
  g.bezierCurveTo(1, 31, 0, 20, 4, 15)
  g.strokeStyle = '#d98d99'
  g.lineWidth = 1.8
  g.stroke()
  ell(g, 12.5, 32, 3.2, 1.8, '#e79aa8')
  ell(g, 21.5, 32, 3.2, 1.8, '#e79aa8')
  ell(g, 17, 25, 7.5, 7.5, rg(g, 17, 25, 9, [c1, c2, c3], 15, 22))
  ell(g, 17, 27, 4.4, 4.6, '#ddd6e6', null)
  ell(g, 10, 9.5, 4.4, 4.4, c2)
  ell(g, 10, 9.5, 2.7, 2.7, '#f2a7b5', null)
  ell(g, 24, 9.5, 4.4, 4.4, c2)
  ell(g, 24, 9.5, 2.7, 2.7, '#f2a7b5', null)
  ell(g, 17, 15, 7.2, 6.2, rg(g, 17, 15, 8, [c1, c2], 15, 13))
  ell(g, 17, 18.6, 3.6, 2.6, '#d6cfe0')
  ell(g, 17, 17.2, 1.4, 1.1, '#ff6f93', null)
  ell(g, 14, 14, 1.4, 1.6, '#16101c', null)
  ell(g, 20, 14, 1.4, 1.6, '#16101c', null)
  ell(g, 14.4, 13.4, 0.55, 0.55, '#ff5050', null)
  ell(g, 20.4, 13.4, 0.55, 0.55, '#ff5050', null)
  ln(g, 13.5, 18, 8, 17, 'rgba(40,30,50,.55)', 0.6)
  ln(g, 13.5, 19, 8, 20, 'rgba(40,30,50,.55)', 0.6)
  ln(g, 20.5, 18, 26, 17, 'rgba(40,30,50,.55)', 0.6)
  ln(g, 20.5, 19, 26, 20, 'rgba(40,30,50,.55)', 0.6)
}

function mouseHead(g, x, y, s, eye) {
  ell(g, x - 6 * s, y - 4 * s, 3.6 * s, 3.6 * s, '#7d7690')
  ell(g, x - 6 * s, y - 4 * s, 2.2 * s, 2.2 * s, '#e99aab', null)
  ell(g, x + 6 * s, y - 4 * s, 3.6 * s, 3.6 * s, '#7d7690')
  ell(g, x + 6 * s, y - 4 * s, 2.2 * s, 2.2 * s, '#e99aab', null)
  ell(g, x, y, 6.5 * s, 5.6 * s, rg(g, x, y, 7 * s, ['#aaa4bb', '#6e6882'], x - s, y - 1.5 * s))
  ell(g, x, y + 3 * s, 3 * s, 2.2 * s, '#c9c2d4')
  ell(g, x, y + 2 * s, 1.2 * s, 1 * s, '#ff6f93', null)
  ell(g, x - 2.6 * s, y - 0.8 * s, 1.3 * s, 1.4 * s, eye, null)
  ell(g, x + 2.6 * s, y - 0.8 * s, 1.3 * s, 1.4 * s, eye, null)
  ell(g, x - 2.3 * s, y - 1.2 * s, 0.45 * s, 0.45 * s, '#fff', null)
  ell(g, x + 2.9 * s, y - 1.2 * s, 0.45 * s, 0.45 * s, '#fff', null)
  poly(g, [x - 5 * s, y - 4 * s, x - 5.4 * s, y - 9.5 * s, x - 2.6 * s, y - 7 * s, x, y - 10.5 * s, x + 2.6 * s, y - 7 * s, x + 5.4 * s, y - 9.5 * s, x + 5 * s, y - 4 * s], lg(g, 0, y - 10 * s, 0, y - 4 * s, ['#fff1a0', '#ffc928', '#d99a12']), OL, 1)
}

function stripes(g, x, y, w, h, col, step) {
  g.save()
  g.clip()
  g.fillStyle = col
  for (let i = -h; i < w + h; i += step) {
    g.beginPath()
    g.moveTo(x + i, y + h)
    g.lineTo(x + i + step / 2, y + h)
    g.lineTo(x + i + step / 2 + h, y)
    g.lineTo(x + i + h, y)
    g.closePath()
    g.fill()
  }
  g.restore()
}

function glow(col, size = 128) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')
  const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  gr.addColorStop(0, col)
  gr.addColorStop(0.35, col.replace(/[\d.]+\)$/, '0.35)'))
  gr.addColorStop(1, col.replace(/[\d.]+\)$/, '0)'))
  g.fillStyle = gr
  g.fillRect(0, 0, size, size)
  return c
}

function build() {
  const sp = {}

  sp.soldier = mk(30, 44, 15, 41, g => {
    stick(g, 24, 4, 24, 33, '#6b4a2e', 2)
    ln(g, 24, 1.5, 24, 12, '#d5dcea', 1.4)
    rect(g, 10, 29, 4.6, 10, 1.5, '#2c4a9a')
    rect(g, 15.4, 29, 4.6, 10, 1.5, '#2c4a9a')
    rect(g, 9.4, 36.5, 5.8, 4, 1.6, '#1a1420')
    rect(g, 14.8, 36.5, 5.8, 4, 1.6, '#1a1420')
    rect(g, 8, 17, 14, 14, 4, lg(g, 8, 0, 22, 0, ['#ff6b78', '#e02a40', '#99122a']))
    ln(g, 9.5, 18.5, 20.5, 29, '#ffffff', 1.8)
    ln(g, 20.5, 18.5, 9.5, 29, '#ffffff', 1.8)
    ell(g, 15, 23.7, 1.6, 1.6, '#ffd34d', null)
    rect(g, 8, 28, 14, 2.4, 1, '#1a1420', null)
    ell(g, 15, 29.2, 1.4, 1.1, '#ffd34d', null)
    rect(g, 4.8, 18, 3.8, 10, 1.8, '#d22a3e')
    ell(g, 6.7, 28.6, 1.9, 1.9, '#f7d4b8')
    rect(g, 21.2, 18, 3.8, 6, 1.8, '#d22a3e')
    ell(g, 24, 23, 2, 2, '#f7d4b8')
    ell(g, 8.6, 18, 2.8, 1.7, '#ffd34d')
    ell(g, 21.4, 18, 2.8, 1.7, '#ffd34d')
    ell(g, 15, 13.5, 5.4, 5.2, rg(g, 15, 13.5, 6, ['#ffe6d2', '#f3c6a5'], 13.5, 12))
    ell(g, 12.4, 15, 1.4, 0.9, 'rgba(255,110,120,.55)', null)
    ell(g, 17.6, 15, 1.4, 0.9, 'rgba(255,110,120,.55)', null)
    ell(g, 13.2, 13, 0.8, 1, '#1a1420', null)
    ell(g, 16.8, 13, 0.8, 1, '#1a1420', null)
    g.beginPath()
    g.moveTo(12.5, 16.4)
    g.quadraticCurveTo(15, 14.8, 17.5, 16.4)
    g.strokeStyle = '#5a3422'
    g.lineWidth = 1.3
    g.stroke()
    rect(g, 10, 2.5, 10, 9, 1.8, lg(g, 0, 2, 0, 11, ['#4a4460', '#120e18']))
    rect(g, 10, 8.6, 10, 2, 0.6, '#ffcf3f', null)
    ell(g, 15, 5.6, 1.8, 1.8, '#ffd34d')
    ell(g, 15, 2.4, 2.2, 2.2, rg(g, 15, 2.4, 2.4, ['#ff9aa8', '#e0203c']))
  })

  sp.nutcracker = mk(42, 60, 21, 57, g => {
    stick(g, 32, 34, 38.5, 8, '#eef3fb', 1.8)
    ln(g, 29, 33, 35, 35.5, '#ffcf3f', 2.4)
    rect(g, 13, 40, 6, 12, 2, '#f4f1ea')
    rect(g, 23, 40, 6, 12, 2, '#f4f1ea')
    rect(g, 12, 49, 8, 7, 2, '#16111c')
    rect(g, 22, 49, 8, 7, 2, '#16111c')
    rect(g, 11, 26, 20, 17, 5, lg(g, 11, 0, 31, 0, ['#ff6372', '#d81e37', '#8e0f24']))
    ln(g, 16, 27.5, 16, 41.5, '#ffd34d', 1.6)
    ln(g, 26, 27.5, 26, 41.5, '#ffd34d', 1.6)
    ell(g, 21, 30, 1.2, 1.2, '#ffd34d', null)
    ell(g, 21, 34, 1.2, 1.2, '#ffd34d', null)
    rect(g, 11, 38, 20, 3, 1, '#18121e', null)
    rect(g, 19, 37.4, 4, 4, 0.8, '#ffd34d')
    rect(g, 6, 27, 5, 13, 2.4, '#d81e37')
    ell(g, 8.5, 40.5, 2.6, 2.4, '#f3d7bd')
    rect(g, 31, 27, 5, 9, 2.4, '#d81e37')
    ell(g, 32.5, 34.5, 2.6, 2.4, '#f3d7bd')
    ell(g, 10.5, 27.5, 4, 2.4, '#ffd34d')
    ell(g, 31.5, 27.5, 4, 2.4, '#ffd34d')
    for (let i = 0; i < 4; i++) {
      ln(g, 7.5 + i * 2, 29.5, 7.5 + i * 2, 31.5, '#e3a91a', 0.9)
      ln(g, 28.5 + i * 2, 29.5, 28.5 + i * 2, 31.5, '#e3a91a', 0.9)
    }
    ell(g, 11.5, 17, 3, 6, '#f8f8ff')
    ell(g, 30.5, 17, 3, 6, '#f8f8ff')
    rect(g, 12, 9, 18, 19, 5, lg(g, 0, 9, 0, 28, ['#ffe7d3', '#f1c3a0']))
    rect(g, 13, 22, 16, 8, 4, '#fbfbff')
    rect(g, 16, 21.5, 10, 4.6, 1.2, '#ffffff', OL, 1)
    ln(g, 18.5, 21.8, 18.5, 25.8, OL, 0.8)
    ln(g, 21, 21.8, 21, 25.8, OL, 0.8)
    ln(g, 23.5, 21.8, 23.5, 25.8, OL, 0.8)
    g.beginPath()
    g.moveTo(14.5, 20.8)
    g.quadraticCurveTo(18, 18.2, 21, 20)
    g.quadraticCurveTo(24, 18.2, 27.5, 20.8)
    g.strokeStyle = '#fbfbff'
    g.lineWidth = 2.4
    g.stroke()
    ell(g, 21, 18, 2.2, 1.9, '#f2a58b')
    ell(g, 15, 18.5, 2, 1.3, 'rgba(255,90,100,.6)', null)
    ell(g, 27, 18.5, 2, 1.3, 'rgba(255,90,100,.6)', null)
    ell(g, 17.3, 15, 1.3, 1.5, '#16111c', null)
    ell(g, 24.7, 15, 1.3, 1.5, '#16111c', null)
    ell(g, 17.7, 14.5, 0.45, 0.45, '#fff', null)
    ell(g, 25.1, 14.5, 0.45, 0.45, '#fff', null)
    ln(g, 15.3, 12.6, 19, 13.3, '#16111c', 1.5)
    ln(g, 26.7, 12.6, 23, 13.3, '#16111c', 1.5)
    rect(g, 13, 0.8, 16, 10, 2, lg(g, 0, 0, 0, 11, ['#4a4460', '#100c16']))
    rect(g, 13, 8, 16, 2.2, 0.6, '#ffcf3f', null)
    poly(g, [17, 8, 17, 3.5, 19, 5.5, 21, 2.5, 23, 5.5, 25, 3.5, 25, 8], '#ffd34d', OL, 1)
    ell(g, 21, 6.2, 1.2, 1.2, '#36c3ff', null)
  })

  sp.bear = mk(36, 34, 17, 31, g => {
    ln(g, 8, 20, 3.5, 19, '#b9862a', 2)
    ell(g, 3.4, 16, 2.2, 3, '#ffcf3f')
    ell(g, 3.4, 22, 2.2, 3, '#ffcf3f')
    ell(g, 11, 30, 4, 2.6, '#8a5530')
    ell(g, 23, 30, 4, 2.6, '#8a5530')
    ell(g, 17, 23, 9, 8, rg(g, 17, 23, 11, ['#d39560', '#9c6036', '#6f3f20'], 15, 20))
    ell(g, 17, 24.5, 5.5, 5, '#ecc79d', null)
    ell(g, 8.5, 22, 3, 4.4, '#9c6036')
    stick(g, 26, 21, 30, 11, '#8a5a30', 1.6)
    rect(g, 26.5, 7.5, 8, 4.6, 1, lg(g, 0, 7, 0, 12, ['#e1e7f0', '#8d97ab']))
    ell(g, 25.5, 21, 3, 4.4, '#9c6036')
    ell(g, 10.5, 6.5, 3.2, 3.2, '#9c6036')
    ell(g, 10.5, 6.5, 1.8, 1.8, '#e8b88c', null)
    ell(g, 23.5, 6.5, 3.2, 3.2, '#9c6036')
    ell(g, 23.5, 6.5, 1.8, 1.8, '#e8b88c', null)
    ell(g, 17, 12, 8, 7, rg(g, 17, 12, 9, ['#dca06a', '#a0643a'], 15, 10))
    ell(g, 17, 14.5, 4, 3, '#efd4ae')
    ell(g, 17, 13.2, 1.6, 1.1, '#1a1420', null)
    g.beginPath()
    g.moveTo(15.5, 15.6)
    g.quadraticCurveTo(17, 16.8, 18.5, 15.6)
    g.strokeStyle = OL
    g.lineWidth = 0.8
    g.stroke()
    ell(g, 13.8, 10.5, 1.1, 1.2, '#1a1420', null)
    ell(g, 20.2, 10.5, 1.1, 1.2, '#1a1420', null)
    ell(g, 14.1, 10.1, 0.4, 0.4, '#fff', null)
    ell(g, 20.5, 10.1, 0.4, 0.4, '#fff', null)
    poly(g, [13.5, 18.5, 17, 20, 13.5, 21.5], '#e0203c', OL, 0.8)
    poly(g, [20.5, 18.5, 17, 20, 20.5, 21.5], '#e0203c', OL, 0.8)
    ell(g, 17, 20, 1.2, 1.2, '#ff4d6d', null)
  })

  sp.hussar = mk(52, 50, 26, 47, g => {
    g.beginPath()
    g.moveTo(3, 40)
    g.quadraticCurveTo(26, 52, 49, 40)
    g.strokeStyle = OL
    g.lineWidth = 5.4
    g.stroke()
    g.strokeStyle = '#d42a3c'
    g.lineWidth = 3.4
    g.stroke()
    g.strokeStyle = 'rgba(255,170,180,.7)'
    g.lineWidth = 1
    g.stroke()
    stick(g, 14, 32, 11, 42.5, '#f3efe6', 2)
    stick(g, 19, 33, 18, 45, '#f3efe6', 2)
    stick(g, 32, 33, 34, 45, '#f3efe6', 2)
    stick(g, 37, 32, 41, 42.5, '#f3efe6', 2)
    g.beginPath()
    g.moveTo(11, 27)
    g.quadraticCurveTo(3, 28, 4, 37)
    g.strokeStyle = '#c2272f'
    g.lineWidth = 3.2
    g.stroke()
    ell(g, 25, 30, 14, 7.5, rg(g, 25, 30, 15, ['#ffffff', '#ece6da', '#c9bfae'], 22, 27))
    ell(g, 19, 31, 2, 1.4, '#c1b6a3', null)
    ell(g, 27, 33, 1.6, 1.2, '#c1b6a3', null)
    ell(g, 31, 28, 1.4, 1, '#c1b6a3', null)
    poly(g, [33, 28, 37, 13, 43, 14, 40, 31], '#f1ece2')
    ell(g, 43, 16, 7, 4.6, '#f4efe6')
    poly(g, [38.5, 12, 39.5, 7, 41.5, 12], '#f1ece2', OL, 1)
    ell(g, 48, 17.5, 2.6, 2.6, '#e5dccd')
    ell(g, 49, 17.3, 0.6, 0.6, OL, null)
    ell(g, 42, 14.5, 1, 1.1, '#1a1420', null)
    g.beginPath()
    g.moveTo(38, 11)
    g.lineTo(34.5, 15.5)
    g.lineTo(36.5, 16.5)
    g.lineTo(33.5, 21)
    g.lineTo(35.5, 22)
    g.lineTo(32.5, 27)
    g.strokeStyle = '#c2272f'
    g.lineWidth = 3
    g.stroke()
    ln(g, 40, 15.5, 47, 19, '#ffcf3f', 1.2)
    rect(g, 18, 22, 13, 4, 1.5, '#3a64c8')
    rect(g, 20, 21, 4, 9, 1.5, '#d42a3c')
    rect(g, 19.5, 28.5, 5, 4, 1.2, '#16111c')
    rect(g, 20, 9, 10, 14, 3, lg(g, 20, 0, 30, 0, ['#5a98f5', '#2a5bc0', '#173a8a']))
    ln(g, 21.5, 12, 28.5, 12, '#ffd34d', 1)
    ln(g, 21.5, 15, 28.5, 15, '#ffd34d', 1)
    ln(g, 21.5, 18, 28.5, 18, '#ffd34d', 1)
    rect(g, 28, 11, 3.4, 7, 1.6, '#2a5bc0')
    stick(g, 31.5, 11, 38.5, 1, '#eef3fb', 1.4)
    ell(g, 31.5, 11, 1.8, 1.8, '#f3d7bd')
    ell(g, 25, 7.6, 4.4, 4.2, '#f6d6bc')
    ell(g, 23.6, 7.4, 0.6, 0.7, OL, null)
    ell(g, 26.6, 7.4, 0.6, 0.7, OL, null)
    ln(g, 23.2, 9.6, 26.8, 9.6, '#5a3422', 1.1)
    rect(g, 21, 0.5, 8, 4.8, 2, '#1d1722')
    poly(g, [28, 1, 31.5, 2, 29, 5], '#d42a3c', OL, 0.8)
  })

  sp.roller = mk(50, 40, 25, 37, g => {
    ell(g, 12, 30, 7, 7, rg(g, 12, 30, 7, ['#ff7a7a', '#c41f33']))
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 4
      ln(g, 12 - Math.cos(a) * 5.5, 30 - Math.sin(a) * 5.5, 12 + Math.cos(a) * 5.5, 30 + Math.sin(a) * 5.5, '#ffd34d', 1)
    }
    ell(g, 12, 30, 2, 2, '#ffd34d')
    rect(g, 8, 16, 26, 12, 3, lg(g, 0, 16, 0, 28, ['#5fe08c', '#22a050', '#137036']))
    rect(g, 8, 20, 26, 2, 0, '#ffd34d', null)
    rect(g, 9, 5, 13, 12, 2, lg(g, 0, 5, 0, 17, ['#fff2d8', '#e9c99a']))
    rect(g, 11.5, 7.5, 8, 6, 1.4, '#8fd0ff')
    ell(g, 15.5, 11, 2.4, 2.4, '#f6d6bc', null)
    rect(g, 13.2, 7.8, 4.6, 1.8, 0.8, '#2a5bc0', null)
    rect(g, 7, 2.5, 17, 3.5, 1.6, '#d42a3c')
    rect(g, 26, 6, 5, 11, 1.2, lg(g, 26, 0, 31, 0, ['#ffe27a', '#d99a12']))
    rect(g, 25, 4.5, 7, 2.6, 1, '#e0a92a')
    rect(g, 31, 18, 6, 5, 1, '#137036')
    ell(g, 38, 29, 9, 9, lg(g, 29, 0, 47, 0, ['#dce3ee', '#9aa6bb', '#5d6880']))
    ell(g, 38, 29, 4.5, 4.5, null, '#ffd34d', 2)
    ell(g, 38, 29, 1.6, 1.6, '#ffd34d', null)
  })

  sp.snowman = mk(44, 58, 22, 55, g => {
    stick(g, 11, 30, 2, 20, '#6b4426', 1.6)
    ln(g, 5, 23.5, 2, 19.5, '#6b4426', 1.2)
    stick(g, 33, 30, 42, 21, '#6b4426', 1.6)
    ln(g, 39, 24, 42.5, 25, '#6b4426', 1.2)
    ell(g, 22, 44, 15, 11.5, rg(g, 22, 44, 16, SNOWBALL, 17, 39))
    ell(g, 22, 29, 11, 9, rg(g, 22, 29, 12, SNOWBALL, 18, 25))
    rect(g, 13, 19.5, 18, 4.5, 2, '#e0203c')
    ln(g, 17, 20, 17, 23.5, '#1f9a52', 1.4)
    ln(g, 22, 20, 22, 23.5, '#1f9a52', 1.4)
    ln(g, 27, 20, 27, 23.5, '#1f9a52', 1.4)
    rect(g, 25, 21.5, 5, 10, 2, '#e0203c')
    ln(g, 25.5, 27, 29.5, 27, '#1f9a52', 1.4)
    ell(g, 22, 14, 8.5, 8, rg(g, 22, 14, 9, SNOWBALL, 19, 11))
    ell(g, 22, 28, 1.4, 1.4, '#1d1a24', null)
    ell(g, 22, 33, 1.4, 1.4, '#1d1a24', null)
    ell(g, 22, 41, 1.6, 1.6, '#1d1a24', null)
    ell(g, 22, 47, 1.6, 1.6, '#1d1a24', null)
    ell(g, 19, 12.5, 1.2, 1.3, '#1d1a24', null)
    ell(g, 25, 12.5, 1.2, 1.3, '#1d1a24', null)
    poly(g, [22, 15, 31, 17, 22, 17.8], '#ff8a1f', '#b8520e', 0.8)
    const sm = [[18.5, 18.5], [20.1, 19.4], [22, 19.7], [23.9, 19.4], [25.5, 18.5]]
    sm.forEach(p => ell(g, p[0], p[1], 0.7, 0.7, '#1d1a24', null))
    poly(g, [15, 7.5, 29, 7.5, 27, 1, 17, 1], lg(g, 15, 0, 29, 0, ['#ff6a6a', '#d42a3c', '#9c1328']))
    rect(g, 14, 6.5, 16, 2.4, 1, '#a8182a')
  })

  sp.cannon = mk(48, 38, 24, 35, g => {
    g.save()
    g.translate(22, 21)
    g.rotate(-0.45)
    g.beginPath()
    g.roundRect(-6, -5.5, 28, 11, 5)
    paint(g, '#ffffff', null)
    g.beginPath()
    g.roundRect(-6, -5.5, 28, 11, 5)
    stripes(g, -6, -5.5, 28, 11, '#e0203c', 7)
    g.beginPath()
    g.roundRect(-6, -5.5, 28, 11, 5)
    paint(g, null)
    rect(g, 20, -6.8, 4, 13.6, 1.5, '#ffd34d')
    g.restore()
    poly(g, [7, 31, 13, 20, 31, 20, 37, 31], lg(g, 0, 20, 0, 31, ['#b67a44', '#7a4a24']))
    const wheel = (x, y) => {
      ell(g, x, y, 7, 7, rg(g, x, y, 7, ['#ffd34d', '#c98a1a']))
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI) / 3 + 0.3
        ln(g, x - Math.cos(a) * 5.5, y - Math.sin(a) * 5.5, x + Math.cos(a) * 5.5, y + Math.sin(a) * 5.5, '#8a5a1a', 1.2)
      }
      ell(g, x, y, 2, 2, '#e0203c')
    }
    wheel(13, 30)
    wheel(32, 30)
  })

  sp.mouse = mk(34, 36, 17, 33, g => {
    mouseBody(g, '#bdb8c8', '#8a8498', '#5f5a70')
    rect(g, 12, 6, 10, 5.5, 2.4, lg(g, 12, 0, 22, 0, ['#f5f8fc', '#b3bccd', '#8c96aa']))
    for (let i = 0; i < 3; i++) ell(g, 14.5 + i * 2.5, 8.6, 0.5, 0.5, '#7d879c', null)
    stick(g, 26, 30, 31, 13, '#dfe5ef', 1.2)
    ell(g, 26, 30, 1.7, 1.7, '#ff3b5c')
  })

  sp.candle = mk(34, 36, 17, 33, g => {
    mouseBody(g, '#c2b2a6', '#8e7a6c', '#5e4c40')
    poly(g, [10, 20, 24, 20, 26, 31, 8, 31], 'rgba(122,40,140,.85)', OL, 1)
    rect(g, 23, 14, 4.6, 15, 1.2, lg(g, 23, 0, 27.6, 0, ['#fff8e6', '#e9dcc0']))
    ell(g, 24, 15.5, 1, 2, '#fff8e6', null)
    ln(g, 25.3, 14, 25.3, 11.6, OL, 0.9)
    ell(g, 23.5, 23, 2, 2, '#c9c2d4')
    rect(g, 12, 6, 10, 5, 2.4, '#6a2a8a')
  }, { flame: [8.3, -23] })

  sp.rat = mk(44, 48, 22, 45, g => {
    g.beginPath()
    g.moveTo(12, 38)
    g.bezierCurveTo(0, 42, 0, 26, 5, 22)
    g.strokeStyle = '#c98a94'
    g.lineWidth = 2.4
    g.stroke()
    stick(g, 34, 44, 38, 4, '#7a5536', 1.6)
    poly(g, [36.5, 6, 38.4, -1, 40.4, 6.6], '#e1e7f0', OL, 1)
    ell(g, 16, 43.5, 4, 2.2, '#d98d99')
    ell(g, 28, 43.5, 4, 2.2, '#d98d99')
    ell(g, 22, 33, 10.5, 10, rg(g, 22, 33, 12, ['#9a8676', '#6b5a4e', '#463a33'], 19, 29))
    rect(g, 15, 27, 14, 13, 4, lg(g, 15, 0, 29, 0, ['#e7ecf4', '#a3adbf', '#6f7a90']))
    rect(g, 15, 33, 14, 3, 1, '#6a2a8a', null)
    ell(g, 13, 13, 5, 5, '#7a6858')
    ell(g, 13, 13, 3, 3, '#e3a0ad', null)
    ell(g, 31, 13, 5, 5, '#7a6858')
    ell(g, 31, 13, 3, 3, '#e3a0ad', null)
    ell(g, 22, 19, 9, 7.6, rg(g, 22, 19, 10, ['#a08c7c', '#6b5a4e'], 20, 16))
    ell(g, 22, 23.5, 4.4, 3, '#c8b9ab')
    ell(g, 22, 22, 1.6, 1.2, '#ff6f93', null)
    ell(g, 18.4, 18, 1.5, 1.7, '#ff2a3a', null)
    ell(g, 25.6, 18, 1.5, 1.7, '#ff2a3a', null)
    ln(g, 16, 16, 20, 17, OL, 1.2)
    ln(g, 28, 16, 24, 17, OL, 1.2)
    rect(g, 15, 9, 14, 6, 3, lg(g, 15, 0, 29, 0, ['#e7ecf4', '#8c96aa']))
    poly(g, [20, 9.5, 22, 3, 24, 9.5], '#c9d0dc', OL, 1)
    ell(g, 10, 33, 7, 8, rg(g, 10, 33, 8, ['#a3354f', '#6a1430']))
    poly(g, [7, 33, 7, 29.5, 8.6, 31, 10, 28.5, 11.4, 31, 13, 29.5, 13, 33], '#ffd34d', OL, 0.7)
  })

  sp.catapult = mk(54, 42, 27, 38, g => {
    rect(g, 8, 26, 38, 6, 2, lg(g, 0, 26, 0, 32, ['#a87040', '#6e4422']))
    stick(g, 18, 26, 24, 12, '#8a5a30', 2.4)
    stick(g, 34, 26, 28, 12, '#8a5a30', 2.4)
    stick(g, 26, 22, 42, 6, '#9a6a3a', 2.2)
    ell(g, 43, 5.5, 6, 3, '#6e4422')
    poly(g, [38, 5, 47, 1, 48, 6], '#ffd23f', OL, 1)
    ell(g, 44.5, 4, 0.8, 0.8, '#d99a1c', null)
    rect(g, 22, 10, 10, 4, 1.5, '#5d6880')
    const wheel = x => {
      ell(g, x, 33, 6, 6, rg(g, x, 33, 6, ['#b67a44', '#6e4422']))
      ln(g, x - 4.5, 33, x + 4.5, 33, '#4a2e16', 1)
      ln(g, x, 28.5, x, 37.5, '#4a2e16', 1)
    }
    wheel(13)
    wheel(41)
    stick(g, 10, 26, 10, 10, '#6e4422', 1.2)
    poly(g, [10, 10, 2, 13, 10, 16], '#6a2a8a', OL, 0.8)
  })

  sp.king = mk(100, 100, 50, 95, g => {
    g.beginPath()
    g.moveTo(26, 86)
    g.bezierCurveTo(4, 96, 2, 66, 10, 58)
    g.strokeStyle = '#d98d99'
    g.lineWidth = 3.4
    g.stroke()
    ell(g, 38, 93, 7, 3.4, '#d98d99')
    ell(g, 62, 93, 7, 3.4, '#d98d99')
    ell(g, 50, 66, 20, 24, rg(g, 50, 66, 24, ['#a59fb6', '#6e6882', '#4a4560'], 45, 58))
    poly(g, [26, 42, 74, 42, 86, 91, 14, 91], lg(g, 14, 0, 86, 0, ['#3a1452', '#7a2aa0', '#9a3ac4', '#5a1a7a', '#2e0e42']))
    poly(g, [42, 44, 58, 44, 56, 91, 44, 91], rg(g, 50, 66, 20, ['#c4bdd2', '#8a8498']), OL, 1)
    rect(g, 14, 86, 72, 7, 3, '#ffffff')
    for (let i = 0; i < 9; i++) ell(g, 19 + i * 8, 89.5, 0.9, 1.5, '#16101c', null)
    rect(g, 24, 39, 52, 7, 3.5, '#ffffff')
    for (let i = 0; i < 6; i++) ell(g, 29 + i * 8.5, 42.5, 0.9, 1.5, '#16101c', null)
    stick(g, 80, 92, 86, 34, '#ffcf3f', 2.6)
    ell(g, 86, 32, 5, 5, rg(g, 86, 32, 5, ['#ff9aa8', '#d4123a'], 84.5, 30.5))
    ell(g, 79, 66, 4, 4, '#a59fb6')
    const heads = [-3, 3, -2, 2, -1, 1, 0]
    heads.forEach(i => {
      const s = i === 0 ? 1.35 : 1 - Math.abs(i) * 0.05
      const x = 50 + i * 10.5
      const y = 30 - (3 - Math.abs(i)) * 2.6 + (i === 0 ? -4 : 0)
      mouseHead(g, x, y, s, '#ff2a3a')
    })
  })

  sp.tree = mk(116, 168, 58, 156, g => {
    rect(g, 51, 136, 14, 18, 2, lg(g, 51, 0, 65, 0, ['#8a5a33', '#5a3519']))
    const r = rnd(42)
    const tiers = [[146, 54, 44], [120, 46, 40], [96, 38, 36], [74, 30, 32], [54, 22, 30]]
    const balls = ['#ff3b5c', '#ffd34d', '#4fb3ff', '#e7ecf4', '#ff8a1f', '#b05cff']
    const lights = []
    tiers.forEach(([yb, hw, ht], ti) => {
      firTier(g, 58, yb, hw, ht, ['#0c4430', '#1d7d4c', '#17683f', '#0a3a25'])
      for (let k = 0; k <= 8; k++) {
        const t = k / 8
        const x0 = 58 - hw * 0.72, y0 = yb - ht * 0.36, cx = 58, cy = yb - ht * 0.02, x1 = 58 + hw * 0.76, y1 = yb - ht * 0.14
        const x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1
        const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1
        lights.push([x - 58, y - 156, (k + ti) % 4])
      }
      g.beginPath()
      g.moveTo(58 - hw * 0.72, yb - ht * 0.36)
      g.quadraticCurveTo(58, yb - ht * 0.02, 58 + hw * 0.76, yb - ht * 0.14)
      g.strokeStyle = 'rgba(255,214,90,.9)'
      g.lineWidth = 1.3
      g.stroke()
      const n = 3 + (ti < 2 ? 1 : 0)
      for (let k = 0; k < n; k++) {
        const f = 0.2 + r() * 0.5
        const x = 58 + (r() * 2 - 1) * hw * (1 - f) * 0.75
        const y = yb - ht * f
        const col = balls[Math.floor(r() * balls.length)]
        ln(g, x, y - 3.5, x, y - 5.5, '#d9c27a', 0.7)
        ell(g, x, y, 3.4, 3.4, rg(g, x, y, 3.6, ['#ffffff', col, col], x - 1.2, y - 1.2), OL, 0.8)
      }
    })
    g.save()
    g.shadowColor = 'rgba(255,220,80,.9)'
    g.shadowBlur = 8
    star(g, 58, 16, 11, 4.6, 5, rg(g, 58, 16, 11, ['#fff8c8', '#ffd34d', '#f0a400'], 56, 13), '#a86a00', 1.2)
    g.restore()
    const present = (x, y, w, h, c1, c2) => {
      rect(g, x, y, w, h, 2, lg(g, x, 0, x + w, 0, [c1, c1, shade(c1)]))
      rect(g, x + w / 2 - 2, y, 4, h, 0, c2, null)
      rect(g, x, y + h * 0.35, w, 3.4, 0, c2, null)
      ell(g, x + w / 2 - 3.5, y - 1.8, 3.5, 2.4, c2)
      ell(g, x + w / 2 + 3.5, y - 1.8, 3.5, 2.4, c2)
      ell(g, x + w / 2, y - 1, 1.6, 1.6, c2)
    }
    present(14, 142, 24, 18, '#e0203c', '#ffd34d')
    present(80, 140, 24, 20, '#2f7de0', '#ffffff')
    present(36, 150, 15, 11, '#ffcf3f', '#e0203c')
    present(66, 152, 13, 10, '#1f9a52', '#ff3b5c')
    sp._treeLights = lights
  })
  sp.tree.lights = sp._treeLights
  sp.tree.star = [0, 16 - 156]

  sp.workshop = mk(108, 120, 54, 112, g => {
    rect(g, 12, 56, 84, 52, 3, lg(g, 0, 56, 0, 108, ['#dc9e5e', '#b8743a', '#93562a']))
    const r = rnd(7)
    for (let i = 0; i < 30; i++) ell(g, 16 + r() * 76, 62 + r() * 42, 0.8, 0.8, 'rgba(110,60,25,.5)', null)
    g.beginPath()
    for (let x = 12; x < 96; x += 6) g.arc(x + 3, 60, 3, 0, Math.PI)
    g.strokeStyle = '#ffffff'
    g.lineWidth = 2.6
    g.stroke()
    ;[22, 70].forEach(wx => {
      rect(g, wx, 66, 16, 16, 3, rg(g, wx + 8, 74, 12, ['#fff8d0', '#ffd25a', '#ff9f2a']), '#ffffff', 2.4)
      ln(g, wx + 8, 66, wx + 8, 82, '#ffffff', 1.6)
      ln(g, wx, 74, wx + 16, 74, '#ffffff', 1.6)
      rect(g, wx - 2, 82, 20, 3, 1.5, '#ffffff', null)
    })
    rect(g, 46, 78, 16, 30, [8, 8, 0, 0], lg(g, 46, 0, 62, 0, ['#9a4a33', '#6e2a1c']))
    ell(g, 58.5, 94, 1.3, 1.3, '#ffd34d', null)
    ell(g, 54, 70, 6, 6, null, '#1f8a4c', 3.4)
    ell(g, 54, 70, 6, 6, null, '#2fbf6a', 1)
    ;[[50, 66], [57, 67], [52, 75], [59, 72]].forEach(p => ell(g, p[0], p[1], 1, 1, '#ff3b5c', null))
    poly(g, [50.5, 74, 54, 76, 50.5, 78], '#e0203c', OL, 0.7)
    poly(g, [57.5, 74, 54, 76, 57.5, 78], '#e0203c', OL, 0.7)
    poly(g, [4, 60, 54, 16, 104, 60], lg(g, 0, 16, 0, 60, ['#f0505e', '#c22636', '#86101f']))
    for (let row = 0; row < 4; row++) {
      const y = 30 + row * 8
      const hw = ((y - 16) / 44) * 50
      g.beginPath()
      for (let x = 54 - hw + 4; x < 54 + hw - 4; x += 7) g.arc(x + 3.5, y, 3.5, 0, Math.PI)
      g.strokeStyle = 'rgba(110,10,25,.55)'
      g.lineWidth = 1
      g.stroke()
    }
    poly(g, [18, 48, 54, 17, 90, 48, 83, 46, 76, 51, 68, 45, 60, 50, 52, 44, 44, 50, 36, 45, 27, 50], lg(g, 0, 17, 0, 50, ['#ffffff', '#e4eefa']), '#b9cbe6', 1)
    rect(g, 74, 22, 12, 22, 1.5, lg(g, 74, 0, 86, 0, ['#b45a42', '#7e3626']))
    ln(g, 74, 29, 86, 29, 'rgba(60,20,10,.5)', 0.8)
    ln(g, 74, 36, 86, 36, 'rgba(60,20,10,.5)', 0.8)
    ell(g, 80, 22, 8, 3.4, '#ffffff', '#b9cbe6', 1)
    for (let x = 8; x < 100; x += 7) {
      const y = 60 - Math.abs(x - 54) * 0.02
      poly(g, [x, y, x + 2.4, y + 3 + ((x * 7) % 5), x + 4.8, y], '#dff3ff', null)
    }
    rect(g, 42, 46, 24, 9, 2, '#f8e7c6')
    ell(g, 54, 50.5, 2.8, 2.8, null, '#7a4a2a', 1.6)
    ell(g, 54, 50.5, 0.9, 0.9, '#7a4a2a', null)
    const cane = x => {
      ln(g, x, 108, x, 84, OL, 4.4)
      ln(g, x, 108, x, 84, '#ffffff', 3)
      g.setLineDash([3, 3])
      ln(g, x, 108, x, 84, '#e0203c', 3)
      g.setLineDash([])
      g.beginPath()
      g.arc(x + 3, 84, 3, Math.PI, 0)
      g.strokeStyle = '#e0203c'
      g.lineWidth = 3
      g.stroke()
    }
    cane(40)
    cane(66)
  }, { smoke: [26, -94], windows: [[-24, -38], [24, -38]] })

  sp.fort = mk(108, 112, 54, 104, g => {
    const ice = ['#ffffff', '#d9e7f7', '#a9c1e0']
    rect(g, 14, 44, 80, 58, 2, lg(g, 0, 44, 0, 102, ice))
    for (let y = 53; y < 102; y += 9) {
      ln(g, 14, y, 94, y, 'rgba(140,170,210,.7)', 0.8)
      for (let x = 14 + ((y / 9) % 2) * 9; x < 94; x += 18) ln(g, x, y - 9, x, y, 'rgba(140,170,210,.6)', 0.8)
    }
    ;[4, 80].forEach(x => {
      rect(g, x, 26, 24, 76, 3, lg(g, x, 0, x + 24, 0, ['#ffffff', '#dfeaf8', '#a9c1e0']))
      for (let k = 0; k < 3; k++) rect(g, x + k * 8.5, 18, 7, 9, 1.5, '#f4f8ff')
      for (let k = 0; k < 4; k++) poly(g, [x + 3 + k * 6, 27, x + 4.5 + k * 6, 32 + (k % 2) * 2, x + 6 + k * 6, 27], '#cfeeff', null)
      rect(g, x + 8, 50, 8, 12, [4, 4, 0, 0], '#5577aa')
    })
    for (let k = 0; k < 6; k++) rect(g, 28 + k * 9, 37, 7, 8, 1.5, '#f4f8ff')
    g.beginPath()
    g.moveTo(41, 102)
    g.lineTo(41, 76)
    g.arc(54, 76, 13, Math.PI, 0)
    g.lineTo(67, 102)
    g.closePath()
    paint(g, lg(g, 0, 63, 0, 102, ['#1c3460', '#3a64a8']))
    for (let x = 45; x < 66; x += 5) ln(g, x, 66, x, 102, 'rgba(200,235,255,.8)', 1.2)
    flake(g, 54, 54, 5, '#5aa8e8', 1.6)
    stick(g, 16, 18, 16, 3, '#6b4a2e', 1.2)
    poly(g, [16, 3, 29, 7, 16, 11], '#e0203c', OL, 0.9)
    stick(g, 92, 18, 92, 3, '#6b4a2e', 1.2)
    poly(g, [92, 3, 105, 7, 92, 11], '#1f9a52', OL, 0.9)
  })

  sp.extractor = mk(76, 80, 38, 72, g => {
    ell(g, 38, 62, 32, 12, rg(g, 38, 62, 32, ['#ffffff', '#dbe8f7', '#a8c0e0'], 32, 56))
    rect(g, 20, 30, 36, 30, 7, lg(g, 20, 0, 56, 0, ['#8a5530', '#cf9358', '#8a5530']))
    for (let x = 26; x < 52; x += 6) ln(g, x, 31, x, 59, 'rgba(80,40,15,.45)', 0.9)
    rect(g, 19, 35, 38, 3.4, 1, '#6d7890')
    rect(g, 19, 51, 38, 3.4, 1, '#6d7890')
    ell(g, 38, 44.5, 6.5, 6.5, '#e8f4ff', '#5aa8e8', 1)
    flake(g, 38, 44.5, 4.6, '#3a8ad8', 1.3)
    poly(g, [24, 31, 52, 31, 58, 16, 18, 16], lg(g, 18, 0, 58, 0, ['#f4f7fc', '#a7b4c8', '#e1e7f0']))
    ell(g, 38, 16, 20, 4, '#c9d4e4')
    ell(g, 38, 15.5, 17, 3, '#ffffff', null)
    ell(g, 32, 14, 5, 2.6, '#ffffff', null)
    ell(g, 43, 13.6, 6, 3, '#ffffff', null)
    rect(g, 54, 44, 14, 5, 2, '#a7b4c8')
    ell(g, 68, 50, 5, 2.6, '#ffffff', null)
  }, { gear: [24, -42] })

  const log = (g, x, y, len, rr) => {
    rect(g, x, y - rr, len, rr * 2, rr, lg(g, 0, y - rr, 0, y + rr, ['#c98a50', '#9a5e2e', '#6e3e1c']))
    ell(g, x + len - rr * 0.4, y, rr * 0.75, rr, '#f0c98e', OL, 1)
    ell(g, x + len - rr * 0.4, y, rr * 0.35, rr * 0.5, null, '#b27b45', 0.8)
  }

  sp.sawmill = mk(80, 84, 40, 74, g => {
    ell(g, 40, 66, 36, 11, rg(g, 40, 66, 36, ['#ffffff', '#dbe8f7', '#a8c0e0'], 34, 60))
    rect(g, 14, 32, 46, 32, 2, '#7a4521')
    for (let y = 35; y < 64; y += 6) log(g, 12, y, 50, 3.2)
    rect(g, 30, 44, 13, 20, [6, 6, 0, 0], lg(g, 30, 0, 43, 0, ['#5a2e14', '#3e1e0c']))
    ell(g, 40, 54, 1.2, 1.2, '#ffd34d', null)
    rect(g, 18, 41, 9, 9, 1.5, rg(g, 22.5, 45.5, 7, ['#fff8d0', '#ffd25a', '#ff9f2a']), '#5a2e14', 1.6)
    poly(g, [6, 35, 37, 12, 68, 35], lg(g, 0, 12, 0, 35, ['#a8643a', '#7a4521']))
    poly(g, [10, 33, 37, 13, 64, 33, 58, 31, 52, 35, 45, 30, 37, 34, 29, 30, 21, 35, 15, 31], lg(g, 0, 13, 0, 35, ['#ffffff', '#e4eefa']), '#b9cbe6', 1)
    for (let x = 10; x < 66; x += 6) poly(g, [x, 34, x + 2, 37 + ((x * 7) % 4), x + 4, 34], '#dff3ff', null)
    g.save()
    g.translate(66, 50)
    for (let i = 0; i < 12; i++) {
      g.rotate(Math.PI / 6)
      poly(g, [-2, -11, 2, -11, 0, -14], '#cfd6e2', OL, 0.8)
    }
    g.restore()
    ell(g, 66, 50, 11, 11, rg(g, 64, 47, 12, ['#ffffff', '#c3ccda', '#8592a8']), OL, 1.2)
    ell(g, 66, 50, 3, 3, '#e0203c', OL, 0.9)
    log(g, 4, 66, 26, 4)
    log(g, 8, 59, 22, 4)
    log(g, 46, 70, 22, 3.6)
  })

  sp.stump = mk(28, 22, 14, 16, g => {
    ell(g, 14, 16, 12, 5, 'rgba(90,120,180,.25)', null)
    rect(g, 6, 7, 16, 9, 3, lg(g, 6, 0, 22, 0, ['#6e3e1c', '#9a5e2e', '#6e3e1c']))
    ell(g, 14, 7, 8, 3.4, '#e8c08a', OL, 1)
    ell(g, 14, 7, 4, 1.6, null, '#b27b45', 0.8)
    ell(g, 10, 6, 4, 1.6, '#ffffff', null)
  })

  sp.log = mk(24, 12, 12, 6, g => log(g, 1, 6, 22, 4.4))

  sp.gear = mk(22, 22, 11, 11, g => {
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4
      g.save()
      g.translate(11, 11)
      g.rotate(a)
      rect(g, -2, -10, 4, 4, 1, '#e0203c', OL, 1)
      g.restore()
    }
    ell(g, 11, 11, 7.6, 7.6, rg(g, 11, 11, 8, ['#ff7a8a', '#c41f33']))
    ell(g, 11, 11, 3, 3, '#ffd34d')
  })

  sp.tower = mk(72, 108, 36, 98, g => {
    rect(g, 12, 82, 48, 16, 4, '#ffffff', null)
    g.beginPath()
    g.roundRect(12, 82, 48, 16, 4)
    stripes(g, 12, 82, 48, 16, '#e0203c', 9)
    rect(g, 12, 82, 48, 16, 4, null)
    rect(g, 16, 36, 40, 48, 6, lg(g, 16, 0, 56, 0, ['#dc9e5e', '#b8743a', '#8a4f25']))
    ;[48, 66].forEach(y => {
      g.beginPath()
      g.moveTo(16, y)
      for (let x = 16; x < 56; x += 5) g.quadraticCurveTo(x + 2.5, y + 4, x + 5, y)
      g.strokeStyle = '#ffffff'
      g.lineWidth = 2.2
      g.stroke()
    })
    rect(g, 31, 53, 10, 12, [5, 5, 1, 1], '#2a1b33')
    ell(g, 24, 58, 2, 2, '#ff3b5c', null)
    ell(g, 48, 58, 2, 2, '#4fb3ff', null)
    ell(g, 24, 74, 2, 2, '#ffd34d', null)
    ell(g, 48, 74, 2, 2, '#1f9a52', null)
    rect(g, 10, 28, 52, 10, 3, '#fbf3e4')
    for (let x = 12; x < 60; x += 6) ell(g, x + 3, 38, 2.6, 2.4 + ((x * 3) % 4) * 0.5, '#fbf3e4', null)
    for (let k = 0; k < 4; k++) rect(g, 10 + k * 14, 19, 10, 10, 2, '#cf8d50')
    g.save()
    g.translate(38, 24)
    g.rotate(-0.25)
    g.beginPath()
    g.roundRect(-4, -4, 26, 8, 4)
    paint(g, '#ffffff', null)
    g.beginPath()
    g.roundRect(-4, -4, 26, 8, 4)
    stripes(g, -4, -4, 26, 8, '#1f9a52', 6)
    rect(g, -4, -4, 26, 8, 4, null)
    rect(g, 20, -5, 3.6, 10, 1.4, '#ffd34d')
    g.restore()
    ell(g, 36, 25, 6, 6, '#e0203c')
  }, { muzzle: [24, -82] })

  sp.wall = mk(36, 40, 18, 34, g => {
    rect(g, 2, 12, 32, 22, 6, lg(g, 0, 12, 0, 34, ['#ffffff', '#dde9f7', '#a9c1e0']))
    ln(g, 3, 23, 33, 23, 'rgba(140,170,210,.8)', 1)
    ln(g, 18, 13, 18, 23, 'rgba(140,170,210,.8)', 1)
    ln(g, 10, 23, 10, 33, 'rgba(140,170,210,.8)', 1)
    ln(g, 26, 23, 26, 33, 'rgba(140,170,210,.8)', 1)
    ell(g, 9, 12.5, 7.4, 4, '#ffffff', null)
    ell(g, 19, 11.2, 8, 4.6, '#ffffff', null)
    ell(g, 28, 12.5, 6.4, 3.8, '#ffffff', null)
  })

  sp.nest = mk(112, 96, 56, 88, g => {
    ell(g, 56, 64, 52, 27, rg(g, 56, 64, 52, ['#7a675e', '#4e403a', '#2e2522'], 50, 52))
    const r = rnd(5)
    for (let i = 0; i < 14; i++) ell(g, 16 + r() * 80, 50 + r() * 28, 2 + r() * 3, 1.5 + r() * 2, 'rgba(30,20,18,.45)', null)
    g.save()
    g.translate(30, 50)
    g.rotate(-0.2)
    rect(g, -15, -3, 30, 6, 1, '#8a6040')
    ell(g, -11, 0, 0.8, 0.8, '#ccc', null)
    ell(g, 11, 0, 0.8, 0.8, '#ccc', null)
    g.restore()
    g.save()
    g.translate(80, 52)
    g.rotate(0.25)
    rect(g, -14, -3, 28, 6, 1, '#7a5536')
    g.restore()
    ell(g, 40, 42, 15, 5, '#eef4fc', null)
    ell(g, 74, 44, 12, 4.4, '#eef4fc', null)
    ell(g, 56, 39, 9, 3.6, '#eef4fc', null)
    ell(g, 56, 66, 23, 15, '#0a0610', '#1e1418', 3)
    ell(g, 56, 70, 18, 9, '#140c16', null)
    ;[[48, 64], [53, 64], [60, 70], [65, 70], [52, 73], [56, 73]].forEach(p => ell(g, p[0], p[1], 1.6, 1.2, '#ff2a3a', null))
    for (let i = 0; i < 6; i++) poly(g, [20 + i * 13, 82, 24 + i * 13, 78, 26 + i * 13, 83], '#ffd23f', OL, 0.6)
    stick(g, 90, 62, 90, 8, '#4a3426', 1.6)
    poly(g, [90, 9, 110, 13, 102, 18, 110, 24, 90, 24], lg(g, 90, 0, 110, 0, ['#8a3ab0', '#5a1a7a']), OL, 1)
    poly(g, [95, 20, 95, 14, 97, 16, 99, 13, 101, 16, 103, 14, 103, 20], '#ffd34d', null)
  })

  sp.cheese = mk(76, 72, 38, 64, g => {
    const wedge = (x, y, s) => {
      poly(g, [x, y, x + 46 * s, y - 10 * s, x + 58 * s, y + 4 * s, x + 12 * s, y + 14 * s], lg(g, x, y - 10 * s, x, y + 14 * s, ['#fff1a0', '#ffd23f']))
      poly(g, [x + 12 * s, y + 14 * s, x + 58 * s, y + 4 * s, x + 58 * s, y + 18 * s, x + 12 * s, y + 28 * s], '#f2b632')
      poly(g, [x, y, x + 12 * s, y + 14 * s, x + 12 * s, y + 28 * s, x, y + 14 * s], '#d99a1c')
      ell(g, x + 26 * s, y + 18 * s, 3.4 * s, 2.6 * s, '#c9871a', null)
      ell(g, x + 44 * s, y + 13 * s, 2.4 * s, 2 * s, '#c9871a', null)
      ell(g, x + 36 * s, y + 21 * s, 1.8 * s, 1.6 * s, '#c9871a', null)
      ell(g, x + 25 * s, y + 1 * s, 3 * s, 1.4 * s, '#e8b830', null)
      ell(g, x + 6 * s, y + 13 * s, 1.6 * s, 2.2 * s, '#b07a10', null)
    }
    wedge(8, 36, 1)
    wedge(18, 18, 0.72)
    stick(g, 60, 34, 60, 6, '#4a3426', 1.2)
    poly(g, [60, 6, 72, 9, 60, 13], '#6a2a8a', OL, 0.8)
  })

  sp.ctower = mk(64, 120, 32, 112, g => {
    poly(g, [8, 112, 56, 112, 46, 96, 18, 96], lg(g, 0, 96, 0, 112, ['#5a5070', '#2e2840']))
    ell(g, 32, 96, 16, 4, '#4d4560')
    rect(g, 21, 30, 22, 68, 3, lg(g, 21, 0, 43, 0, ['#d2aff0', '#9a6cc4', '#5e3a90']))
    ell(g, 32, 30, 11, 3.4, '#e0c8f0')
    ;[[24, 30, 44], [29, 30, 38], [38, 30, 52], [41, 30, 40]].forEach(([x, y0, y1]) => {
      ln(g, x, y0, x, y1, '#e6d2f6', 2.6)
      ell(g, x, y1, 1.6, 2, '#e6d2f6', null)
    })
    ln(g, 32, 30, 32, 24, OL, 1.4)
    ell(g, 32, 70, 5, 5, null, '#ffd34d', 1.4)
    poly(g, [28.5, 71, 28.5, 67.5, 30.2, 69, 32, 66.5, 33.8, 69, 35.5, 67.5, 35.5, 71], '#ffd34d', null)
  }, { flame: [0, -91] })

  sp.castle = mk(144, 160, 72, 150, g => {
    const stone = ['#7d7490', '#554c68', '#352f45']
    rect(g, 20, 64, 104, 84, 2, lg(g, 0, 64, 0, 148, stone))
    for (let y = 72; y < 148; y += 9) {
      ln(g, 20, y, 124, y, 'rgba(25,20,35,.45)', 0.8)
      for (let x = 20 + ((y / 9) % 2) * 8; x < 124; x += 16) ln(g, x, y - 9, x, y, 'rgba(25,20,35,.4)', 0.8)
    }
    for (let k = 0; k < 9; k++) rect(g, 22 + k * 11.5, 56, 8, 9, 1, stone[1])
    ;[8, 104].forEach(x => {
      rect(g, x, 46, 32, 102, 3, lg(g, x, 0, x + 32, 0, ['#8a81a0', '#554c68', '#2e2840']))
      poly(g, [x - 4, 48, x + 16, 6, x + 36, 48], lg(g, x - 4, 0, x + 36, 0, ['#9a3ac4', '#6a2a8a', '#3a1452']))
      poly(g, [x + 16, 6, x + 9, 21, x + 13, 19, x + 16, 23, x + 20, 19, x + 23, 21], '#ffffff', null)
      rect(g, x + 11, 70, 10, 14, [5, 5, 0, 0], '#ff7a2a')
      rect(g, x + 11, 100, 10, 14, [5, 5, 0, 0], '#ff7a2a')
    })
    rect(g, 50, 34, 44, 34, 2, lg(g, 50, 0, 94, 0, ['#8a81a0', '#554c68']))
    poly(g, [46, 36, 72, 2, 98, 36], lg(g, 46, 0, 98, 0, ['#9a3ac4', '#6a2a8a', '#3a1452']))
    poly(g, [72, 2, 64, 15, 68, 13, 72, 17, 76, 13, 80, 15], '#ffffff', null)
    ell(g, 72, 50, 8, 8, '#ffd23f')
    ell(g, 69, 48, 1.8, 1.8, '#d99a1c', null)
    ell(g, 75, 53, 1.4, 1.4, '#d99a1c', null)
    g.beginPath()
    g.moveTo(54, 148)
    g.lineTo(54, 112)
    g.arc(72, 112, 18, Math.PI, 0)
    g.lineTo(90, 148)
    g.closePath()
    paint(g, '#120c18')
    for (let x = 58; x < 90; x += 6) ln(g, x, 96, x, 140, '#4d4560', 1.6)
    ln(g, 54, 108, 90, 108, '#4d4560', 1.6)
    ln(g, 54, 122, 90, 122, '#4d4560', 1.6)
    ;[[36, 86], [100, 86]].forEach(([x, y]) => {
      rect(g, x, y, 10, 26, 1, '#6a2a8a')
      ell(g, x + 5, y + 10, 3, 3, '#ffd23f', null)
    })
  }, { windows: [[-48, -73], [48, -73], [-48, -43], [48, -43]] })

  sp.fir = mk(42, 64, 21, 60, g => {
    rect(g, 18, 50, 6, 10, 1.5, '#5a3519')
    firTier(g, 21, 52, 19, 22, ['#0b3b2a', '#1a6e45', '#0d4630'])
    firTier(g, 21, 38, 15, 20, ['#0b3b2a', '#1d7a4c', '#0d4630'])
    firTier(g, 21, 26, 11, 20, ['#0b3b2a', '#22875a', '#0d4630'])
  })

  sp.drift = mk(80, 52, 40, 30, g => {
    ell(g, 40, 38, 36, 11, 'rgba(90,120,180,.25)', null)
    ell(g, 24, 32, 18, 11, rg(g, 24, 32, 18, SNOWBALL, 19, 27), '#9fb8dc', 1)
    ell(g, 54, 31, 20, 13, rg(g, 54, 31, 20, SNOWBALL, 48, 25), '#9fb8dc', 1)
    ell(g, 40, 23, 16, 11, rg(g, 40, 23, 16, SNOWBALL, 35, 18), '#9fb8dc', 1)
    ;[[28, 26], [50, 21], [61, 31], [38, 33]].forEach(([x, y]) => poly(g, [x, y - 4, x + 2, y, x, y + 4, x - 2, y], '#bfefff', '#5aa8e8', 0.7))
  }, { sparks: [[-14, -8], [10, -12], [22, 0], [-4, 2]] })

  sp.yurt = mk(84, 76, 42, 68, g => {
    rect(g, 8, 40, 68, 26, 3, lg(g, 0, 40, 0, 66, ['#fbf7ee', '#e6dcc6']))
    rect(g, 8, 44, 68, 7, 0, '#c42a2a', null)
    for (let x = 12; x < 76; x += 8) {
      g.beginPath()
      g.arc(x, 47.5, 2, Math.PI * 0.2, Math.PI * 1.6)
      g.strokeStyle = '#ffd34d'
      g.lineWidth = 1.1
      g.stroke()
      g.beginPath()
      g.arc(x + 4, 47.5, 2, Math.PI * 1.2, Math.PI * 2.6)
      g.stroke()
    }
    g.beginPath()
    g.moveTo(6, 42)
    g.quadraticCurveTo(42, 2, 78, 42)
    g.closePath()
    paint(g, lg(g, 0, 18, 0, 42, ['#ffffff', '#efe6d2']))
    g.beginPath()
    g.moveTo(16, 34)
    g.quadraticCurveTo(42, 8, 68, 34)
    g.strokeStyle = '#c42a2a'
    g.lineWidth = 2
    g.stroke()
    ell(g, 42, 22.5, 8, 2.8, '#6b4426')
    g.beginPath()
    g.moveTo(22, 30)
    g.quadraticCurveTo(42, 14, 62, 30)
    g.quadraticCurveTo(42, 22, 22, 30)
    paint(g, '#ffffff', null)
    rect(g, 34, 46, 16, 20, 2, lg(g, 34, 0, 50, 0, ['#e8b43a', '#c48a1a']))
    poly(g, [42, 49, 46, 54, 42, 59, 38, 54], '#c42a2a', null)
    rect(g, 30, 64, 24, 3, 1, '#ffffff', null)
  })

  sp.ayaz = mk(64, 100, 32, 96, g => {
    poly(g, [18, 40, 46, 40, 55, 94, 9, 94], lg(g, 9, 0, 55, 0, ['#4f8ff0', '#2457b8', '#163a80']))
    ln(g, 32, 42, 32, 93, '#ffd34d', 2.4)
    rect(g, 9, 87, 46, 7, 1, '#ffd34d')
    for (let x = 12; x < 54; x += 6) {
      g.beginPath()
      g.arc(x, 90.5, 1.8, Math.PI * 0.2, Math.PI * 1.6)
      g.strokeStyle = '#2457b8'
      g.lineWidth = 1
      g.stroke()
    }
    rect(g, 15, 58, 34, 4, 1, '#d42a3c')
    poly(g, [17, 42, 9, 62, 14, 64, 21, 48], '#2457b8')
    poly(g, [47, 42, 54, 56, 50, 59, 43, 48], '#2457b8')
    rect(g, 7, 61, 8, 4, 2, '#ffffff', null)
    stick(g, 53, 95, 55, 18, '#8a5a30', 1.8)
    flake(g, 55, 14, 6, '#bfefff', 1.6)
    ell(g, 55, 14, 2.4, 2.4, '#ffffff')
    ell(g, 52, 56, 3, 3, '#f3d7bd')
    ell(g, 32, 50, 9, 15, '#ffffff', '#c9d6ea', 1)
    ell(g, 32, 31, 7.4, 7.4, '#f6d6bc')
    ell(g, 29, 30, 0.9, 1, OL, null)
    ell(g, 35, 30, 0.9, 1, OL, null)
    ell(g, 27.6, 33, 1.6, 1, 'rgba(255,90,100,.6)', null)
    ell(g, 36.4, 33, 1.6, 1, 'rgba(255,90,100,.6)', null)
    ell(g, 32, 33, 1.6, 1.3, '#f2a58b', null)
    g.beginPath()
    g.moveTo(26, 36.5)
    g.quadraticCurveTo(32, 33, 38, 36.5)
    g.strokeStyle = '#ffffff'
    g.lineWidth = 2.4
    g.stroke()
    ell(g, 23.5, 32, 3.8, 8, '#fbfbff', '#c9d6ea', 1)
    ell(g, 40.5, 32, 3.8, 8, '#fbfbff', '#c9d6ea', 1)
    ell(g, 32, 16, 9.5, 9, lg(g, 22, 0, 42, 0, ['#4f8ff0', '#2457b8']))
    ell(g, 32, 9, 2, 2, '#ffd34d')
    rect(g, 21, 21, 22, 6, 3, '#fbfbff', '#c9d6ea', 1)
    ln(g, 27, 27.2, 30.5, 26.6, '#ffffff', 1.4)
    ln(g, 37, 27.2, 33.5, 26.6, '#ffffff', 1.4)
  })

  sp.present = ['#e0203c', '#2f7de0', '#1f9a52', '#b05cff'].map((c, i) =>
    mk(28, 28, 14, 26, g => {
      const c2 = i % 2 ? '#ffffff' : '#ffd34d'
      rect(g, 3, 9, 22, 16, 2, lg(g, 3, 0, 25, 0, [c, c, shade(c)]))
      rect(g, 12, 9, 4, 16, 0, c2, null)
      rect(g, 3, 14, 22, 3, 0, c2, null)
      ell(g, 10.5, 7, 3.5, 2.4, c2)
      ell(g, 17.5, 7, 3.5, 2.4, c2)
      ell(g, 14, 8, 1.6, 1.6, c2)
    }),
  )

  sp.glow = {
    warm: glow('rgba(255,190,90,0.9)'),
    gold: glow('rgba(255,230,140,0.9)'),
    cold: glow('rgba(150,210,255,0.9)'),
    red: glow('rgba(255,70,70,0.9)'),
    green: glow('rgba(120,255,170,0.9)'),
    purple: glow('rgba(190,110,255,0.9)'),
  }

  const v = document.createElement('canvas')
  v.width = v.height = 256
  const vg = v.getContext('2d')
  const gr = vg.createRadialGradient(128, 128, 60, 128, 128, 182)
  gr.addColorStop(0, 'rgba(6,10,32,0)')
  gr.addColorStop(1, 'rgba(6,10,32,0.6)')
  vg.fillStyle = gr
  vg.fillRect(0, 0, 256, 256)
  sp.vignette = v

  return sp
}

function shade(hex) {
  const n = parseInt(hex.slice(1), 16)
  const r = Math.floor(((n >> 16) & 255) * 0.65)
  const g = Math.floor(((n >> 8) & 255) * 0.65)
  const b = Math.floor((n & 255) * 0.65)
  return `rgb(${r},${g},${b})`
}

export function getSprites() {
  if (!cache) cache = build()
  return cache
}

export function icon(type) {
  if (icons[type]) return icons[type]
  const s = getSprites()[type]
  if (!s || !s.c) return ''
  const c = document.createElement('canvas')
  c.width = c.height = 96
  const g = c.getContext('2d')
  const k = Math.min(84 / s.w, 84 / s.h)
  g.drawImage(s.c, 48 - (s.w * k) / 2, 48 - (s.h * k) / 2, s.w * k, s.h * k)
  icons[type] = c.toDataURL()
  return icons[type]
}

export function paintGround(W, H, ter, L) {
  const T = 32
  const c = document.createElement('canvas')
  c.width = W * T
  c.height = H * T
  const g = c.getContext('2d')
  const r = rnd(L.seed * 31 + 7)
  g.fillStyle = lg(g, 0, 0, W * T, H * T, ['#e8f0fa', '#dce6f4', '#e4ecf8'])
  g.fillRect(0, 0, W * T, H * T)
  for (let i = 0; i < (W * H) / 3; i++) {
    const x = r() * W * T, y = r() * H * T, rr = 40 + r() * 90
    g.fillStyle = rg(g, x, y, rr, ['rgba(150,178,222,.22)', 'rgba(150,178,222,0)'])
    g.fillRect(x - rr, y - rr, rr * 2, rr * 2)
  }
  for (let i = 0; i < (W * H) / 5; i++) {
    const x = r() * W * T, y = r() * H * T, rr = 30 + r() * 70
    g.fillStyle = rg(g, x, y, rr, ['rgba(255,255,255,.4)', 'rgba(255,255,255,0)'])
    g.fillRect(x - rr, y - rr, rr * 2, rr * 2)
  }
  const dots = ['rgba(255,255,255,.75)', 'rgba(160,188,228,.35)', 'rgba(200,215,240,.55)']
  for (let i = 0; i < W * H * 10; i++) {
    g.fillStyle = dots[i % 3]
    g.beginPath()
    g.arc(r() * W * T, r() * H * T, 0.5 + r() * 1.4, 0, Math.PI * 2)
    g.fill()
  }
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (ter[y * W + x] !== 3) continue
      for (let k = 0; k < 3; k++) {
        const px = x * T + r() * T, py = y * T + r() * T, rx = 10 + r() * 10
        ell(g, px, py + 3, rx, rx * 0.55, 'rgba(140,168,212,.35)', null)
        ell(g, px, py, rx, rx * 0.6, rg(g, px, py, rx, ['#ffffff', '#f4f8fd', '#dde8f6'], px - rx * 0.3, py - rx * 0.3), null)
      }
    }
  }
  for (const e of L.ice || []) {
    const cx = e[0] * T, cy = e[1] * T, rx = e[2] * T, ry = e[3] * T
    ell(g, cx, cy + 4, rx + 12, ry + 10, 'rgba(140,168,212,.4)', null)
    ell(g, cx, cy, rx + 10, ry + 8, '#ffffff', null)
    ell(g, cx, cy, rx, ry, lg(g, cx - rx, cy - ry, cx + rx, cy + ry, ['#d4f1ff', '#98d2f2', '#62aade', '#8cc8ee']), 'rgba(70,120,180,.5)', 2.4)
    g.save()
    g.beginPath()
    g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2)
    g.clip()
    for (let k = 0; k < 7; k++) {
      const x = cx - rx + r() * rx * 2
      ln(g, x, cy - ry, x - ry * 0.8, cy + ry, 'rgba(255,255,255,.22)', 6 + r() * 14)
    }
    for (let k = 0; k < 8; k++) {
      g.beginPath()
      let x = cx + (r() * 2 - 1) * rx * 0.8, y = cy + (r() * 2 - 1) * ry * 0.8
      g.moveTo(x, y)
      for (let s = 0; s < 4; s++) {
        x += (r() * 2 - 1) * 26
        y += (r() * 2 - 1) * 18
        g.lineTo(x, y)
      }
      g.strokeStyle = 'rgba(255,255,255,.55)'
      g.lineWidth = 0.8
      g.stroke()
    }
    for (let k = 0; k < 6; k++) {
      g.beginPath()
      g.ellipse(cx + (r() * 2 - 1) * rx * 0.4, cy + (r() * 2 - 1) * ry * 0.4, rx * (0.3 + r() * 0.4), ry * (0.2 + r() * 0.3), r() * 3, 0, Math.PI * (0.6 + r()))
      g.strokeStyle = 'rgba(255,255,255,.38)'
      g.lineWidth = 1
      g.stroke()
    }
    g.restore()
  }
  for (const e of L.rocks || []) {
    const cx = e[0] * T, cy = e[1] * T, R = e[2] * T
    ell(g, cx + 8, cy + R * 0.55, R * 1.2, R * 0.42, 'rgba(40,40,80,.3)', null)
    g.beginPath()
    g.moveTo(cx - R * 1.05, cy + R * 0.5)
    g.lineTo(cx - R * 0.12, cy - R * 1.1)
    g.quadraticCurveTo(cx, cy - R * 1.18, cx + R * 0.12, cy - R * 1.1)
    g.lineTo(cx + R * 1.05, cy + R * 0.5)
    g.quadraticCurveTo(cx, cy + R * 0.75, cx - R * 1.05, cy + R * 0.5)
    paint(g, lg(g, cx - R, 0, cx + R, 0, ['#6a6172', '#4a4252', '#2f2836', '#3a3242']), '#221c28', 1.6)
    for (let k = 1; k < 5; k++) {
      const f = k / 5
      const y = cy - R * 1.1 + f * R * 1.6
      const hw = R * 0.12 + f * R * 0.93
      g.beginPath()
      g.moveTo(cx - hw, y)
      g.quadraticCurveTo(cx, y + R * 0.12 * f, cx + hw, y)
      g.strokeStyle = 'rgba(25,20,30,.35)'
      g.lineWidth = 1.2
      g.stroke()
    }
    poly(g, [cx - R * 0.12, cy - R * 1.1, cx + R * 0.12, cy - R * 1.1, cx + R * 0.42, cy - R * 0.55, cx + R * 0.22, cy - R * 0.62, cx + R * 0.08, cy - R * 0.5, cx - R * 0.14, cy - R * 0.64, cx - R * 0.38, cy - R * 0.52], '#ffffff', null)
    for (let k = 0; k < 6; k++) {
      const a = (r() * 2 - 1) * 0.8
      const x0 = cx + a * R * 0.3, y0 = cy - R * 0.6
      ln(g, x0, y0, x0 + a * R * 0.6, y0 + R * (0.4 + r() * 0.5), 'rgba(255,255,255,.75)', 1.4 + r() * 1.6)
    }
    for (let k = 0; k < 4; k++) ell(g, cx + (r() * 2 - 1) * R * 0.9, cy + R * 0.55, 8 + r() * 10, 4 + r() * 3, '#ffffff', null)
  }
  for (let i = 0; i < W * H * 0.6; i++) {
    const x = r() * W * T, y = r() * H * T
    g.globalAlpha = 0.4 + r() * 0.6
    ln(g, x - 1.6, y, x + 1.6, y, '#ffffff', 0.7)
    ln(g, x, y - 1.6, x, y + 1.6, '#ffffff', 0.7)
  }
  g.globalAlpha = 1
  const bw = 60
  ;[[0, 0, W * T, bw, 0, 0, 0, bw], [0, H * T - bw, W * T, bw, 0, H * T, 0, H * T - bw], [0, 0, bw, H * T, 0, 0, bw, 0], [W * T - bw, 0, bw, H * T, W * T, 0, W * T - bw, 0]].forEach(
    ([x, y, w, h, x0, y0, x1, y1]) => {
      g.fillStyle = lg(g, x0, y0, x1, y1, ['rgba(20,40,80,.35)', 'rgba(20,40,80,0)'])
      g.fillRect(x, y, w, h)
    },
  )
  return c
}
