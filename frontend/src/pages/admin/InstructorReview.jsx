import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, Check, CircleOff, Mail, Star, Users, X } from 'lucide-react';
import AdminPageHeader from '../../components/admin/layout/AdminPageHeader';
import { Alert, Avatar, Badge, Button, ConfirmDialog, ErrorState, Skeleton, StatusBadge, useToast } from '../../components/common';
import { instructorsService } from '../../services/admin/instructorsService';
import { formatDate } from '../../utils/format';

function InstructorSummary({ detail }) {
  const instructor = detail.instructor;
  const stats = detail.statistics;
  return <>
    <section className="card instructor-review-profile">
      <Avatar src={instructor.avatar} name={instructor.name} size={72} />
      <div className="instructor-review-profile-info"><h3>{instructor.name}</h3><a href={`mailto:${instructor.email}`}><Mail size={15} />{instructor.email}</a><p>{instructor.specialization || 'Specialization not provided'} · Joined {formatDate(instructor.joined_at)}</p></div>
      <div className="instructor-review-state"><StatusBadge status={instructor.approval_status} /><StatusBadge status={instructor.is_active ? 'active' : 'inactive'} label={instructor.is_active ? 'Active account' : 'Inactive account'} /></div>
      <div className="instructor-review-bio">{instructor.bio || 'No biography was provided.'}</div>
    </section>
    <section className="instructor-review-kpis" aria-label="Instructor performance">
      <div className="card"><BookOpen size={18} /><strong>{stats.courses_count}</strong><span>Courses <small>({stats.published_courses} published · {stats.draft_courses} drafts)</small></span></div>
      <div className="card"><Users size={18} /><strong>{stats.unique_students}</strong><span>Unique students</span></div>
      <div className="card"><BookOpen size={18} /><strong>{stats.total_enrollments}</strong><span>Enrollments</span></div>
      <div className="card"><Star size={18} /><strong>{stats.average_rating == null ? '—' : Number(stats.average_rating).toFixed(1)}</strong><span>{stats.reviews_count} reviews</span></div>
    </section>
  </>;
}

function CourseCard({ course }) {
  return <article className="instructor-review-course">
    <div className="instructor-review-course-head"><div><h4>{course.title}</h4><Badge tone={course.is_published ? 'success' : 'warning'}>{course.is_published ? 'Published' : 'Draft'}</Badge></div><span className="instructor-review-enrollments">{course.enrollments_count} enrollments</span></div>
    <div className="instructor-review-course-progress"><span>Completion rate</span><strong>{course.completion_rate}%</strong></div>
    <div className="instructor-review-progress"><span style={{ width: `${Math.max(0, Math.min(100, course.completion_rate))}%` }} /></div>
    <div className="instructor-review-revenue"><strong>Successful sales</strong>{course.revenue.length ? course.revenue.map((sale) => <span key={sale.currency}>{sale.currency} {Number(sale.total).toFixed(2)}</span>) : <span className="muted">No successful sales</span>}</div>
  </article>;
}

