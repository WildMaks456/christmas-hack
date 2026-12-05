import { useEffect, useRef, useState } from 'react'
import { Game } from './game/engine.js'
import { UNITS, BLDS, BUILD_MENU } from './game/data.js'
import { icon } from './game/sprites.js'
import Icon from './Icon.jsx'
import { Settings, Controls } from './Settings.jsx'

const fmt = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
const WEATHER_ICO = { calm: 'calm', snow: 'cloudsnow', blizzard: 'wind', thaw: 'drop' }

function Cost({ c }) {
  return (
    <em className="cost">
      {c.cost > 0 && (
        <span className="c-snow">
          <Icon name="snow" size={12} />
          {c.cost}
        </span>
      )}
      {c.wood > 0 && (
        <span className="c-wood">
          <Icon name="wood" size={12} />
          {c.wood}
        </span>
      )}
    </em>
  )
}

const poorOf = (hud, D) => hud.snow < (D.cost || 0) || hud.wood < (D.wood || 0)

function Stats({ type, bld, lvl, ball, t }) {
  const D = bld ? BLDS[type] : UNITS[type]
  const list = []
  if (D.dmg) list.push(['sword', 'attack', D.dmg])
  if (D.range && D.range > 40) list.push(['range', 'range', D.range])
  if (!bld) list.push(['bolt', 'speed', D.speed])
  if (bld && type === 'tree') list.push(['snow', 'income', '+3'])
  if (bld && type === 'extractor') list.push(['snow', 'income', lvl > 1 ? '+10' : '+5'])
  if (ball != null) list.push(['a_first_snow', 'ball', ball])
  if (!list.length) return null
  return (
    <div className="tiles">
      {list.map(([ic, label, v]) => (
        <div key={label} className="tile" title={t(label)}>
          <span>
            <Icon name={ic} size={16} />
          </span>
          <b>{v}</b>
        </div>
      ))}
    </div>
  )
}

