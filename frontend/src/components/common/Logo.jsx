import { useId } from 'react';
import { Link } from 'react-router-dom';

export default function Logo({ to = '/', compact }) {
  const gradientId = `logo-g-${useId().replace(/:/g, '')}`;
  return (
    <Link to={to} className="logo" aria-label="LanceHub home">
      <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
        <defs><linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#00C2D1" /><stop offset="1" stopColor="#00C2D1" /></linearGradient></defs>
        <rect width="32" height="32" rx="9" fill={`url(#${gradientId})`} />
        <path d="M10 8v16h12" fill="none" stroke="#04262B" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="22" cy="10" r="2.6" fill="#FFFFFF" />
      </svg>
      {!compact && <span>Lance<b>Hub</b></span>}
    </Link>
  );
}
