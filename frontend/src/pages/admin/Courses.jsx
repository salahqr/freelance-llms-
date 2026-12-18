import { useState } from 'react';
import { BookOpen, CheckCircle2, GraduationCap, Star, Users } from 'lucide-react';
import { Avatar, Badge, Button, ConfirmDialog, RatingStars, StatusBadge, Thumbnail } from '../../components/common';
import { coursesService } from '../../services/admin/coursesService';
import { capitalize, formatPrice, splitLines } from '../../utils/format';
import LearningTable from './LearningTable';

function sales(course) {
  return course.payments.map((sale) => sale.currency + ' ' + Number(sale.total).toFixed(2)).join(' · ') || '—';
}

const columns = [
  { key: 'title', label: 'Course', render: (course) => (
    <div className="row" style={{ minWidth: 210 }}>
      <div style={{ width: 64, flexShrink: 0 }}><Thumbnail src={course.thumbnail} /></div>
      <div><strong>{course.title}</strong><div className="muted small">{course.teacher.name}</div></div>
    </div>
  ) },
  { key: 'level', label: 'Level', render: (course) => capitalize(course.level) },
  { key: 'lessons_count', label: 'Lessons' },
  { key: 'enrollments_count', label: 'Students' },
  { key: 'price', label: 'Price', render: (course) => formatPrice(course.price) },
  { key: 'rating', label: 'Rating', render: (course) => course.reviews_avg_rating == null
    ? '—' : <RatingStars value={Number(course.reviews_avg_rating)} /> },
  { key: 'sales', label: 'Sales', render: sales },
  { key: 'status', label: 'Status', render: (course) => <StatusBadge status={course.is_published ? 'published' : 'draft'} /> },
];

