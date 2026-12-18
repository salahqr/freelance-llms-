import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useParams, useSearchParams } from 'react-router-dom';
import { BookOpen, Check, CheckCircle2, ChevronLeft, ChevronRight, Download, FileText, Star } from 'lucide-react';
import { Breadcrumbs, Button, Card, EmptyState, ErrorState, Modal, PageLoader, ProgressBar, RatingInput, StatusBadge, Tabs, Textarea } from '../../components/common';
import RichText from '../../components/common/RichText';
import VideoPlayer from '../../components/student/VideoPlayer';
import { useDocumentTitle, useToast } from '../../hooks';
import { coursesService } from '../../services/student/coursesService';
import { reviewsService } from '../../services/student/reviewsService';
import { completeCourseLesson, fetchCourseLearning } from '../../store/slices/enrollmentsSlice';
import { fieldErrors } from '../../services/api';
import { formatBytes, formatDuration } from '../../utils/format';

function ReviewDialog({ kind, course, onClose }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const toast = useToast();
  const save = async (e) => {
    e.preventDefault();
    if (!rating) { setErrors({ rating: 'Choose a rating.' }); return; }
    setSaving(true);
    setErrors({});
    try {
      const payload = { rating, comment: comment.trim() || null };
      if (kind === 'course') await reviewsService.saveCourseReview(course.id, payload);
      else await reviewsService.saveInstructorReview(course.teacher_id, payload);
      toast.success('Review saved.');
      onClose();
    } catch (error) {
      setErrors(fieldErrors(error));
      toast.error(error);
    } finally { setSaving(false); }
  };
  return (
    <Modal open onClose={saving ? undefined : onClose} title={kind === 'course' ? 'Review course' : 'Review instructor'}>
      <form className="stack" onSubmit={save}>
        <div><strong>Rating</strong><RatingInput value={rating} onChange={setRating} />{errors.rating && <span className="field-error">{errors.rating}</span>}</div>
        <Textarea label="Comment (optional)" value={comment} maxLength={1000} onChange={(e) => setComment(e.target.value)} error={errors.comment} />
        <Button type="submit" loading={saving}>Save review</Button>
      </form>
    </Modal>
  );
}

export default function CourseLearning() {
  const { courseId } = useParams();
  const [params, setParams] = useSearchParams();
  const dispatch = useDispatch();
  const entry = useSelector((state) => state.enrollments.learning[courseId]);
  const [tab, setTab] = useState('overview');
  const [completing, setCompleting] = useState(false);
  const [review, setReview] = useState(null);
  const toast = useToast();
  useDocumentTitle(entry?.data?.course?.title || 'Course Learning');
  useEffect(() => {
    const request = dispatch(fetchCourseLearning(courseId));
    return () => request.abort();
  }, [courseId, dispatch]);

  if (!entry || entry.status === 'loading') return <PageLoader />;
  if (entry.status === 'failed') return <ErrorState error={entry.error} onRetry={() => dispatch(fetchCourseLearning(courseId))} />;
  const { course, lessons, enrollment } = entry.data;
  if (!lessons.length) return <EmptyState icon={BookOpen} title="No lessons published yet" message="The instructor has not published lessons for this course yet." />;
  const current = lessons.find((l) => l.id === Number(params.get('lesson'))) || lessons.find((l) => !l.is_completed) || lessons[0];
  const index = lessons.indexOf(current);
  const goTo = (lesson) => { setParams({ lesson: String(lesson.id) }); setTab('overview'); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const complete = async () => {
    setCompleting(true);
    try {
      const result = await dispatch(completeCourseLesson({ courseId, lessonId: current.id })).unwrap();
      toast.success(result.enrollment_status === 'completed' ? 'Course completed!' : 'Lesson marked as complete.');
      if (lessons[index + 1]) goTo(lessons[index + 1]);
    } catch (error) { toast.error(error); } finally { setCompleting(false); }
  };
  return (
    <>
      <Breadcrumbs items={[{ label: 'My Courses', to: '/student/courses' }, { label: course.title }, { label: current.title }]} />
      <div className="learn-layout">
        <div className="stack-lg">
          <VideoPlayer lesson={current} onProgress={(seconds) => coursesService.saveWatchTime(current.id, seconds).catch(() => {})} />
          <div className="row between wrap">
            <div className="flex-1"><div className="xs muted">Lesson {current.position} of {lessons.length} · {formatDuration(current.duration_seconds)}</div><h1 className="page-title">{current.title}</h1></div>
            {current.is_completed ? <StatusBadge status="completed" label="Completed" /> : <Button icon={CheckCircle2} loading={completing} onClick={complete}>Mark as Complete</Button>}
          </div>
          <Card>
            <Tabs value={tab} onChange={setTab} tabs={[{ value: 'overview', label: 'Reading', icon: BookOpen }, { value: 'resources', label: 'Resources', count: current.attachments?.length || 0 }]} />
            {tab === 'overview' && <RichText text={current.content || ''} />}
            {tab === 'resources' && (current.attachments?.length ? <div className="stack-sm">
              {current.attachments.map((a, i) => <div key={a.path || i} className="attachment">
                <FileText /><div className="flex-1"><strong>{a.name}</strong><div className="xs muted">{formatBytes(a.size)}</div></div>
                {a.path && <Button variant="secondary" size="sm" icon={Download} onClick={() => window.open('/storage/' + a.path, '_blank', 'noopener,noreferrer')}>Download</Button>}
              </div>)}
            </div> : <EmptyState title="No resources for this lesson" />)}
          </Card>
          <div className="row between">
            <Button variant="secondary" icon={ChevronLeft} disabled={!index} onClick={() => goTo(lessons[index - 1])}>Previous</Button>
            <Button variant="secondary" iconRight={ChevronRight} disabled={index === lessons.length - 1} onClick={() => goTo(lessons[index + 1])}>Next Lesson</Button>
          </div>
        </div>
        <aside className="card curriculum-side">
          <div className="head stack-sm"><strong>Course content</strong><ProgressBar value={enrollment.progress.percent} label={enrollment.progress.completed_lessons + '/' + enrollment.progress.total_lessons + ' completed'} showValue size="sm" /></div>
          <div className="curriculum-list">{lessons.map((l) => <button key={l.id} type="button" className={'lesson-link ' + (l.id === current.id ? 'active' : '')} onClick={() => goTo(l)} aria-current={l.id === current.id ? 'step' : undefined}>
            <span className={'lesson-check ' + (l.is_completed ? 'done' : '')}>{l.is_completed && <Check size={13} />}</span>
            <span className="flex-1"><strong>{l.position}. {l.title}</strong><br /><span className="xs muted">{formatDuration(l.duration_seconds)}</span></span>
          </button>)}</div>
          <div className="stack-sm" style={{ padding: 16 }}>
            <Button variant="secondary" icon={Star} onClick={() => setReview('course')}>Review course</Button>
            {course.teacher_id && <Button variant="secondary" icon={Star} onClick={() => setReview('instructor')}>Review instructor</Button>}
          </div>
        </aside>
      </div>
      {review && <ReviewDialog key={review} kind={review} course={course} onClose={() => setReview(null)} />}
    </>
  );
}
