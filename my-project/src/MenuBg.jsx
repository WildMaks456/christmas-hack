import { useEffect, useRef } from 'react'
import { getSprites } from './game/sprites.js'

const LIGHTS = ['#ff4d6d', '#ffd34d', '#4fd0ff', '#7dff9a']

export default function MenuBg({ ayaz, onStar }) {
  const ref = useRef(null)
  const starRef = useRef({ x: -999, y: -999, r: 30 })
  const ayazRef = useRef(ayaz)

  useEffect(() => {
    ayazRef.current = ayaz
  }, [ayaz])

  useEffect(() => {
    const c = ref.current
    const g = c.getContext('2d')
    const sp = getSprites()
    const flakes = Array.from({ length: 200 }, () => ({ x: Math.random(), y: Math.random(), z: 0.3 + Math.random() * 0.7, p: Math.random() * 6 }))
    const stars = Array.from({ length: 110 }, () => ({ x: Math.random(), y: Math.random() * 0.6, p: Math.random() * 6, s: 0.5 + Math.random() * 1.3 }))
    const hills = Array.from({ length: 7 }, (_, i) => ({ x: 0.08 + i * 0.15 + Math.random() * 0.05, h: 0.1 + Math.random() * 0.08, w: 0.07 + Math.random() * 0.04 }))
    let raf = 0, t = 0, last = performance.now(), ay = 0

    const draw = now => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      t += dt
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const w = c.clientWidth, h = c.clientHeight
      if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
        c.width = Math.round(w * dpr)
        c.height = Math.round(h * dpr)
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      const sky = g.createLinearGradient(0, 0, 0, h)
      sky.addColorStop(0, '#050a1e')
      sky.addColorStop(0.55, '#16275a')
      sky.addColorStop(1, '#3a5294')
      g.fillStyle = sky
      g.fillRect(0, 0, w, h)
      for (let i = 0; i < 3; i++) {
        g.globalAlpha = 0.12
        g.fillStyle = i === 1 ? '#5affc8' : '#3ad7a0'
        g.beginPath()
        g.moveTo(0, h * 0.18)
        for (let x = 0; x <= w; x += 20) g.lineTo(x, h * (0.16 + i * 0.05) + Math.sin(x * 0.006 + t * 0.4 + i) * 30)
        for (let x = w; x >= 0; x -= 20) g.lineTo(x, h * (0.22 + i * 0.05) + Math.sin(x * 0.005 + t * 0.3 + i * 2) * 26)
        g.fill()
      }
      g.globalAlpha = 1
      for (const s of stars) {
        g.globalAlpha = 0.4 + Math.sin(t * 2 + s.p) * 0.4
        g.fillStyle = '#ffffff'
        g.fillRect(s.x * w, s.y * h, s.s, s.s)
      }
      g.globalAlpha = 1
      const mx = w * 0.86, my = h * 0.15
      const mg = g.createRadialGradient(mx, my, 10, mx, my, 120)
      mg.addColorStop(0, 'rgba(255,250,220,.5)')
      mg.addColorStop(1, 'rgba(255,250,220,0)')
      g.fillStyle = mg
      g.fillRect(mx - 120, my - 120, 240, 240)
      g.fillStyle = '#fff8dc'
      g.beginPath()
      g.arc(mx, my, 34, 0, Math.PI * 2)
      g.fill()
      g.fillStyle = 'rgba(220,210,170,.6)'
      g.beginPath()
      g.arc(mx - 10, my - 6, 6, 0, Math.PI * 2)
      g.arc(mx + 9, my + 9, 4, 0, Math.PI * 2)
      g.fill()
      for (const hl of hills) {
        const bx = hl.x * w, by = h * 0.72, hh = hl.h * h, hw = hl.w * w
        g.fillStyle = '#1c2546'
        g.beginPath()
        g.moveTo(bx - hw, by)
        g.lineTo(bx - hw * 0.1, by - hh)
        g.lineTo(bx + hw * 0.1, by - hh)
        g.lineTo(bx + hw, by)
        g.fill()
        g.fillStyle = '#c8d6f0'
        g.beginPath()
        g.moveTo(bx - hw * 0.1, by - hh)
        g.lineTo(bx + hw * 0.1, by - hh)
        g.lineTo(bx + hw * 0.32, by - hh * 0.66)
        g.lineTo(bx, by - hh * 0.74)
        g.lineTo(bx - hw * 0.3, by - hh * 0.64)
        g.fill()
      }
      const gr = g.createLinearGradient(0, h * 0.68, 0, h)
      gr.addColorStop(0, '#dfe8f7')
      gr.addColorStop(1, '#9fb4dc')
      g.fillStyle = gr
      g.beginPath()
      g.moveTo(0, h * 0.74)
      for (let x = 0; x <= w; x += 10) g.lineTo(x, h * 0.74 + Math.sin(x * 0.008) * 14 + Math.sin(x * 0.02) * 5)
      g.lineTo(w, h)
      g.lineTo(0, h)
      g.fill()
      const k = Math.max(1.4, Math.min(3.4, h / 270))
      const wide = w > h * 1.1
      const tx = wide ? w * 0.7 : w * 0.5, ty = h * 0.9
      const tree = sp.tree
      const tg = g.createRadialGradient(tx, ty - 80 * k, 10, tx, ty - 80 * k, 160 * k)
      tg.addColorStop(0, 'rgba(255,200,110,.35)')
      tg.addColorStop(1, 'rgba(255,200,110,0)')
      g.fillStyle = tg
      g.fillRect(tx - 160 * k, ty - 240 * k, 320 * k, 320 * k)
      g.drawImage(tree.c, tx - tree.ox * k, ty - tree.oy * k, tree.w * k, tree.h * k)
      tree.lights.forEach(([lx, ly, ci], i) => {
        const on = Math.sin(t * 3 + i * 0.9) > -0.3
        g.fillStyle = on ? LIGHTS[(ci + Math.floor(t * 1.5)) % 4] : 'rgba(60,60,80,.8)'
        g.beginPath()
        g.arc(tx + lx * k, ty + ly * k, (on ? 2.2 : 1.5) * k, 0, Math.PI * 2)
        g.fill()
      })
      const sx = tx, sy = ty + tree.star[1] * k
      starRef.current = { x: sx, y: sy, r: 16 * k }
      const sg = g.createRadialGradient(sx, sy, 2, sx, sy, 50 * k)
      sg.addColorStop(0, 'rgba(255,240,160,.8)')
      sg.addColorStop(1, 'rgba(255,240,160,0)')
      g.fillStyle = sg
      g.fillRect(sx - 50 * k, sy - 50 * k, 100 * k, 100 * k)
      const put = (s, x, y, kk, flip, bob) => {
        g.save()
        g.translate(x, y + (bob || 0))
        g.scale(flip ? -kk : kk, kk)
        g.drawImage(s.c, -s.ox, -s.oy, s.w, s.h)
        g.restore()
      }
      const b = Math.abs(Math.sin(t * 2.4))
      put(sp.nutcracker, tx - 90 * k, ty + 2, k * 1.2, false, -b * 3)
      put(sp.soldier, tx - 125 * k, ty + 6, k * 1.05, false, -Math.abs(Math.sin(t * 2.4 + 1)) * 3)
      put(sp.snowman, tx + 82 * k, ty + 4, k * 1.05, true)
      put(sp.bear, tx - 52 * k, ty + 10, k, false, -Math.abs(Math.sin(t * 3)) * 2)
      put(sp.mouse, tx + 128 * k, ty + 8, k, true, -Math.abs(Math.sin(t * 3 + 2)) * 2)
      if (ayazRef.current) {
        ay = Math.min(1, ay + dt * 1.5)
        g.globalAlpha = ay
        const ax = wide ? w * 0.42 : w * 0.16
        put(sp.ayaz, ax, ty + 6 - (1 - ay) * 20, k * 1.25)
        const ag = g.createRadialGradient(ax + 23 * k * 1.25, ty - 82 * k * 1.25, 2, ax + 23 * k * 1.25, ty - 82 * k * 1.25, 40 * k)
        ag.addColorStop(0, 'rgba(160,220,255,.7)')
        ag.addColorStop(1, 'rgba(160,220,255,0)')
        g.fillStyle = ag
        g.fillRect(ax - 60 * k, ty - 160 * k, 160 * k, 160 * k)
        g.globalAlpha = 1
      }
      g.fillStyle = '#ffffff'
      for (const f of flakes) {
        f.y += (40 * f.z * dt) / h
        f.x += ((14 * f.z + Math.sin(t + f.p) * 10) * dt) / w
        if (f.y > 1) f.y -= 1
        if (f.x > 1) f.x -= 1
        g.globalAlpha = 0.3 + f.z * 0.6
        g.beginPath()
        g.arc(f.x * w, f.y * h, f.z * 2.6, 0, Math.PI * 2)
        g.fill()
      }
      g.globalAlpha = 1
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    const click = e => {
      const r = c.getBoundingClientRect()
      const s = starRef.current
      if (Math.hypot(e.clientX - r.left - s.x, e.clientY - r.top - s.y) < s.r + 10) onStar()
    }
    window.addEventListener('pointerdown', click)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointerdown', click)
    }
  }, [onStar])

  return <canvas ref={ref} className="menu-bg" />
}
