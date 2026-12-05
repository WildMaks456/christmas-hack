function gearPath() {
  const p = (r, a) => `${(12 + r * Math.cos(a)).toFixed(2)} ${(12 + r * Math.sin(a)).toFixed(2)}`
  let d = ''
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    d += (i ? 'L' : 'M') + p(7, a - 0.42) + 'L' + p(9.6, a - 0.2) + 'L' + p(9.6, a + 0.2) + 'L' + p(7, a + 0.42)
  }
  return d + 'Z'
}

const F = { fill: 'currentColor', stroke: 'none' }
const GEAR = gearPath()

const P = {
  play: <path d="M7 4.5v15l12.5-7.5z" {...F} />,
  moon: (
    <>
      <path d="M19.5 14.5A8 8 0 1 1 9.5 4.5a6.4 6.4 0 0 0 10 10z" {...F} />
      <path d="M17 3.5v3M15.5 5h3" />
    </>
  ),
  trophy: (
    <>
      <path d="M7 4h10v4.5a5 5 0 0 1-10 0z" {...F} />
      <path d="M7 6H4.5a3 3 0 0 0 3 4.5M17 6h2.5a3 3 0 0 1-3 4.5M12 13.5V17M8 20.5h8M9.5 17h5" />
    </>
  ),
  podium: (
    <>
      <path d="M9 20.5V9h6v11.5z" {...F} />
      <path d="M3 20.5v-6.5h6M21 20.5V12h-6M2 20.5h20M12 3.5l.9 1.8 2 .3-1.45 1.4.35 2-1.8-.95-1.8.95.35-2L9.1 5.6l2-.3z" />
    </>
  ),
  gear: (
    <>
      <path d={GEAR} />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="9.5" />
      <path d="M9.3 9.2a2.8 2.8 0 1 1 3.9 2.6c-.8.35-1.2 1-1.2 1.9" />
      <circle cx="12" cy="16.8" r="1.1" {...F} />
    </>
  ),
  music: (
    <>
      <path d="M9 18V5.5l11-2V16" />
      <circle cx="6.5" cy="18" r="2.6" {...F} />
      <circle cx="17.5" cy="16" r="2.6" {...F} />
    </>
  ),
  sound: (
    <>
      <path d="M4 9.5h3.5L12.5 5v14l-5-4.5H4z" {...F} />
      <path d="M16 9a4 4 0 0 1 0 6M18.6 6.4a7.6 7.6 0 0 1 0 11.2" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="9.5" />
      <path d="M2.5 12h19M12 2.5c3 3 3 16 0 19M12 2.5c-3 3-3 16 0 19" />
    </>
  ),
  back: <path d="M15 5l-7 7 7 7" />,
  next: <path d="M9 5l7 7-7 7" />,
  pause: (
    <>
      <rect x="6" y="4.5" width="4" height="15" rx="1.3" {...F} />
      <rect x="14" y="4.5" width="4" height="15" rx="1.3" {...F} />
    </>
  ),
  restart: (
    <>
      <path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3" />
      <path d="M4.5 3.5v5h5" />
    </>
  ),
  home: (
    <>
      <path d="M3 11.5L12 4l9 7.5" />
      <path d="M5.5 10v10h13V10" />
      <path d="M10 20v-5.5h4V20" />
    </>
  ),
  swords: <path d="M4 4l10.5 10.5M20 4L9.5 14.5M12.5 17.5l5-5M6.5 12.5l5 5M16.5 16.5l3.5 3.5M7.5 16.5L4 20" />,
  target: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4.5" />
      <circle cx="12" cy="12" r="1.3" {...F} />
    </>
  ),
  box: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="2" strokeDasharray="3.2 2.6" />
      <path d="M12 9v6M9 12h6" />
    </>
  ),
  stop: (
    <>
      <path d="M8.3 3h7.4L21 8.3v7.4L15.7 21H8.3L3 15.7V8.3z" {...F} />
      <path d="M8 12h8" stroke="#1a1030" strokeWidth="2.6" />
    </>
  ),
  tree: (
    <>
      <path d="M12 2.5l4.5 6.5h-2.6l4.6 6.5H5.5l4.6-6.5H7.5z" {...F} />
      <path d="M12 15.5v5M9 20.5h6" />
    </>
  ),
  wood: (
    <>
      <path d="M3.5 9.5l12-4a3 3 0 0 1 2 5.6l-12 4a3 3 0 0 1-2-5.6z" {...F} />
      <path d="M6.5 17.5l12-4a3 3 0 0 1 2 5.6l-12 4" />
      <ellipse cx="17.6" cy="8.3" rx="1.4" ry="1.9" transform="rotate(-18 17.6 8.3)" />
    </>
  ),
  axe: (
    <>
      <path d="M5 20L15 8" />
      <path d="M13 4.5c3 0 6 2.4 6.5 6l-3 1.5-5-5.5z" {...F} />
    </>
  ),
  snow: <path d="M12 2.5v19M3.8 7.25l16.4 9.5M3.8 16.75l16.4-9.5M9.5 3.8L12 6l2.5-2.2M9.5 20.2L12 18l2.5 2.2M4.2 10.6l3-.6-.9-3M19.8 13.4l-3 .6.9 3M4.2 13.4l3 .6-.9 3M19.8 10.6l-3-.6.9-3" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </>
  ),
  mouse: (
    <>
      <circle cx="6.5" cy="7.5" r="3.5" {...F} />
      <circle cx="17.5" cy="7.5" r="3.5" {...F} />
      <path d="M12 21c-4 0-7-3-7-7s3-6 7-6 7 2 7 6-3 7-7 7z" {...F} />
      <circle cx="9.5" cy="13" r="1.1" fill="#1a1030" stroke="none" />
      <circle cx="14.5" cy="13" r="1.1" fill="#1a1030" stroke="none" />
    </>
  ),
  check: <path d="M4.5 12.5l5 5L19.5 7" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  save: (
    <>
      <path d="M5 3.5h11l3.5 3.5v13.5H5z" />
      <path d="M8 3.5v5h7v-5M8 20.5v-6h8v6" />
    </>
  ),
  star: <path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z" {...F} />,
  heart: <path d="M12 20.5S3.5 15.3 3.5 9.2A4.7 4.7 0 0 1 12 6.5a4.7 4.7 0 0 1 8.5 2.7c0 6.1-8.5 11.3-8.5 11.3z" {...F} />,
  sword: <path d="M19.5 4.5l-9 9M19.5 4.5h-4l-8 8M19.5 4.5v4l-8 8M6 14l4 4M7.5 16.5L4 20" />,
  bolt: <path d="M13.5 2.5L5 13.5h6l-1.5 8 8.5-11h-6z" {...F} />,
  range: (
    <>
      <circle cx="12" cy="12" r="8" strokeDasharray="2.6 2.4" />
      <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
      <circle cx="12" cy="12" r="1.6" {...F} />
    </>
  ),
  hammer: (
    <>
      <path d="M13.5 9.5L4.5 18.5a1.4 1.4 0 0 0 2 2l9-9" />
      <path d="M11.5 5.5l3-3 7 7-3 3-1.5-1.5-2 2-4.5-4.5 2-2z" {...F} />
    </>
  ),
  up: <path d="M12 20V5M5.5 11.5L12 5l6.5 6.5" />,
  crown: <path d="M3 18.5l1.8-10.5 4.4 4 2.8-6.5 2.8 6.5 4.4-4L21 18.5z" {...F} />,
  flag: (
    <>
      <path d="M5 21V3.5" />
      <path d="M5 4h12l-2.5 4 2.5 4H5z" {...F} />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="2" {...F} />
      <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
    </>
  ),
  broken: (
    <>
      <path d="M12 20.5S3.5 15.3 3.5 9.2A4.7 4.7 0 0 1 12 6.5a4.7 4.7 0 0 1 8.5 2.7c0 6.1-8.5 11.3-8.5 11.3z" />
      <path d="M12 6.5l-1.5 4 3 2-1.5 4" />
    </>
  ),
  pointer: <path d="M5 3l13 7.5-5.8 1.5L15.5 19l-2.8 1.3-3.2-7L5 17.5z" {...F} />,
  keyboard: (
    <>
      <rect x="2.5" y="6" width="19" height="12" rx="2" />
      <path d="M6 10h.01M9.5 10h.01M13 10h.01M16.5 10h.01M6 13.5h.01M18 13.5h.01M9 14.5h6" strokeWidth="2.4" />
    </>
  ),
  phone: (
    <>
      <rect x="6.5" y="2.5" width="11" height="19" rx="2.5" />
      <path d="M10.5 18.5h3" />
    </>
  ),
  skate: (
    <>
      <path d="M6 3.5h5v7l6.5 2a2 2 0 0 1 1.5 2V17H6z" {...F} />
      <path d="M3.5 20.5h17M8.5 17v3.5M16 17v3.5" />
    </>
  ),
  calm: (
    <>
      <path d="M17.5 12.5A6.5 6.5 0 1 1 10 4.5a5 5 0 0 0 7.5 8z" {...F} />
      <path d="M19 4v2.5M17.75 5.25h2.5M7 19.5h.01M12 20.5h.01M17 19h.01" strokeWidth="2.4" />
    </>
  ),
  cloudsnow: (
    <>
      <path d="M7 14.5a4 4 0 0 1-.3-8 5.5 5.5 0 0 1 10.6 1.2 3.5 3.5 0 0 1 .2 6.8z" {...F} />
      <path d="M8 18h.01M12 20h.01M16 18h.01M10 22h.01M14 22h.01" strokeWidth="2.4" />
    </>
  ),
  wind: <path d="M3 8.5h11a3 3 0 1 0-3-3M3 12.5h16a3 3 0 1 1-3 3M3 16.5h7" />,
  drop: <path d="M12 3s6.5 7.2 6.5 11.5a6.5 6.5 0 0 1-13 0C5.5 10.2 12 3 12 3z" {...F} />,
  a_tutorial: (
    <>
      <rect x="4.5" y="10" width="15" height="10" rx="1" {...F} />
      <path d="M3.5 7h17v3h-17zM12 7v13M12 7C10 3 6.5 4 8.5 7M12 7c2-4 5.5-3 3.5 0" />
    </>
  ),
  a_first_snow: <path d="M12 2.5v19M3.8 7.25l16.4 9.5M3.8 16.75l16.4-9.5M9.5 3.8L12 6l2.5-2.2M9.5 20.2L12 18l2.5 2.2" />,
  a_miner: (
    <>
      <path d="M4.5 8.5C8.5 4 15.5 4 19.5 8.5" strokeWidth="2.6" />
      <path d="M12 6L6.5 20.5" strokeWidth="2.6" />
    </>
  ),
  a_terricon: (
    <>
      <path d="M2 20.5L9.5 7l4 6 2.2-3 6.3 10.5z" {...F} />
      <path d="M9.5 7l-2 3.6 2-.9 2 .9z" fill="#fff" stroke="none" />
    </>
  ),
  a_medeu: (
    <>
      <path d="M6 3.5h5v7l6.5 2a2 2 0 0 1 1.5 2V17H6z" {...F} />
      <path d="M3.5 20.5h17M8.5 17v3.5M16 17v3.5" />
    </>
  ),
  a_beshbarmak: (
    <>
      <path d="M2.5 11.5h19a9.5 8.5 0 0 1-19 0z" {...F} />
      <path d="M9 2.5c-1.2 2 1.2 3 0 5.5M14 2.5c-1.2 2 1.2 3 0 5.5" />
    </>
  ),
  a_baiterek: (
    <>
      <path d="M12 22V12.5M8 22h8M12 12.5L6.5 6M12 12.5L17.5 6M12 12.5L4.5 10M12 12.5l7.5-2.5" />
      <circle cx="12" cy="7.5" r="3.6" {...F} />
    </>
  ),
  a_blizzard: <path d="M3 8.5h11a3 3 0 1 0-3-3M3 12.5h16a3 3 0 1 1-3 3M3 16.5h7" />,
  a_bauyrsak: (
    <>
      <rect x="5.5" y="5.5" width="13" height="13" rx="4.5" transform="rotate(45 12 12)" {...F} />
      <path d="M9.5 12h.01M14.5 12h.01M12 9.5h.01M12 14.5h.01" stroke="#7a3a00" strokeWidth="2.4" />
    </>
  ),
  a_yurt: (
    <>
      <path d="M3 20.5v-7a9 7 0 0 1 18 0v7z" {...F} />
      <path d="M10 20.5V15.5h4v5M3 14h18" stroke="#7a3a00" />
    </>
  ),
  a_ayaz: (
    <>
      <path d="M6.5 10a5.5 5.5 0 0 1 11 0z" {...F} />
      <path d="M5.5 10.5h13" strokeWidth="2.6" />
      <path d="M7 12c0 6 3 9.5 5 9.5s5-3.5 5-9.5" />
      <path d="M9.5 14.5c1.5 1 3.5 1 5 0" />
    </>
  ),
  a_shakhter: (
    <>
      <path d="M4 16a8 8 0 0 1 16 0z" {...F} />
      <path d="M2.5 17.5h19" strokeWidth="2.6" />
      <circle cx="12" cy="11" r="2.2" fill="#fff8c8" stroke="none" />
    </>
  ),
  a_nutcracker: <path d="M3 18.5l1.8-10.5 4.4 4 2.8-6.5 2.8 6.5 4.4-4L21 18.5z" {...F} />,
  a_endless10: (
    <>
      <path d="M19.5 14.5A8 8 0 1 1 9.5 4.5a6.4 6.4 0 0 0 10 10z" {...F} />
      <path d="M17 3v3.5M15.25 4.75h3.5" />
    </>
  ),
}

export default function Icon({ name, size = 20, className = '' }) {
  return (
    <svg className={'ico ' + className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {P[name] || null}
    </svg>
  )
}

export function Medal({ id, got, size = 46 }) {
  return (
    <span className={'medal' + (got ? ' got' : '')} style={{ width: size, height: size }}>
      <Icon name={got ? 'a_' + id : 'lock'} size={size * 0.52} />
    </span>
  )
}