function details(course) {
  const outcomes = splitLines(course.learning_outcomes);
  const rating = course.reviews_avg_rating == null ? null : Number(course.reviews_avg_rating);
  const lessons = course.lessons || [];
  const enrollments = course.enrollments || [];
  const reviews = course.reviews || [];
  const saleTotals = course.payments || [];

  return (
    <div className="admin-course-detail">
      <section className="admin-course-overview">
        <Thumbnail src={course.thumbnail} alt={course.title} className="admin-course-overview-thumb" />
        <div className="admin-course-overview-copy">
          <div className="row wrap"><StatusBadge status={course.is_published ? 'published' : 'draft'} /><Badge tone="primary">{capitalize(course.level)}</Badge></div>
          <p>{course.description || 'No course description has been added.'}</p>
          <div className="admin-course-teacher"><Avatar name={course.teacher?.name || 'Instructor'} size={30} /><span><small>Instructor</small><strong>{course.teacher?.name || 'Unknown instructor'}</strong></span></div>
        </div>
      </section>

      <section className="admin-course-metrics" aria-label="Course summary">
        <div><Users size={17} /><span><small>Students</small><strong>{course.enrollments_count ?? enrollments.length}</strong></span></div>
        <div><BookOpen size={17} /><span><small>Lessons</small><strong>{course.lessons_count ?? lessons.length}</strong></span></div>
        <div><Star size={17} /><span><small>Rating</small><strong>{rating == null ? '—' : `${rating.toFixed(1)} / 5`}</strong></span></div>
        <div><GraduationCap size={17} /><span><small>Price</small><strong>{formatPrice(course.price)}</strong></span></div>
      </section>

      <section className="admin-course-section">
        <div className="admin-course-section-head"><div><h3>Learning outcomes</h3><p>Skills covered in this course</p></div><span>{outcomes.length}</span></div>
        {outcomes.length ? <ul className="admin-course-outcomes">{outcomes.map((outcome) => <li key={outcome}><CheckCircle2 size={16} />{outcome}</li>)}</ul> : <p className="admin-course-empty">No learning outcomes listed.</p>}
      </section>

      <section className="admin-course-section">
        <div className="admin-course-section-head"><div><h3>Course lessons</h3><p>Published lessons and instructor drafts</p></div><span>{lessons.length}</span></div>
        {lessons.length ? <div className="admin-course-lessons">{lessons.map((lesson) => (
          <article className="admin-course-lesson" key={lesson.id}>
            <span className="admin-course-lesson-number">{String(lesson.position).padStart(2, '0')}</span>
            <div className="admin-course-lesson-copy"><strong>{lesson.title}</strong><div className="row wrap"><StatusBadge status={lesson.is_published ? 'published' : 'draft'} />{lesson.assessments?.map((item) => <span className="admin-course-assessment" key={item.id}>{capitalize(item.type)} · {item.title}</span>)}</div></div>
          </article>
        ))}</div> : <p className="admin-course-empty">No lessons have been added yet.</p>}
      </section>

      <div className="admin-course-bottom-grid">
        <section className="admin-course-section">
          <div className="admin-course-section-head"><div><h3>Enrollment progress</h3><p>{course.enrollments_count ?? enrollments.length} students enrolled</p></div><strong>{Number(course.completion || 0).toFixed(0)}%</strong></div>
          <div className="admin-course-completion"><span style={{ width: `${Math.max(0, Math.min(100, Number(course.completion || 0)))}%` }} /></div>
          {enrollments.length ? <div className="admin-course-enrollments">{enrollments.slice(0, 5).map((entry) => <div className="admin-course-enrollment" key={entry.id}><Avatar name={entry.student?.name || 'Student'} size={28} /><strong>{entry.student?.name || 'Student'}</strong><StatusBadge status={entry.status} /></div>)}</div> : <p className="admin-course-empty">No enrollments yet.</p>}
          {enrollments.length > 5 && <small className="admin-course-more">Showing 5 of {enrollments.length} enrollments</small>}
        </section>
        <section className="admin-course-section">
          <div className="admin-course-section-head"><div><h3>Successful sales</h3><p>Totals grouped by currency</p></div></div>
          {saleTotals.length ? <div className="admin-course-sales">{saleTotals.map((sale) => <div key={sale.currency}><span>{sale.currency}</span><strong>{Number(sale.total).toFixed(2)}</strong></div>)}</div> : <p className="admin-course-empty">No successful sales yet.</p>}
        </section>
      </div>

      <section className="admin-course-section">
        <div className="admin-course-section-head"><div><h3>Student reviews</h3><p>Feedback shared by enrolled students</p></div><span>{reviews.length}</span></div>
        {reviews.length ? <div className="admin-course-reviews">{reviews.slice(0, 4).map((review) => <article key={review.id}><RatingStars value={review.rating} size={13} showValue={false} /><p>{review.comment || 'Rating submitted without a comment.'}</p></article>)}</div> : <p className="admin-course-empty">No reviews yet.</p>}
        {reviews.length > 4 && <small className="admin-course-more">Showing 4 of {reviews.length} reviews</small>}
      </section>
    </div>
  );
}

export default function Courses() {
  const [target, setTarget] = useState(null);
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState('');
  const [revision, setRevision] = useState(0);

  async function unpublish() {
    if (saving) return;
    setSaving(true);
    try {
      await coursesService.unpublish(target.id);
      setTarget(null);
      setRevision((current) => current + 1);
    } catch (error) {
      setFailure(error.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <LearningTable name="courses" search="Course or instructor" service={coursesService} revision={revision} detailParam="course" detailsWidth={760}
        fields={() => [
          ['level', 'Level', ['beginner', 'intermediate', 'advanced']],
          ['min_price', 'Min price', 'number'], ['max_price', 'Max price', 'number'],
          ['published', 'Visibility', [{ value: '1', label: 'Published' }, { value: '0', label: 'Draft' }]],
        ]}
        sorts={[{ value: 'created_at', label: 'Created' }, { value: 'title', label: 'Title' },
          { value: 'price', label: 'Price' }, { value: 'enrollments_count', label: 'Students' }]}
        columns={columns} details={details}
        action={(course) => course.is_published && (
          <Button size="sm" variant="ghost" onClick={() => { setFailure(''); setTarget(course); }}>Unpublish</Button>
        )} />
      <ConfirmDialog open={!!target} danger loading={saving} title={'Unpublish “' + target?.title + '”?'}
        message={failure || 'This hides the course from the catalog and keeps enrollment and payment records.'}
        confirmLabel="Unpublish" onConfirm={unpublish} onClose={() => { if (!saving) setTarget(null); }} />
    </>
  );
}
