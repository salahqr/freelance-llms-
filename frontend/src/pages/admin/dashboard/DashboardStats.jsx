import { useNavigate } from 'react-router-dom';
import { ResponsiveContainer, AreaChart, Area } from 'recharts';
import { Users, Wallet, BookOpen, ClipboardList, GraduationCap, Presentation, Target, UserCheck, Info } from 'lucide-react';
import { StatCard } from '../../../components/common/Cards';
import { ProgressBar } from '../../../components/common/Feedback';
import { formatGrowth, formatMoney, formatNumber, timeAgo } from '../../../utils/format';

const COMPLETION_HELP = 'Completed enrollments ÷ all enrollments started in this period.';

function Sparkline({ values = [], color = '#4F46E5', id }) {
  if (values.length < 2 || values.every((v) => !v)) return null;
  const data = values.map((value, i) => ({ i, value }));
  return (
    <div className="dash-spark" aria-hidden="true">
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id={`spark-${id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.25} /><stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <Area type="monotone" dataKey="value" stroke={color} strokeWidth={1.6} fill={`url(#spark-${id})`} isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

const trendOf = (growth, label) => growth && ({ direction: growth.direction, value: formatGrowth(growth), label });

export default function DashboardStats({ statistics: s, meta, loading }) {
  const navigate = useNavigate();
  const go = (path) => () => navigate(path);
  const compare = meta?.previous_start_date ? 'vs previous period' : 'no comparison for all time';
  const period = 'in period';

  if (loading || !s) {
    return (
      <div className="grid grid-4 dash-stats">
        {Array.from({ length: 8 }, (_, i) => <StatCard key={i} label="Loading…" loading />)}
      </div>
    );
  }

  const completionChange = s.completion_rate.change_points;
  const pending = s.pending_applications.value;

  return (
    <div className="grid grid-4 dash-stats">
      <StatCard icon={Users} label="Total users" value={formatNumber(s.total_users.value)}
        hint={`${formatNumber(s.total_users.period_value)} new ${period}`} trend={trendOf(s.total_users.growth, compare)}
        onClick={go('/admin/students')}>
        <Sparkline id="users" values={s.total_users.sparkline} />
      </StatCard>

      <StatCard icon={Wallet} tone="green" label={`Total revenue (lifetime, ${s.total_revenue.currency})`} value={formatMoney(s.total_revenue.value, s.total_revenue.currency)}
        hint={`${formatMoney(s.total_revenue.period_value, s.total_revenue.currency)} ${period} · ${formatNumber(s.total_revenue.payments_count)} payments`}
        trend={trendOf(s.total_revenue.growth, compare)} onClick={go('/admin/payments')}>
        <Sparkline id="revenue" values={s.total_revenue.sparkline} color="#059669" />
      </StatCard>

      <StatCard icon={BookOpen} tone="violet" label="Total courses" value={formatNumber(s.total_courses.value)}
        hint={`${formatNumber(s.total_courses.published)} published · ${formatNumber(s.total_courses.draft)} drafts · ${formatNumber(s.total_courses.period_value)} new`}
        trend={trendOf(s.total_courses.growth, compare)} onClick={go('/admin/courses')}>
        <Sparkline id="courses" values={s.total_courses.sparkline} color="#8B5CF6" />
      </StatCard>

      <StatCard icon={ClipboardList} label="Total enrollments" value={formatNumber(s.total_enrollments.value)}
        hint={`${formatNumber(s.total_enrollments.period_value)} new ${period}`}
        trend={trendOf(s.total_enrollments.growth, compare)} onClick={go('/admin/enrollments')}>
        <Sparkline id="enrollments" values={s.total_enrollments.sparkline} />
      </StatCard>

      <StatCard icon={GraduationCap} tone="violet" label="Students" value={formatNumber(s.total_students.value)}
        hint={`${formatNumber(s.total_students.active)} active · ${formatNumber(s.total_students.period_value)} new`}
        trend={trendOf(s.total_students.growth, compare)} onClick={go('/admin/students')}>
        <Sparkline id="students" values={s.total_students.sparkline} color="#8B5CF6" />
      </StatCard>

      <StatCard icon={Presentation} label="Instructors" value={formatNumber(s.total_instructors.value)}
        hint={`${formatNumber(s.total_instructors.approved)} approved · ${formatNumber(s.total_instructors.period_value)} new`}
        trend={trendOf(s.total_instructors.growth, compare)} onClick={go('/admin/instructors')}>
        <Sparkline id="instructors" values={s.total_instructors.sparkline} />
      </StatCard>

      <StatCard icon={Target} tone="green" title={COMPLETION_HELP}
        label={<span className="row" style={{ gap: 4 }}>Course completion rate <Info size={13} aria-label={COMPLETION_HELP} /></span>}
        value={s.completion_rate.value === null ? '—' : `${s.completion_rate.value}%`}
        hint={s.completion_rate.eligible ? `${formatNumber(s.completion_rate.completed)} of ${formatNumber(s.completion_rate.eligible)} enrollments completed` : 'No enrollments in this period'}
        trend={completionChange === null ? null : {
          direction: completionChange > 0 ? 'up' : completionChange < 0 ? 'down' : 'neutral',
          value: `${completionChange > 0 ? '+' : ''}${completionChange} pts`,
          label: compare,
        }}>
        {s.completion_rate.value !== null && <div className="dash-stat-progress"><ProgressBar value={s.completion_rate.value} size="sm" /></div>}
      </StatCard>

      <StatCard icon={UserCheck} tone={pending ? 'amber' : 'green'} label="Pending instructor applications" value={formatNumber(pending)}
        hint={pending ? `Needs review · oldest ${timeAgo(s.pending_applications.oldest_at)}` : 'All caught up — nothing to review'}
        onClick={go('/admin/instructors?approval_status=pending')}>
        {pending > 0 && <span className="dash-attention" aria-hidden="true" />}
      </StatCard>
    </div>
  );
}
