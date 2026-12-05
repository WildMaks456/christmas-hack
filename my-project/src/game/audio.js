import musicUrl from '../musics/music-1.mp3'

let ac = null
let master = null
let music = null
let noiseBuf = null
let musicOn = true
let sfxOn = true
const last = {}

function ensure() {
  if (!ac) {
    const A = window.AudioContext || window.webkitAudioContext
    if (!A) return null
    ac = new A()
    master = ac.createGain()
    master.gain.value = 0.45
    master.connect(ac.destination)
  }
  if (ac.state === 'suspended') ac.resume()
  return ac
}

function noise() {
  if (!noiseBuf) {
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate)
    const d = noiseBuf.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  return noiseBuf
}

function tone(type, f0, f1, dur, vol, delay = 0) {
  const t = ac.currentTime + delay
  const o = ac.createOscillator()
  const g = ac.createGain()
  o.type = type
  o.frequency.setValueAtTime(f0, t)
  if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g)
  g.connect(master)
  o.start(t)
  o.stop(t + dur + 0.05)
}

function hiss(type, freq, dur, vol, delay = 0) {
  const t = ac.currentTime + delay
  const s = ac.createBufferSource()
  s.buffer = noise()
  const f = ac.createBiquadFilter()
  f.type = type
  f.frequency.value = freq
  const g = ac.createGain()
  g.gain.setValueAtTime(vol, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  s.connect(f)
  f.connect(g)
  g.connect(master)
  s.start(t, Math.random() * 0.5)
  s.stop(t + dur + 0.05)
}

function bell(f, delay, vol = 0.12) {
  tone('sine', f, 0, 0.9, vol, delay)
  tone('sine', f * 2.01, 0, 0.5, vol * 0.4, delay)
  tone('triangle', f * 3, 0, 0.25, vol * 0.2, delay)
}

const sounds = {
  shoot: () => hiss('bandpass', 1500, 0.07, 0.18),
  pof: () => hiss('lowpass', 900, 0.12, 0.22),
  hit: () => {
    hiss('lowpass', 700, 0.08, 0.25)
    tone('square', 220, 110, 0.06, 0.04)
  },
  bite: () => hiss('bandpass', 2400, 0.05, 0.12),
  thump: () => tone('sine', 140, 60, 0.18, 0.25),
  fire: () => hiss('highpass', 2500, 0.18, 0.12),
  boom: () => {
    hiss('lowpass', 500, 0.6, 0.45)
    tone('sine', 90, 35, 0.5, 0.35)
  },
  squeak: () => tone('sine', 1700 + Math.random() * 400, 2800, 0.1, 0.08),
  toy: () => {
    tone('triangle', 620, 180, 0.25, 0.12)
    hiss('bandpass', 1200, 0.1, 0.1)
  },
  select: () => tone('sine', 880, 1100, 0.05, 0.06),
  order: () => {
    tone('triangle', 520, 0, 0.06, 0.07)
    tone('triangle', 780, 0, 0.08, 0.06, 0.05)
  },
  click: () => tone('sine', 660, 0, 0.05, 0.08),
  place: () => {
    hiss('lowpass', 600, 0.15, 0.2)
    tone('triangle', 330, 0, 0.12, 0.08)
  },
  built: () => [523, 659, 784, 1047].forEach((f, i) => bell(f, i * 0.08, 0.08)),
  ready: () => {
    bell(1047, 0, 0.07)
    bell(1319, 0.09, 0.06)
  },
  error: () => tone('square', 160, 120, 0.12, 0.05),
  horn: () => {
    tone('sawtooth', 196, 0, 0.7, 0.07)
    tone('sawtooth', 147, 0, 0.7, 0.06, 0.05)
    tone('sawtooth', 220, 0, 0.5, 0.05, 0.45)
  },
  alarm: () => {
    tone('square', 880, 0, 0.1, 0.05)
    tone('square', 660, 0, 0.1, 0.05, 0.15)
  },
  roar: () => {
    tone('sawtooth', 120, 60, 1, 0.12)
    hiss('lowpass', 400, 0.9, 0.25)
  },
  weather: () => hiss('bandpass', 600, 1.4, 0.15),
  melt: () => hiss('highpass', 4000, 0.2, 0.06),
  chop: () => {
    tone('triangle', 260 + Math.random() * 40, 140, 0.07, 0.09)
    hiss('bandpass', 1800, 0.05, 0.1)
  },
  fell: () => {
    tone('sawtooth', 180, 70, 0.5, 0.05)
    hiss('lowpass', 700, 0.5, 0.3, 0.25)
  },
  wood: () => {
    tone('triangle', 392, 0, 0.08, 0.07)
    tone('triangle', 523, 0, 0.1, 0.06, 0.06)
  },
  coin: () => {
    bell(1568, 0, 0.08)
    bell(2093, 0.1, 0.07)
  },
  win: () => {
    const m = [659, 659, 659, 0, 659, 659, 659, 0, 659, 784, 523, 587, 659]
    m.forEach((f, i) => f && bell(f, i * 0.14, 0.09))
    for (let i = 0; i < 12; i++) hiss('highpass', 7000, 0.06, 0.05, i * 0.14)
  },
  lose: () => [392, 349, 311, 262].forEach((f, i) => tone('triangle', f, f * 0.97, 0.45, 0.1, i * 0.3)),
  ach: () => [784, 988, 1175, 1568].forEach((f, i) => bell(f, i * 0.07, 0.07)),
}

export function sfx(name) {
  if (!sfxOn || !ensure() || !sounds[name]) return
  const now = performance.now()
  if (now - (last[name] || 0) < 70) return
  last[name] = now
  sounds[name]()
}

export function startMusic() {
  ensure()
  if (!music) {
    music = new Audio(musicUrl)
    music.loop = true
    music.volume = 0.38
  }
  if (musicOn) music.play().catch(() => {})
}

export function setMusic(on) {
  musicOn = on
  if (!music) return
  if (on) music.play().catch(() => {})
  else music.pause()
}

export function setSfx(on) {
  sfxOn = on
}
