import { useCallback, useEffect, useRef, useState } from 'react'
import './App.css'
import MenuBg from './MenuBg.jsx'
import GameView from './GameView.jsx'
import CampaignMap from './CampaignMap.jsx'
import Icon, { Medal } from './Icon.jsx'
import { Settings, Controls } from './Settings.jsx'
import { tr } from './i18n.js'
import { LEVELS } from './game/data.js'
import { store, onAch, unlock, addScore, resetAll, ACH } from './game/save.js'
import { startMusic, setMusic, setSfx, sfx } from './game/audio.js'
import { icon } from './game/sprites.js'

const LEVEL_ART = [['nutcracker', 'bear', 'mouse'], ['soldier', 'hussar', 'candle'], ['roller', 'snowman', 'rat'], ['cannon', 'nutcracker', 'king'], ['ayaz', 'tree', 'mouse']]
const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

function Page({ title, onBack, t, children, wide }) {
  return (
    <div className="page">
      <div className={'page-head' + (wide ? ' wide' : '')}>
        <button className="round-btn" onClick={onBack} title={t('back')}>
          <Icon name="back" size={22} />
        </button>
        <h1 className="page-title">{title}</h1>
      </div>
      {children}
    </div>
  )
}

export default function App() {
  const [lang, setLang] = useState(store.get().lang)
  const [screen, setScreen] = useState('menu')
  const [level, setLevel] = useState(0)
  const [result, setResult] = useState(null)
  const [toasts, setToasts] = useState([])
  const [ayaz, setAyaz] = useState(false)
  const [snd, setSnd] = useState({ music: store.get().music, sfx: store.get().sfx })
  const [ver, setVer] = useState(0)
  const stars = useRef(0)
  const t = useCallback((k, v) => tr(lang, k, v), [lang])

  useEffect(() => {
    setMusic(store.get().music)
    setSfx(store.get().sfx)
    onAch(id => {
      sfx('ach')
      const key = Date.now() + Math.random()
      setToasts(ts => [...ts, { id, key }])
      setTimeout(() => setToasts(ts => ts.filter(x => x.key !== key)), 4200)
    })
  }, [])

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const go = s => {
    startMusic()
    sfx('click')
    setScreen(s)
  }

  const chooseLang = useCallback(l => {
    setLang(l)
    store.set({ lang: l })
  }, [])

  const toggle = useCallback(key => {
    const v = !store.get()[key]
    store.set({ [key]: v })
    if (key === 'music') setMusic(v)
    else setSfx(v)
    setSnd(prev => ({ ...prev, [key]: v }))
  }, [])

  const onStar = useCallback(() => {
    stars.current += 1
    if (stars.current === 5) {
      setAyaz(true)
      unlock('ayaz')
    }
  }, [])

  const openLevel = i => {
    setLevel(i)
    go('story')
  }

  const onEnd = useCallback(res => {
    setResult({ ...res, saved: false })
    setScreen('result')
  }, [])

  const toMenu = useCallback(() => setScreen('menu'), [])

  const saveScore = name => {
    store.set({ name })
    const record = addScore(LEVELS[result.level].id, result.score, name)
    setResult({ ...result, saved: true, record })
  }

  const s = store.get()
  const tips = t('tips')

  return (
    <div className={'app lang-' + lang}>
      {screen !== 'game' && <MenuBg ayaz={ayaz} onStar={onStar} />}

      {screen === 'menu' && (
        <div className="menu">
          <div className="menu-col">
            <div className="logo">
              <span className="logo-1">{t('title')}</span>
              <span className="logo-2">{t('title2')}</span>
              <span className="logo-tag">{t('tagline')}</span>
            </div>
            <button className="btn gold big" onClick={() => go('levels')}>
              <Icon name="play" size={24} /> {t('play')}
            </button>
            <div className="menu-icons">
              {[
                ['ach', 'trophy', 'achievements'],
                ['records', 'podium', 'records'],
                ['howto', 'help', 'howto'],
                ['settings', 'gear', 'settings'],
              ].map(([to, ic, label]) => (
                <button key={to} onClick={() => go(to)}>
                  <span>
                    <Icon name={ic} size={26} />
                  </span>
                  <small>{t(label)}</small>
                </button>
              ))}
            </div>
          </div>
          {ayaz && <div className="ayaz-say">{t('ayazHello')}</div>}
          <p className="credits">{t('credits')}</p>
        </div>
      )}

      {screen === 'levels' && (
        <Page title={t('campaign')} onBack={() => go('menu')} t={t} wide>
          <CampaignMap t={t} save={s} onPlay={openLevel} onLocked={() => sfx('error')} />
        </Page>
      )}

      {screen === 'story' && (
        <div className="page">
          <div className="card story">
            <div className="story-art">
              {LEVEL_ART[level].map((a, k) => (
                <img key={k} src={icon(a)} alt="" style={{ animationDelay: k * 0.2 + 's' }} />
              ))}
            </div>
            <span className="level-n">{level < 4 ? `${t('level')} ${level + 1}` : '∞'}</span>
            <h2>{t(`levels.${level}.title`)}</h2>
            {t(`levels.${level}.story`).map((p, i) => (
              <p key={i} style={{ animationDelay: 0.2 + i * 0.5 + 's' }}>
                {p}
              </p>
            ))}
            <p className="story-tip">{tips[(level * 3 + ver) % tips.length]}</p>
            <div className="row">
              <button className="btn ghost" onClick={() => go('levels')}>
                <Icon name="back" /> {t('back')}
              </button>
              <button className="btn gold big" onClick={() => go('game')}>
                <Icon name="swords" size={24} /> {t('toBattle')}
              </button>
            </div>
          </div>
        </div>
      )}

      {screen === 'game' && <GameView key={level} level={level} t={t} lang={lang} onLang={chooseLang} snd={snd} onToggle={toggle} onEnd={onEnd} onMenu={toMenu} />}

      {screen === 'result' && result && (
        <div className="page">
          <div className={'res-card ' + (result.win || result.endless ? 'win' : 'lose')}>
            <div className="res-art">
              {(result.win ? ['nutcracker', 'tree', 'soldier'] : result.endless ? ['ayaz', 'tree', 'snowman'] : ['mouse', 'king', 'rat']).map((a, k) => (
                <img key={k} src={icon(a)} alt="" />
              ))}
            </div>
            <h2>{result.endless ? `${t('waves')} — ${result.waves}` : result.win ? t('victory') : t('defeat')}</h2>
            {!result.win && !result.endless && <p className="res-sub">{t('defeatSub')}</p>}
            <div className="res-score">
              <Icon name="star" size={26} />
              <b>{result.score}</b>
              {result.record && <em>{t('newRecord')}</em>}
            </div>
            <div className="res-stats">
              {[
                ['clock', 'time', fmt(result.time)],
                ['mouse', 'killsShort', result.kills],
                ['broken', 'lost', result.lost],
                ['snow', 'snowRes', Math.floor(result.snow)],
                ['wood', 'wood', Math.floor(result.wood || 0)],
              ].map(([ic, label, val]) => (
                <div key={label} className={'rs-' + ic} title={t(label)}>
                  <Icon name={ic} size={16} />
                  <b>{val}</b>
                  <small>{t(label)}</small>
                </div>
              ))}
            </div>
            {!result.saved && (
              <form
                className="res-name"
                onSubmit={e => {
                  e.preventDefault()
                  saveScore(e.target.elements.name.value.trim().slice(0, 16))
                }}
              >
                <input name="name" defaultValue={s.name} placeholder={t('yourName')} maxLength={16} />
                <button type="submit" title={t('save')}>
                  <Icon name="save" size={18} />
                </button>
              </form>
            )}
            {result.saved && (
              <p className="res-saved">
                <Icon name="check" size={16} /> {t('save')}
              </p>
            )}
            {result.win && result.level < 4 && (
              <button className="btn gold big" onClick={() => (result.level === 3 ? go('epilogue') : openLevel(result.level + 1))}>
                {t('next')} <Icon name="next" size={22} />
              </button>
            )}
            <div className="res-row">
              <button className={'btn' + (result.win ? ' ghost' : ' gold')} onClick={() => go('game')}>
                <Icon name="restart" /> {t('retry')}
              </button>
              <button className="btn ghost" onClick={() => go('menu')}>
                <Icon name="home" /> {t('menu')}
              </button>
            </div>
          </div>
        </div>
      )}

      {screen === 'epilogue' && (
        <div className="page">
          <div className="card story epilogue">
            <div className="story-art">
              {['nutcracker', 'tree', 'ayaz'].map((a, k) => (
                <img key={k} src={icon(a)} alt="" style={{ animationDelay: k * 0.2 + 's' }} />
              ))}
            </div>
            <h2>{t('epTitle')}</h2>
            {t('epilogue').map((p, i) => (
              <p key={i} style={{ animationDelay: 0.2 + i * 0.7 + 's' }}>
                {p}
              </p>
            ))}
            <button className="btn gold big" onClick={() => go('menu')}>
              <Icon name="tree" size={24} /> {t('menu')}
            </button>
          </div>
        </div>
      )}

      {screen === 'ach' && (
        <Page title={`${t('achievements')} · ${Object.keys(s.ach).length}/${ACH.length}`} onBack={() => go('menu')} t={t} wide>
          <div className="achs">
            {ACH.map(id => (
              <div key={id} className={'ach' + (s.ach[id] ? ' got' : '')}>
                <Medal id={id} got={!!s.ach[id]} />
                <div>
                  <b>{t(`ach.${id}.0`)}</b>
                  <small>{t(`ach.${id}.1`)}</small>
                </div>
              </div>
            ))}
          </div>
        </Page>
      )}

      {screen === 'records' && (
        <Page title={t('records')} onBack={() => go('menu')} t={t}>
          <div className="card board">
            {s.board.length === 0 && <p className="empty">{t('empty')}</p>}
            {s.board.map((r, i) => {
              const li = LEVELS.findIndex(L => L.id === r.level)
              return (
                <div key={i} className={'board-row p' + i}>
                  <span className="place">{i + 1}</span>
                  <b>{r.name}</b>
                  <small>{li >= 0 ? t(`levels.${li}.title`) : ''}</small>
                  <em>{r.score}</em>
                </div>
              )
            })}
          </div>
        </Page>
      )}

      {screen === 'howto' && (
        <Page title={t('howto')} onBack={() => go('menu')} t={t}>
          <div className="card">
            <Controls t={t} units />
          </div>
        </Page>
      )}

      {screen === 'settings' && (
        <Page title={t('settings')} onBack={() => go('menu')} t={t}>
          <div className="card narrow">
            <Settings
              t={t}
              lang={lang}
              onLang={chooseLang}
              snd={snd}
              onToggle={toggle}
              onReset={() => {
                resetAll()
                setVer(v => v + 1)
              }}
            />
          </div>
        </Page>
      )}

      <div className="toasts">
        {toasts.map(x => (
          <div key={x.key} className="toast">
            <Medal id={x.id} got size={40} />
            <div>
              <small>{t('achGot')}</small>
              <b>{t(`ach.${x.id}.0`)}</b>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
