import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ChevronRight as Sep } from 'lucide-react';

export function Tabs({ tabs, value, onChange, className = '' }) {
  return (
    <div className={`tabs ${className}`} role="tablist">
      {tabs.map((t) => (
        <button key={t.value} type="button" role="tab" aria-selected={value === t.value} className={`tab ${value === t.value ? 'active' : ''}`} onClick={() => onChange(t.value)}>
          {t.icon && <t.icon size={16} />}{t.label}{t.count !== undefined && <span className="tab-count">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Pills({ options, value, onChange, label }) {
  return (
    <div className="pills" role="radiogroup" aria-label={label}>
      {options.map((o) => {
        const opt = typeof o === 'object' ? o : { value: o, label: o };
        return <button key={opt.value} type="button" role="radio" aria-checked={value === opt.value} className={`pill ${value === opt.value ? 'active' : ''}`} onClick={() => onChange(opt.value)}>{opt.label}</button>;
      })}
    </div>
  );
}

export function Pagination({ meta, onPageChange }) {
  if (!meta || meta.last_page <= 1) return null;
  const { current_page: page, last_page: last } = meta;
  const pages = Array.from({ length: last }, (_, i) => i + 1).filter((p) => p === 1 || p === last || Math.abs(p - page) <= 1);
  return (
    <nav className="pagination" aria-label="Pagination">
      <span className="small muted">Showing {meta.from}–{meta.to} of {meta.total}</span>
      <div className="pagination-pages">
        <button type="button" className="page-btn" disabled={page <= 1} onClick={() => onPageChange(page - 1)} aria-label="Previous page"><ChevronLeft size={16} /></button>
        {pages.map((p, i) => (
          <span key={p} style={{ display: 'contents' }}>
            {i > 0 && p - pages[i - 1] > 1 && <span className="page-btn" style={{ border: 0 }}>…</span>}
            <button type="button" className={`page-btn ${p === page ? 'active' : ''}`} aria-current={p === page ? 'page' : undefined} onClick={() => onPageChange(p)}>{p}</button>
          </span>
        ))}
        <button type="button" className="page-btn" disabled={page >= last} onClick={() => onPageChange(page + 1)} aria-label="Next page"><ChevronRight size={16} /></button>
      </div>
    </nav>
  );
}

export function Breadcrumbs({ items }) {
  return (
    <nav className="breadcrumbs" aria-label="Breadcrumb">
      {items.map((item, i) => (
        <span key={i} className="row" style={{ gap: 6 }}>
          {i > 0 && <Sep size={14} />}
          {item.to && i < items.length - 1 ? <Link to={item.to}>{item.label}</Link> : <span className="current">{item.label}</span>}
        </span>
      ))}
    </nav>
  );
}

export function PageHeader({ title, subtitle, actions, breadcrumbs }) {
  return (
    <div className="page-header">
      {breadcrumbs && <Breadcrumbs items={breadcrumbs} />}
      <div className="row between wrap top">
        <div className="flex-1">
          <h1 className="page-title">{title}</h1>
          {subtitle && <p className="muted mb-0">{subtitle}</p>}
        </div>
        {actions && <div className="row wrap">{actions}</div>}
      </div>
    </div>
  );
}
