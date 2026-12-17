import { useState } from 'react';
import { Button, ConfirmDialog, RatingStars, StatusBadge, Thumbnail } from '../../components/common';
import { coursesService } from '../../services/admin/coursesService';
import { capitalize, formatPrice } from '../../utils/format';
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
  return (
    <div className="stack">
      <strong>{course.teacher.name} · {capitalize(course.level)} · {formatPrice(course.price)}</strong>
      <p>{course.description || 'No description'}</p>
      <h3>Learning outcomes</h3>
      <div style={{ whiteSpace: 'pre-line' }}>{course.learning_outcomes || 'None listed'}</div>
      <h3>Lessons ({course.lessons.length})</h3>
      {course.lessons.map((lesson) => (
        <div className="card" key={lesson.id}>
          <strong>{lesson.position}. {lesson.title}</strong> {!lesson.is_published && <StatusBadge status="draft" />}
          {lesson.assessments.map((item) => <div key={item.id}>{capitalize(item.type)} · {item.title}</div>)}
        </div>
      ))}
      <h3>Enrollments ({course.enrollments_count})</h3>
      <p>{course.completion}% completed · Based on active and completed enrollments</p>
      {course.enrollments.map((entry) => <div key={entry.id}>{entry.student.name} <StatusBadge status={entry.status} /></div>)}
      <h3>Successful sales</h3><strong>{sales(course)}</strong>
      <h3>Reviews ({course.reviews.length})</h3>
      {course.reviews.map((review) => (
        <div key={review.id}><RatingStars value={review.rating} />{review.comment}</div>
      ))}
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
      <LearningTable name="courses" search="Course or instructor" service={coursesService} revision={revision}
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
