import { Link } from 'react-router-dom';
import { BookOpen, Users, Wallet, Star, Inbox, Wand2, UserPlus, FileCheck2, MessageSquareQuote, CheckCircle2, Target } from 'lucide-react';
import { instructorDashboardService } from '../../services/instructor/dashboardService';
import { INSTRUCTOR_PAGES } from '../../config/instructorNavigation';
import { useAsync, useAuth, useDocumentTitle } from '../../hooks';
import { Card, StatCard, Button, TrendChart, BarsChart, DataTable, ProgressBar, Skeleton, ErrorState, EmptyState, RatingStars, Avatar } from '../../components/common';
import { formatPrice, timeAgo } from '../../utils/format';

const ACTIVITY = { enrollment: [UserPlus, 'var(--color-primary-soft)', 'var(--color-primary)'], submission: [FileCheck2, 'var(--color-accent-soft)', 'var(--color-accent)'], review: [MessageSquareQuote, 'var(--color-warning-soft)', 'var(--color-warning)'] };

export default function Dashboard() {
  useDocumentTitle('Instructor Dashboard');
  const { user } = useAuth();
  const { data, loading, error, reload } = useAsync(() => instructorDashboardService.get(), []);
  if (error) return <ErrorState error={error} onRetry={reload} />;
  const s = data?.stats;

  return (
    <div className="stack-lg">
      <Card className="welcome-card">
        <div><h2>Welcome back, {user.name.split(' ')[0]}</h2><p className="mb-0">{s ? `${s.pending_submissions} submission${s.pending_submissions === 1 ? '' : 's'} waiting for your review.` : 'Loading your workspace…'}</p></div>
        <div className="row wrap"><Button variant="secondary" icon={BookOpen} to={INSTRUCTOR_PAGES.courses.path}>My courses</Button><Button variant="ghost" className="cta-ghost" icon={Wand2} to={INSTRUCTOR_PAGES.aiGenerator.path}>AI generator</Button></div>
      </Card>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
        {loading ? Array.from({ length: 7 }, (_, i) => <Skeleton key={i} height={96} radius={18} />) : <>
          <StatCard icon={BookOpen} label="Total courses" value={s.total_courses} hint={`${s.published_courses} published · ${s.draft_courses} draft`} />
          <StatCard icon={Users} label="Enrolled students" value={s.total_students} tone="violet" />
          <StatCard icon={Wallet} label="Gross course sales" value={formatPrice(s.gross_sales)} tone="green" />
          <StatCard icon={CheckCircle2} label="Completion rate" value={`${s.completion_rate}%`} tone="violet" />
          <StatCard icon={Target} label="Avg. assessment score" value={`${s.average_score}%`} tone="amber" />
          <StatCard icon={Star} label="Average rating" value={s.average_rating || '—'} tone="amber" />
          <StatCard icon={Inbox} label="Pending submissions" value={s.pending_submissions} tone="violet" />
        </>}
      </div>
      <div className="grid grid-2">
        <Card><div className="card-head"><h3>Enrollment trends</h3><span className="xs muted">Last 6 months</span></div>{loading ? <Skeleton height={240} /> : <TrendChart data={data.enrollment_trend} series={[{ key: 'value', label: 'Enrollments' }]} />}</Card>
        <Card><div className="card-head"><h3>Gross sales</h3><span className="xs muted">Last 6 months · JOD</span></div>{loading ? <Skeleton height={240} /> : <BarsChart data={data.revenue_trend} series={[{ key: 'value', label: 'Sales (JOD)' }]} formatter={(v) => formatPrice(v)} />}</Card>
      </div>
      {!loading && s.earnings_by_currency.some((e) => e.currency !== 'JOD') && (
        <p className="xs muted mb-0">Other currencies (not added to the JOD total): {s.earnings_by_currency.filter((e) => e.currency !== 'JOD').map((e) => `${e.currency} ${e.total}`).join(' · ')}</p>
      )}
      <Card>
        <div className="card-head"><h3>Course performance</h3><Link to={INSTRUCTOR_PAGES.courses.path} className="small strong">My courses</Link></div>
        {loading ? <Skeleton height={200} /> : <DataTable rows={data.course_performance} emptyTitle="No published courses yet" columns={[
          { key: 't', label: 'Course', render: (c) => <span className="small strong">{c.title}</span> },
          { key: 's', label: 'Students', render: (c) => c.students },
          { key: 'p', label: 'Avg. progress', render: (c) => <div style={{ minWidth: 110 }}><ProgressBar value={c.average_progress} size="sm" showValue /></div> },
          { key: 'c', label: 'Completion', render: (c) => `${c.completion_rate}%` },
          { key: 'r', label: 'Sales', render: (c) => formatPrice(c.revenue) },
        ]} />}
      </Card>
      <div className="grid grid-2">
        <Card>
          <div className="card-head"><h3>Assessment scores</h3><Link to={INSTRUCTOR_PAGES.submissions.path} className="small strong">Submissions</Link></div>
          {loading ? <Skeleton height={200} /> : data.assessment_performance.length ? <div className="stack-sm">{data.assessment_performance.map((a) => (
            <div key={a.id}><div className="row between small"><span className="truncate flex-1">{a.title}</span><span className="xs muted">{a.submissions} graded</span></div><ProgressBar value={a.average} size="sm" showValue /></div>
          ))}</div> : <EmptyState title="No graded submissions yet" />}
        </Card>
        <Card>
          <div className="card-head"><h3>Recent activity</h3></div>
          {loading ? <Skeleton height={200} /> : data.recent_activity.length ? data.recent_activity.map((a, i) => {
            const [Icon, bg, color] = ACTIVITY[a.type];
            return <div key={i} className="list-row"><span className="activity-dot" style={{ background: bg, color }}><Icon size={16} /></span><span className="small flex-1">{a.text}</span><span className="xs muted">{timeAgo(a.date)}</span></div>;
          }) : <EmptyState title="No activity yet" />}
        </Card>
      </div>
      <Card>
        <div className="card-head"><h3>Recent reviews</h3><Link to={INSTRUCTOR_PAGES.reviews.path} className="small strong">All reviews</Link></div>
        {loading ? <Skeleton height={200} /> : data.recent_reviews.length ? data.recent_reviews.map((r) => (
          <div key={r.id} className="list-row" style={{ alignItems: 'flex-start' }}>
            <Avatar src={r.student?.avatar} name={r.student?.name} size={34} />
            <div className="flex-1"><div className="row between"><strong className="small">{r.student?.name}</strong><RatingStars value={r.rating} showValue={false} size={12} /></div><div className="xs muted truncate">{r.course.title}</div><p className="small mb-0 clamp-2">{r.comment}</p></div>
          </div>
        )) : <EmptyState title="No reviews yet" />}
      </Card>
    </div>
  );
}
