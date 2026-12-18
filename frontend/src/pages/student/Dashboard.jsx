import { Link } from 'react-router-dom';
import { BookOpen, PlayCircle, CheckCircle2, ClipboardList, Target, Lightbulb, ArrowRight, TrendingUp } from 'lucide-react';
import { useAsync, useAuth, useDocumentTitle } from '../../hooks';
import { StatCard, Card, Button, ProgressBar, Thumbnail, StatusBadge, EmptyState, ErrorState, Skeleton, TrendChart, CourseCard } from '../../components/common';
import { formatDate, timeAgo } from '../../utils/format';
import { dashboardService } from '../../services/student/dashboardService';

export default function Dashboard() {
  useDocumentTitle('Dashboard');
  const { user } = useAuth();
  const { data, loading, error, reload } = useAsync(() => dashboardService.getDashboard(), []);
  if (error) return <ErrorState error={error} onRetry={reload} />;
  const s = data?.stats;

  return (
    <div className="stack-lg">
      <Card className="welcome-card">
        <div>
          <h2>Hi {user.name.split(' ')[0]}, ready to level up?</h2>
          <p className="mb-0">{s ? `You have ${s.in_progress_courses} course${s.in_progress_courses === 1 ? '' : 's'} in progress and ${s.pending_assessments} pending assessment${s.pending_assessments === 1 ? '' : 's'}.` : 'Loading your learning summary…'}</p>
        </div>
        <Button variant="secondary" to="/courses" iconRight={ArrowRight}>Browse courses</Button>
      </Card>

      <div className="grid grid-4" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))' }}>
        {loading ? Array.from({ length: 6 }, (_, i) => <Skeleton key={i} height={96} radius={18} />) : <>
          <StatCard icon={TrendingUp} label="Overall progress" value={`${s.overall_percent}%`} hint={`${s.completed_lessons} of ${s.total_lessons} lessons`} tone="green" />
          <StatCard icon={BookOpen} label="Enrolled courses" value={s.enrolled_courses} />
          <StatCard icon={PlayCircle} label="In progress" value={s.in_progress_courses} tone="violet" />
          <StatCard icon={CheckCircle2} label="Completed" value={s.completed_courses} tone="green" />
          <StatCard icon={ClipboardList} label="Pending assessments" value={s.pending_assessments} tone="amber" />
          <StatCard icon={Target} label="Average score" value={s.average_score !== null ? `${s.average_score}%` : '—'} />
        </>}
      </div>

      <div className="grid grid-main-side">
        <div className="stack-lg">
          <Card>
            <div className="card-head"><h3>Continue learning</h3><Link to="/student/courses" className="small strong">View all</Link></div>
            {loading ? <Skeleton height={160} /> : data.continue_learning.length === 0 ? <EmptyState title="No courses in progress" message="Enroll in a course to start learning." action={<Button to="/courses">Explore courses</Button>} /> : (
              <div>{data.continue_learning.map((e) => (
                <div key={e.id} className="list-row">
                  <div className="mini-thumb" style={{ width: 96 }}><Thumbnail src={e.course.thumbnail} /></div>
                  <div className="flex-1">
                    <div className="strong truncate">{e.course.title}</div>
                    <div className="xs muted mb-2">Next: {e.next_lesson?.title}</div>
                    <ProgressBar value={e.progress.percent} size="sm" />
                  </div>
                  <Button size="sm" variant="soft" to={`/student/courses/${e.course_id}/learn`} icon={PlayCircle} aria-label={`Continue ${e.course.title}`}><span className="hide-sm">Continue</span></Button>
                </div>
              ))}</div>
            )}
          </Card>
          <Card>
            <div className="card-head"><h3>Learning activity</h3><div className="legend"><span><i style={{ background: '#4F46E5' }} />Lessons completed</span><span><i style={{ background: '#8B5CF6' }} />Assessments submitted</span></div></div>
            {loading ? <Skeleton height={240} /> : <TrendChart data={data.activity} xKey="week" series={[{ key: 'lessons', label: 'Lessons' }, { key: 'assessments', label: 'Assessments' }]} height={240} />}
          </Card>
          <Card>
            <div className="card-head"><h3>Recently completed lessons</h3></div>
            {loading ? <Skeleton height={160} /> : data.recent_lessons.length ? data.recent_lessons.map((l) => (
              <Link key={l.id} to={`/student/courses/${l.course.id}/learn`} className="list-row" style={{ color: 'inherit' }}><CheckCircle2 size={18} color="var(--color-success)" /><div className="flex-1"><div className="small strong clamp-2">{l.lesson.title}</div><div className="xs muted truncate">{l.course.title}</div></div><span className="xs muted">{timeAgo(l.completed_at)}</span></Link>
            )) : <EmptyState title="No completed lessons yet" />}
          </Card>
        </div>

        <div className="stack-lg">
          <Card>
            <div className="card-head"><h3>Upcoming assessments</h3><Link to="/student/assessments" className="small strong">All</Link></div>
            {loading ? <Skeleton height={180} /> : data.upcoming_assessments.length === 0 ? <EmptyState icon={CheckCircle2} title="All caught up" /> : data.upcoming_assessments.map((a) => (
              <Link key={a.id} to={`/student/assessments/${a.id}/${a.type}`} className="list-row" style={{ color: 'inherit' }}>
                <div className="date-chip">{formatDate(a.due_date, { day: '2-digit' })}<small>{formatDate(a.due_date, { month: 'short' })}</small></div>
                <div className="flex-1"><div className="strong small clamp-2">{a.title}</div><div className="xs muted truncate">{a.course?.title}</div></div>
                <StatusBadge status={a.type} />
              </Link>
            ))}
          </Card>
          <Card>
            <div className="card-head"><h3>My latest scores</h3><Link to="/student/results" className="small strong">Results</Link></div>
            {loading ? <Skeleton height={160} /> : data.scores.length ? <div className="stack-sm">{data.scores.map((sc) => (
              <div key={sc.id}><div className="small truncate">{sc.title}</div><ProgressBar value={sc.percent ?? 0} size="sm" showValue /></div>
            ))}</div> : <EmptyState title="No graded assessments yet" />}
          </Card>
          <Card className="welcome-card" style={{ background: 'linear-gradient(150deg,#1E1B4B,#4C1D95)' }}>
            <div>
              <div className="row mb-2"><span className="ai-orb sm"><Lightbulb size={15} /></span><strong>AI Freelance Advisor</strong></div>
              <p className="small mb-4">Stuck with a client, pricing or a proposal? Get practical guidance in seconds.</p>
              <Button variant="secondary" size="sm" to="/student/ai-assistant" iconRight={ArrowRight}>Ask a question</Button>
            </div>
          </Card>
        </div>
      </div>

      <div>
        <div className="row between mb-4"><h3 className="mb-0">Recommended for you</h3><Link to="/courses" className="small strong">Browse catalog</Link></div>
        {loading ? <Skeleton height={260} /> : data.recommendations.length ? <div className="grid grid-3">{data.recommendations.map((c) => <CourseCard key={c.id} course={c} />)}</div> : <EmptyState title="You're enrolled in everything!" />}
      </div>
    </div>
  );
}
