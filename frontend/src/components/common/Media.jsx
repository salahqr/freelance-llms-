import { useState } from 'react';
import { Star } from 'lucide-react';
import { initials } from '../../utils/format';

const PALETTES = [
  ['#4F46E5', '#8B5CF6'], ['#6366F1', '#A78BFA'], ['#4338CA', '#7C3AED'], ['#7C3AED', '#C4B5FD'],
  ['#4F46E5', '#38BDF8'], ['#5B21B6', '#A78BFA'], ['#312E81', '#6366F1'], ['#6D28D9', '#F0ABFC'],
];
const presetIndex = (value) => Number(String(value).split(':')[1]) || 1;

export function Avatar({ src, name = '', size = 40 }) {
  const [broken, setBroken] = useState(false);
  const isImage = src && !String(src).startsWith('preset:') && !broken;
  const [a, b] = PALETTES[(src ? presetIndex(src) : name.length) % PALETTES.length];
  return (
    <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.38, background: `linear-gradient(135deg, ${a}, ${b})` }} aria-label={name} role="img">
      {isImage ? <img src={src} alt="" onError={() => setBroken(true)} /> : initials(name)}
    </span>
  );
}

function ThumbArt({ n }) {
  const [a, b] = PALETTES[n % PALETTES.length];
  const pattern = n % 4;
  const id = `g${n}`;
  return (
    <svg viewBox="0 0 400 225" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient>
        <pattern id={`${id}d`} width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.2" fill="#fff" opacity=".18" /></pattern>
      </defs>
      <rect width="400" height="225" fill={`url(#${id})`} />
      <rect width="400" height="225" fill={`url(#${id}d)`} />
      {pattern === 0 && [40, 70, 100, 130].map((r) => <circle key={r} cx="300" cy="112" r={r} fill="none" stroke="#fff" strokeOpacity=".22" strokeWidth="1.5" />)}
      {pattern === 0 && <circle cx="300" cy="112" r="18" fill="#fff" opacity=".9" />}
      {pattern === 1 && [0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${230 + i * 34} ${150 - i * 30})`} opacity={0.5 + i * 0.2}>
          <path d="M0 20 L40 0 L80 20 L40 40 Z" fill="#fff" fillOpacity=".85" /><path d="M0 20 L40 40 L40 70 L0 50 Z" fill="#fff" fillOpacity=".45" /><path d="M80 20 L40 40 L40 70 L80 50 Z" fill="#fff" fillOpacity=".25" />
        </g>
      ))}
      {pattern === 2 && (() => { const pts = [[250, 60], [330, 50], [360, 130], [290, 170], [220, 130], [300, 110]]; return (
        <g>{pts.map(([x, y], i) => pts.slice(i + 1).filter((_, j) => (i + j) % 2 === 0).map(([x2, y2]) => <line key={`${i}-${x2}`} x1={x} y1={y} x2={x2} y2={y2} stroke="#fff" strokeOpacity=".35" />))}
          {pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i === 5 ? 12 : 6} fill="#fff" opacity={i === 5 ? 0.95 : 0.75} />)}</g>); })()}
      {pattern === 3 && [0, 1, 2, 3, 4].map((i) => <path key={i} d={`M0 ${150 + i * 14} C 100 ${110 + i * 14}, 220 ${200 + i * 14}, 400 ${130 + i * 14}`} fill="none" stroke="#fff" strokeOpacity={0.15 + i * 0.1} strokeWidth="2" />)}
      <rect x="28" y="28" width="56" height="8" rx="4" fill="#fff" opacity=".55" /><rect x="28" y="44" width="96" height="8" rx="4" fill="#fff" opacity=".3" />
    </svg>
  );
}

export function Thumbnail({ src, alt = '', ratio = '16/9', className = '' }) {
  const [broken, setBroken] = useState(false);
  const isPreset = !src || String(src).startsWith('preset:') || broken;
  return (
    <div className={`thumb ${className}`} style={{ aspectRatio: ratio }}>
      {isPreset ? <ThumbArt n={src ? presetIndex(src) : 1} /> : <img src={src} alt={alt} onError={() => setBroken(true)} loading="lazy" />}
    </div>
  );
}

export function RatingStars({ value = 0, count, size = 14, showValue = true }) {
  return (
    <span className="rating" aria-label={`Rated ${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => <Star key={i} size={size} fill={i <= Math.round(value) ? 'currentColor' : 'none'} strokeWidth={1.8} style={{ opacity: i <= Math.round(value) ? 1 : 0.35 }} />)}
      {showValue && <span className="rating-value">{value ? Number(value).toFixed(1) : 'New'}{count !== undefined && <span className="muted" style={{ fontWeight: 400 }}> ({count})</span>}</span>}
    </span>
  );
}

export function RatingInput({ value, onChange }) {
  return (
    <div className="rating-input row" style={{ gap: 0 }} role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((i) => (
        <button key={i} type="button" className={i <= value ? 'on' : ''} onClick={() => onChange(i)} role="radio" aria-checked={value === i} aria-label={`${i} star${i > 1 ? 's' : ''}`}>
          <Star size={26} fill={i <= value ? 'currentColor' : 'none'} />
        </button>
      ))}
    </div>
  );
}
