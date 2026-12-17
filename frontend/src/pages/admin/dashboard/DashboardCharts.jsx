import { useState } from 'react';
import ChartCard from '../../../components/admin/shared/ChartCard';
import { TrendChart, BarsChart, DonutChart } from '../../../components/common/Charts';
import { Badge } from '../../../components/common/Feedback';
import ChartTooltip from './ChartTooltip';
import { formatCompact, formatGrowth, formatMoney, formatNumber } from '../../../utils/format';

const GROUP_LABEL = { day: 'day', week: 'week', month: 'month' };

const LEVEL_COLORS = { beginner: '#059669', intermediate: '#4F46E5', advanced: '#F59E0B' };
const LEVEL_LABELS = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' };

const USER_SERIES = [
  { key: 'students', label: 'New students', color: '#4F46E5' },
  { key: 'instructors', label: 'New instructors', color: '#8B5CF6' },
];

function GrowthBadge({ growth }) {
  if (!growth) return null;
  const tone = growth.direction === 'up' ? 'success' : growth.direction === 'down' ? 'danger' : undefined;
  return <Badge tone={tone}>{formatGrowth(growth)}</Badge>;
}

function describe(points, key, formatter = formatNumber) {
  return points.map((p) => `${p.label}: ${formatter(p[key])}`).join('; ');
}

export function RevenueOverviewChart({ points = [], stat, meta, loading }) {
  const currency = meta?.currency || 'JOD';
  const empty = !points.some((p) => p.revenue > 0);
  return (
    <ChartCard
      title="Revenue Overview"
      subtitle={`Successful payments by paid date, per ${GROUP_LABEL[meta?.group_by] || 'period'} (${currency})`}
      loading={loading}
      empty={empty}
      emptyTitle="No revenue in this period"
      emptyMessage="Successful payments will appear here once students pay for courses."
      actions={stat && (
        <div className="dash-chart-total">
          <strong>{formatMoney(stat.period_value, currency)}</strong>
          <GrowthBadge growth={stat.growth} />
        </div>
      )}
    >
      <figure className="mb-0" aria-label={`Revenue per ${meta?.group_by}. ${describe(points, 'revenue', (v) => formatMoney(v, currency))}`}>
        <TrendChart
          data={points}
          height={280}
          series={[{ key: 'revenue', label: 'Revenue', color: '#4F46E5' }]}
          yFormatter={formatCompact}
          tooltip={<ChartTooltip rows={(p) => [
            { label: 'Revenue', value: formatMoney(p.revenue, currency), color: '#4F46E5' },
            { label: 'Successful payments', value: formatNumber(p.payments) },
          ]} />}
        />
      </figure>
    </ChartCard>
  );
}

export function UserGrowthChart({ points = [], loading }) {
  const [hidden, setHidden] = useState([]);
  const visible = USER_SERIES.filter((s) => !hidden.includes(s.key));
  const empty = !points.some((p) => p.students || p.instructors);
  const toggle = (key) => setHidden((h) => (h.includes(key) ? h.filter((k) => k !== key) : [...h, key]));

  return (
    <ChartCard
      title="User Growth"
      subtitle="New registrations over time"
      loading={loading}
      empty={empty}
      emptyTitle="No new registrations in this period"
      actions={!empty && (
        <div className="dash-legend" role="group" aria-label="Toggle series">
          {USER_SERIES.map((s) => (
            <button key={s.key} type="button" className={`dash-legend-item ${hidden.includes(s.key) ? 'off' : ''}`} aria-pressed={!hidden.includes(s.key)} onClick={() => toggle(s.key)}>
              <i style={{ background: s.color }} aria-hidden="true" />{s.label}
            </button>
          ))}
        </div>
      )}
    >
      {visible.length ? (
        <figure className="mb-0" aria-label={`New students: ${describe(points, 'students')}. New instructors: ${describe(points, 'instructors')}`}>
          <TrendChart
            data={points}
            height={280}
            series={visible}
            tooltip={<ChartTooltip rows={(p) => visible.map((s) => ({ label: s.label, value: formatNumber(p[s.key]), color: s.color }))} />}
          />
        </figure>
      ) : <p className="muted small dash-chart-note">Select a series above to show it.</p>}
    </ChartCard>
  );
}

export function EnrollmentTrendsChart({ points = [], loading }) {
  const total = points.reduce((sum, p) => sum + p.enrollments, 0);
  return (
    <ChartCard
      title="Enrollment Trends"
      subtitle="New enrollments by enrollment date"
      loading={loading}
      empty={total === 0}
      emptyTitle="No enrollments in this period"
      actions={total > 0 && <div className="dash-chart-total"><strong>{formatNumber(total)}</strong><span className="xs muted">in period</span></div>}
    >
      <figure className="mb-0" aria-label={`Enrollments: ${describe(points, 'enrollments')}`}>
        <BarsChart
          data={points}
          height={280}
          series={[{ key: 'enrollments', label: 'Enrollments', color: '#6366F1' }]}
          tooltip={<ChartTooltip rows={(p) => [
            { label: 'Enrollments', value: formatNumber(p.enrollments), color: '#6366F1' },
            { label: 'Still active', value: formatNumber(p.active) },
            { label: 'Completed', value: formatNumber(p.completed) },
          ]} />}
        />
      </figure>
    </ChartCard>
  );
}

export function CoursesByLevelChart({ items = [], loading }) {
  const [hidden, setHidden] = useState([]);
  const total = items.reduce((sum, s) => sum + s.count, 0);
  const data = items
    .filter((s) => s.count > 0 && !hidden.includes(s.level))
    .map((s) => ({ name: LEVEL_LABELS[s.level], value: s.count, published: s.published, color: LEVEL_COLORS[s.level], percentage: s.percentage }));
  const shown = data.reduce((sum, d) => sum + d.value, 0);
  const toggle = (level) => setHidden((h) => (h.includes(level) ? h.filter((k) => k !== level) : [...h, level]));

  return (
    <ChartCard
      title="Courses by Level"
      subtitle="All courses on the platform, published and drafts"
      loading={loading}
      empty={total === 0}
      emptyTitle="No courses yet"
      height={240}
    >
      <div className="dash-donut">
        <DonutChart
          data={data}
          height={220}
          centerLabel={<><strong className="dash-donut-total">{formatNumber(shown)}</strong><div className="xs muted">courses</div></>}
          tooltip={<ChartTooltip title={(p) => p.name} rows={(p) => [
            { label: 'Courses', value: formatNumber(p.value), color: p.color },
            { label: 'Published', value: formatNumber(p.published) },
            { label: 'Share of all', value: `${p.percentage}%` },
          ]} />}
        />
        <ul className="dash-status-list" aria-label="Courses by level breakdown">
          {items.map((s) => (
            <li key={s.level}>
              <button type="button" className={`dash-status ${hidden.includes(s.level) ? 'off' : ''}`} aria-pressed={!hidden.includes(s.level)} onClick={() => toggle(s.level)} disabled={!s.count}>
                <i style={{ background: LEVEL_COLORS[s.level] }} aria-hidden="true" />
                <span className="flex-1">{LEVEL_LABELS[s.level]}</span>
                <strong>{formatNumber(s.count)}</strong>
                <span className="muted xs dash-status-pct">{s.percentage}%</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </ChartCard>
  );
}
