import { useState } from 'react';
import { CalendarRange, Layers, RefreshCw, RotateCcw, Check } from 'lucide-react';
import Button from '../../../components/common/Button';
import { FilterDropdown } from '../../../components/common/Filters';
import { formatDateTime, localIsoDate } from '../../../utils/format';

const PERIODS = [
  { value: 'last_7_days', label: 'Last 7 days' },
  { value: 'last_30_days', label: 'Last 30 days' },
  { value: 'last_3_months', label: 'Last 3 months' },
  { value: 'last_6_months', label: 'Last 6 months' },
  { value: 'this_year', label: 'This year' },
  { value: 'all_time', label: 'All time' },
  { value: 'custom', label: 'Custom range' },
];

const GROUPS = [
  { value: 'day', label: 'Daily' },
  { value: 'week', label: 'Weekly' },
  { value: 'month', label: 'Monthly' },
];

export default function DashboardFilters({ filters, onChange, onReset, onRefresh, refreshing, lastUpdated }) {
  const [customOpen, setCustomOpen] = useState(filters.period === 'custom');
  const [draft, setDraft] = useState({ start: filters.start_date, end: filters.end_date });
  const today = localIsoDate();
  const invalid = Boolean(draft.start && draft.end && draft.start > draft.end);
  const isDefault = filters.period === 'last_6_months' && !filters.group_by && !customOpen;

  const choosePeriod = (value) => {
    if (value === 'custom') {
      setCustomOpen(true);
      return;
    }
    setCustomOpen(false);
    onChange({ period: value, start_date: '', end_date: '' });
  };

  const apply = (e) => {
    e.preventDefault();
    if (!draft.start || !draft.end || invalid) return;
    onChange({ period: 'custom', start_date: draft.start, end_date: draft.end });
  };

  const reset = () => {
    setCustomOpen(false);
    setDraft({ start: '', end: '' });
    onReset();
  };

  return (
    <div className="dash-filters">
      <div className="dash-filter-row">
        <FilterDropdown label="Date range" icon={CalendarRange} allLabel={null} value={customOpen ? 'custom' : filters.period} onChange={choosePeriod} options={PERIODS} />
        <FilterDropdown label="Group by" icon={Layers} allLabel="Auto" value={filters.group_by} onChange={(v) => onChange({ group_by: v })} options={GROUPS} />
        <div className="dash-filter-actions">
          <Button variant="ghost" size="sm" icon={RotateCcw} onClick={reset} disabled={isDefault}>Reset</Button>
          <Button variant="secondary" size="sm" icon={RefreshCw} loading={refreshing} onClick={onRefresh}>Refresh</Button>
        </div>
      </div>

      {customOpen && (
        <form className="dash-custom-range" onSubmit={apply} noValidate>
          <label className="dash-date">
            <span>From</span>
            <input type="date" className="date-input" value={draft.start} max={draft.end || today} onChange={(e) => setDraft((d) => ({ ...d, start: e.target.value }))} required />
          </label>
          <label className="dash-date">
            <span>To</span>
            <input type="date" className="date-input" value={draft.end} min={draft.start || undefined} max={today} onChange={(e) => setDraft((d) => ({ ...d, end: e.target.value }))} required />
          </label>
          <Button type="submit" size="sm" icon={Check} disabled={!draft.start || !draft.end || invalid}>Apply</Button>
          {invalid && <span className="field-error" role="alert">The start date must be before the end date.</span>}
        </form>
      )}

      {lastUpdated && <p className="dash-updated xs muted" aria-live="polite">Last updated {formatDateTime(lastUpdated)}</p>}
    </div>
  );
}