export default function GameView({ level, t, lang, onLang, snd, onToggle, onEnd, onMenu }) {
  const ref = useRef(null)
  const miniRef = useRef(null)
  const game = useRef(null)
  const [hud, setHud] = useState(null)
  const [paused, setPaused] = useState(false)
  const [view, setView] = useState('main')
  const [exitSure, setExitSure] = useState(false)
  const [run, setRun] = useState(0)
  const [tip, setTip] = useState(null)
  const hotRef = useRef([])

  useEffect(() => {
    const togglePause = () => {
      const g = game.current
      if (!g || g.over) return
      g.paused = !g.paused
      setPaused(g.paused)
      setView('main')
      setExitSure(false)
    }
    const g = new Game(ref.current, level, { onHud: setHud, onEnd, onPause: togglePause, mini: miniRef.current })
    game.current = g
    return () => g.destroy()
  }, [level, run, onEnd])

  const act = (e, fn) => {
    e.stopPropagation()
    const g = game.current
    if (g && !g.over) fn(g)
  }
  const setPause = v => {
    const g = game.current
    if (!g || g.over) return
    g.paused = v
    setPaused(v)
    setView('main')
    setExitSure(false)
  }

  const p = hud && hud.panel
  const touch = hud && hud.touch
  const ctx = []
  if (p && p.build) {
    for (const b of BUILD_MENU) ctx.push({ img: icon(b), title: t('names.' + b), desc: t('desc.' + b), price: BLDS[b], poor: poorOf(hud, BLDS[b]), on: hud.placing === b, run: x => x.startPlace(b) })
  }
  if (p && p.train) {
    for (const u of p.train) ctx.push({ img: icon(u), title: t('names.' + u), desc: t('desc.' + u), price: UNITS[u], poor: poorOf(hud, UNITS[u]), badge: p.queue.filter(q => q === u).length, run: x => x.train(u) })
  }
  const up = { cost: BLDS.extractor.upgrade, wood: BLDS.extractor.upWood }
  if (p && p.upgrade) ctx.push({ ico: 'up', title: t('upgrade'), desc: t('upgradeDesc'), price: up, poor: poorOf(hud, up), run: x => x.upgrade() })
  const hot = ctx.map((c, i) => ({ ...c, hot: String(i + 1) }))
  const row1 = [0, 1, 2, 3, 4].map(i => hot[i] || null)
  const row2 = [0, 1, 2, 3, 4].map(i => hot[i + 5] || null)
  if (hud && hud.placing) {
    if (touch) row2[3] = { ico: 'check', title: t('confirm'), desc: t('placeHintTouch'), run: x => x.place() }
    row2[4] = { ico: 'close', title: t('cancel'), hot: 'Esc', run: x => (x.placing = null) }
  } else if (hud && hud.amove) row2[4] = { ico: 'close', title: t('cancel'), hot: 'Esc', run: x => (x.amove = false) }
  const row3 = hud
    ? [
        { ico: 'swords', title: t('army'), hot: 'Q', run: x => x.selectArmy() },
        { ico: 'target', title: t('amove'), desc: t('amoveHint'), hot: 'E', on: hud.amove, run: x => (x.amove = !x.amove) },
        { ico: 'stop', title: t('stop'), hot: 'X', run: x => x.stop() },
        touch ? { ico: 'box', title: t('box'), on: hud.boxMode, run: x => (x.boxMode = !x.boxMode) } : null,
        { ico: 'tree', title: t('home'), hot: 'Space', run: x => x.focus() },
      ]
    : []
  const slots = [...row1, ...row2, ...row3]

  useEffect(() => {
    hotRef.current = hot
  })

  useEffect(() => {
    const kd = e => {
      if (!/^Digit[1-9]$/.test(e.code)) return
      const c = hotRef.current[Number(e.code[5]) - 1]
      const g = game.current
      if (c && g && !g.over && !g.paused) c.run(g)
    }
    window.addEventListener('keydown', kd)
    return () => window.removeEventListener('keydown', kd)
  }, [])

  const banner = hud && hud.banner
  const obj = hud && hud.obj
  let objText = ''
  if (obj) objText = obj.key === 'obj_survive' ? t('obj_survive', { t: fmt(obj.n) }) : t(obj.key, { n: obj.n })

  return (
    <div className="game">
      <canvas ref={ref} className="game-canvas" />
      <div className="c-left">
        <canvas ref={miniRef} className="minimap" />
        <i className="c-orn l" />
      </div>
      {hud && (
        <>
          <div className="topbar">
            <div className="res">
              <Icon name="snow" size={18} className="res-flake" />
              <b>{hud.snow}</b>
              <small>
                +{hud.income}
                {t('perSec')}
              </small>
              <i className="res-sep" />
              <Icon name="wood" size={18} className="res-wood" />
              <b>{hud.wood}</b>
            </div>
            <div className={'weather w-' + hud.weather} title={t('wdesc.' + hud.weather)}>
              <Icon name={WEATHER_ICO[hud.weather]} size={18} className="w-ico" />
              <b>{t('weather.' + hud.weather)}</b>
              {hud.wLeft != null && <small>{hud.wLeft}s</small>}
            </div>
            <div className="obj">
              <span>
                <Icon name="flag" size={14} /> {objText}
              </span>
              {hud.wave != null && (
                <small className={hud.wave <= 8 ? 'warn' : ''}>
                  <Icon name="mouse" size={13} /> {fmt(hud.wave)}
                </small>
              )}
            </div>
            <div className="tbtns">
              <span className="clock">
                <Icon name="clock" size={15} /> {fmt(hud.time)}
              </span>
              <button onClick={() => setPause(true)} title="Esc">
                <Icon name="pause" size={18} />
              </button>
            </div>
          </div>

          {hud.boss && (
            <div className="bossbar">
              <span>
                <Icon name="crown" size={16} /> {t('boss')}
              </span>
              <div>
                <i style={{ width: (hud.boss.hp / hud.boss.max) * 100 + '%' }} />
              </div>
            </div>
          )}

          {banner && (
            <div className="banner" key={banner.id}>
              {t(banner.key, banner.vars)}
            </div>
          )}

          {hud.tut >= 0 && (
            <div className="tutor">
              <img src={icon('nutcracker')} alt="" />
              <div>
                <small>{hud.tut + 1}/7</small>
                <p>{t('tut.' + hud.tut)}</p>
              </div>
            </div>
          )}

          {hud.placing && (
            <div className="placebar">
              <span>{hud.touch ? t('placeHintTouch') : t('placeHint')}</span>
              {hud.touch && (
                <button className="ok" onClick={e => act(e, x => x.place())}>
                  <Icon name="check" size={16} /> {t('confirm')}
                </button>
              )}
              <button onClick={e => act(e, x => (x.placing = null))}>
                <Icon name="close" size={16} /> {t('cancel')}
              </button>
            </div>
          )}
          {hud.amove && !hud.placing && (
            <div className="placebar">
              <span>{t('amoveHint')}</span>
              <button onClick={e => act(e, x => (x.amove = false))}>
                <Icon name="close" size={16} />
              </button>
            </div>
          )}

          <div className="console">
            <div className={'c-mid' + (p ? '' : ' hidden')}>
              {p && !p.list && (
                <div className="ucard">
                  <div className="ucard-port" title={t('desc.' + p.main)}>
                    <img src={icon(p.main)} alt="" />
                    <div className="ucard-hp">
                      <i style={{ width: Math.min(100, (p.hp / p.max) * 100) + '%' }} />
                    </div>
                    <small className={p.hp / p.max > 0.6 ? 'ok' : p.hp / p.max > 0.3 ? 'mid' : 'low'}>
                      {p.hp} / {p.max}
                    </small>
                  </div>
                  <div className="ucard-body">
                    <div className="ucard-head">
                      <b>{t('names.' + p.main)}</b>
                      {p.lvl > 1 && <span className="lvl">II</span>}
                    </div>
                    {p.bld && !p.built ? (
                      <div className="ucard-build">
                        <span>
                          <Icon name="hammer" size={14} /> {t('building')} {Math.floor(p.prog * 100)}%
                        </span>
                        <div className="progress">
                          <i style={{ width: p.prog * 100 + '%' }} />
                        </div>
                      </div>
                    ) : (
                      <Stats type={p.main} bld={p.bld} lvl={p.lvl} ball={p.ball} t={t} />
                    )}
                    {p.queue && p.train && p.built && (
                      <div className="queue">
                        {[0, 1, 2, 3, 4, 5].map(i => (
                          <button key={i} className={p.queue[i] ? 'full' : ''} onClick={e => p.queue[i] && act(e, x => x.unqueue(i))} title={p.queue[i] ? t('cancel') : ''}>
                            {p.queue[i] && <img src={icon(p.queue[i])} alt="" />}
                            {i === 0 && p.queue[0] && <i style={{ width: p.qp * 100 + '%' }} />}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
              {p && p.list && (
                <div className="c-grid">
                  {Array.from({ length: 16 }, (_, i) => p.list[i]).map((u, i) =>
                    u ? (
                      <button key={u.id} onClick={e => act(e, x => x.pick(u.id))} title={t('names.' + u.type)}>
                        <img src={icon(u.type)} alt="" />
                        <i style={{ width: u.k * 100 + '%', background: u.k > 0.6 ? '#5cff8a' : u.k > 0.3 ? '#ffd34d' : '#ff6a4d' }} />
                      </button>
                    ) : (
                      <span key={'e' + i} />
                    )
                  )}
                </div>
              )}
            </div>
            <div className="c-right">
              <div className="cmd">
                {slots.map((c, i) =>
                  c ? (
                    <button
                      key={i}
                      className={(c.on ? 'on ' : '') + (c.poor ? 'poor' : '')}
                      onClick={e => act(e, c.run)}
                      onMouseEnter={() => setTip(c)}
                      onMouseLeave={() => setTip(null)}
                    >
                      {c.img ? <img src={c.img} alt="" /> : <Icon name={c.ico} size={26} />}
                      {c.hot && <kbd>{c.hot}</kbd>}
                      {c.price && <Cost c={c.price} />}
                      {c.badge > 0 && <i className="badge">{c.badge}</i>}
                    </button>
                  ) : (
                    <span key={i} className="empty" />
                  ),
                )}
              </div>
              <i className="c-orn r" />
            </div>
            {tip && (
              <div className="cmd-tip">
                <b>{tip.title}</b>
                {tip.price && <Cost c={tip.price} />}
                {tip.desc && <p>{tip.desc}</p>}
              </div>
            )}
          </div>
        </>
      )}

      {paused && (
        <div className="overlay" onClick={() => setPause(false)}>
          <div className="pause" onClick={e => e.stopPropagation()}>
            {view === 'main' && (
              <>
                <div className="pause-garland">
                  {Array.from({ length: 12 }, (_, i) => (
                    <i key={i} />
                  ))}
                </div>
                <div className="pause-hero">
                  <h2>{t('paused')}</h2>
                  <small>
                    {level < 4 ? `${t('level')} ${level + 1} · ` : ''}
                    {t(`levels.${level}.title`)}
                  </small>
                </div>
                <button className="btn gold big" onClick={() => setPause(false)}>
                  <Icon name="play" size={22} /> {t('resume')}
                </button>
                <div className="pause-menu">
                  {[
                    ['restart', 'restart', () => {
                      setPaused(false)
                      setRun(r => r + 1)
                    }],
                    ['gear', 'settings', () => setView('settings')],
                    ['help', 'controls', () => setView('controls')],
                  ].map(([ic, label, fn]) => (
                    <button key={label} onClick={fn}>
                      <span>
                        <Icon name={ic} size={18} />
                      </span>
                      <b>{t(label)}</b>
                      <Icon name="next" size={16} className="pm-arrow" />
                    </button>
                  ))}
                </div>
                <button className={'pause-exit' + (exitSure ? ' armed' : '')} onClick={() => (exitSure ? onMenu() : setExitSure(true))}>
                  <Icon name="home" size={16} /> {exitSure ? t('exitSure') : t('exitMenu')}
                </button>
              </>
            )}
            {view !== 'main' && (
              <>
                <div className="pause-head">
                  <button className="round-btn" onClick={() => setView('main')}>
                    <Icon name="back" size={20} />
                  </button>
                  <h2>{view === 'settings' ? t('settings') : t('controls')}</h2>
                </div>
                <div className="pause-body">{view === 'settings' ? <Settings t={t} lang={lang} onLang={onLang} snd={snd} onToggle={onToggle} /> : <Controls t={t} />}</div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
