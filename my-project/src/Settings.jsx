import { useState } from 'react'
import Icon from './Icon.jsx'
import { icon } from './game/sprites.js'

const LANG_NAMES = { kk: 'Қазақша', ru: 'Русский', en: 'English' }

function Switch({ on, label, ico, onClick, t }) {
  return (
    <button className={'switch-row' + (on ? ' on' : '')} onClick={onClick}>
      <Icon name={ico} size={22} />
      <span>{label}</span>
      <i className="switch">
        <b />
      </i>
      <small>{on ? t('on') : t('off')}</small>
    </button>
  )
}

export function Settings({ t, lang, onLang, snd, onToggle, onReset }) {
  const [sure, setSure] = useState(0)
  return (
    <div className="settings">
      <section>
        <h3>
          <Icon name="globe" size={18} /> {t('language')}
        </h3>
        <div className="seg">
          {['kk', 'ru', 'en'].map(l => (
            <button key={l} className={lang === l ? 'on' : ''} onClick={() => onLang(l)}>
              {LANG_NAMES[l]}
            </button>
          ))}
        </div>
      </section>
      <section>
        <h3>
          <Icon name="sound" size={18} /> {t('audio')}
        </h3>
        <Switch on={snd.music} label={t('music')} ico="music" onClick={() => onToggle('music')} t={t} />
        <Switch on={snd.sfx} label={t('sound')} ico="sound" onClick={() => onToggle('sfx')} t={t} />
      </section>
      {onReset && (
        <section>
          <h3>
            <Icon name="flag" size={18} /> {t('progress')}
          </h3>
          <button
            className={'btn danger' + (sure === 1 ? ' armed' : '')}
            onClick={() => {
              if (sure === 1) {
                onReset()
                setSure(2)
              } else setSure(1)
            }}
          >
            {sure === 0 ? t('reset') : sure === 1 ? t('resetSure') : t('resetDone')}
          </button>
        </section>
      )}
    </div>
  )
}

export function Controls({ t, units }) {
  return (
    <>
      <ul className="howto">
        {t('howtoText').map(([i, s]) => (
          <li key={i}>
            <span className="howto-ico">
              <Icon name={i} size={20} />
            </span>
            <p>{s}</p>
          </li>
        ))}
      </ul>
      {units && (
        <div className="units-list">
          {['nutcracker', 'bear', 'soldier', 'hussar', 'roller', 'snowman', 'cannon', 'mouse', 'candle', 'rat', 'catapult', 'king'].map(u => (
            <div key={u}>
              <img src={icon(u)} alt="" />
              <b>{t('names.' + u)}</b>
              <small>{t('desc.' + u)}</small>
            </div>
          ))}
        </div>
      )}
    </>
  )
}
