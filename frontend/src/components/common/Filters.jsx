import { useId } from 'react';
import { ChevronDown, CalendarDays, X } from 'lucide-react';
import { DATE_PRESETS } from './constants';

export function FilterDropdown({ label, value, onChange, options = [], allLabel = 'All', icon: Icon, className = '' }) {
  const id = useId();
  return (
    <div className={`filter-control ${className}`}>
      <label htmlFor={id} className="filter-label">{label}</label>
      <div className="filter-select-wrap">
        {Icon && <Icon size={15} className="filter-icon" aria-hidden="true" />}
        <select id={id} className={`filter-select ${Icon ? 'has-icon' : ''}`} value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
          {allLabel && <option value="">{allLabel}</option>}
          {options.map((o) => {
            const opt = typeof o === 'object' ? o : { value: o, label: o };
            return <option key={opt.value} value={opt.value}>{opt.label}</option>;
          })}
        </select>
        <ChevronDown size={15} className="filter-chevron" aria-hidden="true" />
      </div>
    </div>
  );
}

const toIso = (date) => date.toISOString().slice(0, 10);
const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return toIso(d); };

export function DateRangeFilter({ from = '', to = '', onChange, label = 'Date range', presets = DATE_PRESETS, className = '' }) {
  const id = useId();
  const set = (patch) => onChange({ from, to, ...patch });
  return (
    <div className={`filter-control ${className}`} role="group" aria-labelledby={`${id}-label`}>
      <span id={`${id}-label`} className="filter-label">{label}</span>
      <div className="date-range">
        <CalendarDays size={15} className="filter-icon static" aria-hidden="true" />
        <input type="date" className="date-input" aria-label="From date" value={from} max={to || undefined} onChange={(e) => set({ from: e.target.value })} />
        <span className="date-sep" aria-hidden="true">–</span>
        <input type="date" className="date-input" aria-label="To date" value={to} min={from || undefined} onChange={(e) => set({ to: e.target.value })} />
        {(from || to) && (
          <button type="button" className="date-clear" onClick={() => onChange({ from: '', to: '' })} aria-label="Clear dates"><X size={14} /></button>
        )}
      </div>
      {presets?.length > 0 && (
        <div className="date-presets">
          {presets.map((p) => (
            <button key={p.days} type="button" className="date-preset" onClick={() => onChange({ from: daysAgo(p.days), to: toIso(new Date()) })}>{p.label}</button>
          ))}
        </div>
      )}
    </div>
  );
}