export default function InstructorReview() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const requestedReturnTo = location.state?.returnTo || new URLSearchParams(location.search).get('returnTo');
  const returnTo = requestedReturnTo?.startsWith('/admin/instructors') ? requestedReturnTo : '/admin/instructors';
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [action, setAction] = useState(null);
  const [saving, setSaving] = useState(false);
  const [conflict, setConflict] = useState('');
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const request = ++requestId.current;
    setLoading(true); setError(null);
    try {
      const result = await instructorsService.get(id);
      if (request === requestId.current) setDetail(result);
    } catch (requestError) {
      if (request === requestId.current) setError(requestError);
    } finally {
      if (request === requestId.current) setLoading(false);
    }
  }, [id]);
  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => { if (!cancelled) load(); });
    return () => { cancelled = true; requestId.current += 1; };
  }, [load]);

  const save = async () => {
    if (!action || !detail?.instructor || saving) return;
    setSaving(true); setConflict('');
    try {
      if (action.type === 'approval') await instructorsService.updateApproval(id, { approval_status: action.value });
      else await instructorsService.updateStatus(id, { is_active: action.value });
      toast.success(action.type === 'approval' ? `Application ${action.value === 'approved' ? 'approved' : 'rejected'}.` : `Instructor account ${action.value ? 'activated' : 'deactivated'}.`);
      setAction(null);
      if (action.type === 'approval') navigate(returnTo, { replace: true, state: { refreshInstructors: true } });
      else await load();
    } catch (requestError) {
      if (requestError?.status === 409) {
        setConflict(requestError.message || 'Another administrator already reviewed this application. The latest status has been loaded.');
        await load();
        setAction(null);
      } else if (requestError?.status === 422) {
        setError(requestError);
      } else toast.error(requestError?.message || 'Could not save this change.');
    } finally { setSaving(false); }
  };

  const instructor = detail?.instructor;
  return <>
    <AdminPageHeader title="Application review" description="Instructor profile, course performance and account controls." actions={<Button variant="secondary" icon={ArrowLeft} onClick={() => navigate(returnTo)}>Back to instructors</Button>} />
    {loading ? <div className="instructor-review-loading"><Skeleton height={184} /><Skeleton height={92} /><Skeleton height={300} /></div> : error ? <ErrorState error={error} onRetry={load} title="Could not load instructor" /> : instructor && <div className="instructor-review-page">
      {conflict && <Alert tone="warning">{conflict}</Alert>}
      <InstructorSummary detail={detail} />
      <section className="card instructor-review-courses"><div className="card-head"><div><h3>Courses</h3><p className="muted mb-0">Enrollment completion and successful sales by currency.</p></div></div>{detail.courses.length ? <div className="instructor-review-course-grid">{detail.courses.map((course) => <CourseCard key={course.id} course={course} />)}</div> : <p className="muted">This instructor has no courses.</p>}</section>
      <section className="card instructor-review-reviews"><div className="card-head"><div><h3>Recent reviews</h3><p className="muted mb-0">Instructor ratings and comments.</p></div></div>{detail.recent_reviews.length ? <ul>{detail.recent_reviews.map((review) => <li key={review.id}><Avatar src={review.student?.avatar} name={review.student?.name} size={34} /><div className="instructor-review-review-copy"><strong>{review.student?.name || 'Student'}</strong><span className="instructor-review-stars">{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)} <small>{review.rating}/5 · {formatDate(review.created_at)}</small></span>{review.comment && <p>{review.comment}</p>}</div></li>)}</ul> : <p className="muted">No instructor reviews yet.</p>}</section>
      {instructor.approval_status === 'pending' && <section className="card instructor-review-decision"><div><h3>Application decision</h3><p className="muted mb-0">Approve or reject this pending request. The decision cannot be changed later.</p></div><div className="instructor-review-buttons"><Button icon={Check} onClick={() => setAction({ type: 'approval', value: 'approved' })}>Approve application</Button><Button variant="danger" icon={X} onClick={() => setAction({ type: 'approval', value: 'rejected' })}>Reject application</Button></div>{error?.status === 422 && <Alert tone="danger">{error.errors?.approval_status?.[0] || error.message}</Alert>}</section>}
      <section className="card instructor-review-account"><div><h3>Account access</h3><p className="muted mb-0">Activation is separate from the application decision. Course and enrollment records are retained.</p></div><Button variant={instructor.is_active ? 'secondary' : 'primary'} icon={instructor.is_active ? CircleOff : Check} onClick={() => setAction({ type: 'status', value: !instructor.is_active })}>{instructor.is_active ? 'Deactivate account' : 'Activate account'}</Button></section>
    </div>}
    <ConfirmDialog open={Boolean(action)} onClose={() => !saving && setAction(null)} onConfirm={save} loading={saving} title={action?.type === 'approval' ? `${action?.value === 'approved' ? 'Approve' : 'Reject'} application?` : `${action?.value ? 'Activate' : 'Deactivate'} account?`} message={action?.type === 'approval' ? `Confirm that you want to ${action.value === 'approved' ? 'approve' : 'reject'} ${instructor?.name}'s instructor application.` : `Confirm that you want to ${action?.value ? 'activate' : 'deactivate'} ${instructor?.name}'s account. Their approval decision and course records will stay unchanged.`} confirmLabel={action?.type === 'approval' ? (action?.value === 'approved' ? 'Approve application' : 'Reject application') : (action?.value ? 'Activate account' : 'Deactivate account')} danger={action?.value === 'rejected' || (action?.type === 'status' && !action.value)} />
  </>;
}
