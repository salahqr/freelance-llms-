import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { Clock, BookOpen, Users, BarChart, Lock, PlayCircle, CheckCircle2, ShieldCheck, Award } from 'lucide-react';
import { useAuth, useDocumentTitle, useToast } from '../../hooks';
import { Thumbnail, Avatar, RatingStars, Button, StatusBadge, ErrorState, PageLoader, Breadcrumbs, ProgressBar, Alert } from '../../components/common';
import { ReviewList, ReviewForm } from '../../components/public/Reviews';
import { formatPrice, formatDuration, capitalize, splitLines } from '../../utils/format';
import { fetchCourseById, selectCourses } from '../../store/slices/coursesSlice';
import { enrollInCourse } from '../../store/slices/enrollmentsSlice';
import { reviewsService } from '../../services/student/reviewsService';

export default function CourseDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const dispatch = useDispatch();

  // Course details come from Redux (coursesSlice). Reloaded when the course or the signed-in user changes.
  const { current, currentStatus, currentError } = useSelector(selectCourses);
  const reload = () => dispatch(fetchCourseById(id));
  useEffect(() => {
    const request = dispatch(fetchCourseById(id));
    return () => request.abort();
  }, [id, user?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const course = current && String(current.id) === String(id) ? current : null;
  const loading = currentStatus === 'loading' || (!course && currentStatus !== 'failed');
  const error = currentStatus === 'failed' ? currentError : null;
  const enrolling = useSelector((state) => state.enrollments.enrollingId) === course?.id;
  useDocumentTitle(course?.title || 'Course');

  if (loading && !course) return <PageLoader />;
  if (error) return <div className="container section"><ErrorState error={error} onRetry={reload} /></div>;

  const isFree = Number(course.price) === 0;
  const enrolled = course.viewer?.is_enrolled;
  const isStudent = user?.role === 'student';

  const enroll = async () => {
    if (!user) return navigate('/login', { state: { from: `/courses/${id}` } });
    if (!isStudent) return toast.info('Only student accounts can enroll in courses.');
    if (!isFree) return navigate(`/checkout/${course.id}`);
    // Free course: enrollInCourse (enrollmentsSlice) asks Laravel to enroll the student.
    const result = await dispatch(enrollInCourse(course.id));
    if (enrollInCourse.fulfilled.match(result)) {
      toast.success('You are enrolled! Happy learning.');
      navigate(`/student/courses/${course.id}/learn`);
    } else {
      toast.error(result.payload);
    }
  };

  return (
    <>
      <section className="course-hero">
        <div className="container course-layout">
          <div>
            <Breadcrumbs items={[{ label: 'Courses', to: '/courses' }, { label: course.title }]} />
            <div className="row wrap mb-4"><StatusBadge status={course.level} />{!course.is_published && <StatusBadge status="draft" label="Draft preview" />}</div>
            <h1>{course.title}</h1>
            <p className="lead" style={{ color: '#C9D6E2' }}>{course.description}</p>
            <div className="row wrap" style={{ gap: 18, fontSize: 14 }}>
              <RatingStars value={course.rating} count={course.reviews_count} />
              <span className="row" style={{ gap: 6 }}><Users size={16} />{course.students_count} students</span>
              <span className="row" style={{ gap: 6 }}><Clock size={16} />{formatDuration(course.duration_seconds)}</span>
            </div>
            <Link to={`/instructors/${course.teacher.id}`} className="row mt-6" style={{ color: '#fff' }}>
              <Avatar src={course.teacher.avatar} name={course.teacher.name} size={40} />
              <div><div className="xs" style={{ color: '#B7CCDD' }}>Instructor</div><strong>{course.teacher.name}</strong></div>
            </Link>
          </div>
        </div>
      </section>

      <section className="section-sm">
        <div className="container course-layout">
          <div className="stack-lg">
            <div className="card">
              <h3>What you&apos;ll learn</h3>
              <div className="outcomes mt-4">{splitLines(course.learning_outcomes).map((o) => <div key={o} className="row top small"><CheckCircle2 size={18} color="var(--color-success)" style={{ flexShrink: 0 }} />{o}</div>)}</div>
            </div>
            <div className="card" style={{ padding: 0 }}>
              <div className="card-head" style={{ padding: '20px 24px 0' }}><h3>Curriculum</h3><span className="small muted">{course.lessons_count} lessons · {formatDuration(course.duration_seconds)}</span></div>
              {course.curriculum.map((l) => (
                <div key={l.id} className="curriculum-item">
                  <span className="curriculum-num">{l.position}</span>
                  <span className="flex-1">{l.title}</span>
                  <span className="xs muted">{formatDuration(l.duration_seconds)}</span>
                  {enrolled ? <PlayCircle size={17} color="var(--color-primary-text)" /> : <Lock size={15} color="var(--color-muted)" aria-label="Locked" />}
                </div>
              ))}
            </div>
            <div className="card">
              <h3>About the instructor</h3>
              <div className="row top mt-4" style={{ gap: 16 }}>
                <Avatar src={course.teacher.avatar} name={course.teacher.name} size={64} />
                <div className="flex-1">
                  <Link to={`/instructors/${course.teacher.id}`}><h4 className="mb-0">{course.teacher.name}</h4></Link>
                  <div className="small" style={{ color: 'var(--color-primary-text)' }}>{course.teacher.specialization}</div>
                  <div className="row wrap small muted mt-2" style={{ gap: 16 }}><RatingStars value={course.teacher.rating} size={13} /><span>{course.teacher.courses_count} courses</span><span>{course.teacher.students_count} students</span></div>
                  <p className="small muted mt-2 mb-0">{course.teacher.bio}</p>
                </div>
              </div>
            </div>
            <div className="card stack">
              <div className="card-head mb-0"><h3>Student reviews</h3><RatingStars value={course.rating} count={course.reviews_count} /></div>
              <div className="stack-sm">{course.rating_distribution.map((d) => (
                <div key={d.star} className="dist-row"><span>{d.star}★</span><div className="progress progress-sm"><div className="progress-bar" style={{ width: `${course.reviews_count ? (d.count / course.reviews_count) * 100 : 0}%` }} /></div><span className="muted">{d.count}</span></div>
              ))}</div>
              {enrolled && isStudent && (
                <div className="grid grid-2">
                  <ReviewForm title="Course review" existing={course.viewer.course_review} onSubmit={async (p) => { await reviewsService.saveCourseReview(course.id, p); reload(); }} />
                  <ReviewForm title="Instructor review" existing={course.viewer.instructor_review} onSubmit={async (p) => { await reviewsService.saveInstructorReview(course.teacher.id, p); reload(); }} />
                </div>
              )}
              <ReviewList reviews={course.reviews} />
            </div>
          </div>

          <aside className="card purchase-card">
            <Thumbnail src={course.thumbnail} alt={course.title} />
            <div className="body">
              <div className={`price ${isFree ? 'free' : ''}`} style={{ fontSize: '1.8rem' }}>{formatPrice(course.price)}</div>
              {enrolled ? (
                <>
                  <ProgressBar value={course.viewer.progress?.percent} label="Your progress" showValue />
                  <Button size="lg" block icon={PlayCircle} to={`/student/courses/${course.id}/learn`}>Continue Learning</Button>
                </>
              ) : (
                <Button size="lg" block onClick={enroll} loading={enrolling}>{isFree ? 'Enroll for free' : 'Buy now'}</Button>
              )}
              {user && !isStudent && <Alert tone="warning">You are signed in as an instructor. Use a student account to enroll.</Alert>}
              <div className="stack-sm small">
                <div className="row"><BarChart size={16} color="var(--color-primary-text)" />{capitalize(course.level)} level</div>
                <div className="row"><BookOpen size={16} color="var(--color-primary-text)" />{course.lessons_count} lessons</div>
                <div className="row"><Clock size={16} color="var(--color-primary-text)" />{formatDuration(course.duration_seconds)} of content</div>
                <div className="row"><Award size={16} color="var(--color-primary-text)" />Quizzes & practical assignments</div>
                <div className="row"><ShieldCheck size={16} color="var(--color-primary-text)" />Lesson content unlocks after enrollment</div>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
