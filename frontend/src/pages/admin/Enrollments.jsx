import { BookOpen, CheckCircle2, ClipboardCheck, CreditCard, GraduationCap } from 'lucide-react';
import { Avatar, Badge, ProgressBar, StatusBadge } from '../../components/common';
import { enrollmentsService } from '../../services/admin/enrollmentsService';
import { formatDate, capitalize } from '../../utils/format';
import LearningTable from './LearningTable';

const columns = [
  { key: 'student', label: 'Student', render: (row) => <strong>{row.student.name}</strong> },
  { key: 'course', label: 'Course', render: (row) => row.course.title },
  { key: 'teacher', label: 'Instructor', render: (row) => row.course.teacher.name },
  { key: 'enrolled_at', label: 'Enrolled', render: (row) => formatDate(row.enrolled_at) },
  { key: 'progress', label: 'Progress', render: (row) => (
    <div style={{ minWidth: 110 }}><ProgressBar value={row.progress} showValue /></div>
  ) },
  { key: 'type', label: 'Type', render: (row) => row.payment_id == null ? 'Free' : 'Paid' },
  { key: 'status', label: 'Status', render: (row) => <StatusBadge status={row.status} /> },
];

function LessonList({ title, lessons, complete }) {
  return (
    <section className="enrollment-detail-section">
      <div className="enrollment-detail-section-head"><h3>{title}</h3><Badge tone={complete ? 'success' : 'warning'}>{lessons.length}</Badge></div>
      {lessons.length ? <ul className="enrollment-lesson-list">{lessons.map((lesson, index) => <li key={index}><CheckCircle2 size={15} />{lesson}</li>)}</ul>
        : <p className="enrollment-detail-empty">{complete ? 'No lessons completed yet.' : 'No lessons remaining.'}</p>}
    </section>
  );
}

function details(record) {
  const { student, course, payment, results } = record;
  const completed = record.completed || [];
  const remaining = record.remaining || [];
  return (
    <div className="enrollment-detail">
      <section className="enrollment-detail-summary">
        <div className="enrollment-detail-person"><Avatar name={student?.name || 'Student'} size={48} /><div><small>Student</small><strong>{student?.name || 'Unknown student'}</strong><span>Enrolled {formatDate(record.enrolled_at)}</span></div></div>
        <div className="enrollment-detail-summary-badges"><StatusBadge status={record.status} /><Badge tone={record.payment_id == null ? 'success' : 'primary'}>{record.payment_id == null ? 'Free course' : 'Paid course'}</Badge></div>
        <div className="enrollment-detail-course"><BookOpen size={17} /><div><small>Course</small><strong>{course?.title || 'Course unavailable'}</strong><span><GraduationCap size={13} />{course?.teacher?.name || 'Instructor unavailable'}</span></div></div>
      </section>

      <section className="enrollment-detail-progress">
        <div className="enrollment-detail-progress-head"><div><h3>Learning progress</h3><p>{completed.length} of {completed.length + remaining.length} published lessons completed</p></div><strong>{Number(record.progress || 0).toFixed(0)}%</strong></div>
        <ProgressBar value={record.progress} showValue={false} size="sm" />
        {record.completed_at && <div className="enrollment-detail-completed"><CheckCircle2 size={15} />Completed {formatDate(record.completed_at)}</div>}
      </section>

      <div className="enrollment-detail-lessons">
        <LessonList title="Completed lessons" lessons={completed} complete />
        <LessonList title="Up next" lessons={remaining} />
      </div>

      <section className="enrollment-detail-section">
        <div className="enrollment-detail-section-head"><div><h3>Assessment results</h3><p>Quiz and assignment submissions for this course</p></div><Badge>{results.length}</Badge></div>
        {results.length ? <div className="enrollment-assessment-grid">{results.map((result) => (
          <article className="enrollment-assessment-card" key={result.id}>
            <span className="enrollment-assessment-icon"><ClipboardIcon type={result.type} /></span>
            <div className="enrollment-assessment-copy"><strong>{result.title}</strong><small>{capitalize(result.type)} · {result.grade == null ? 'Awaiting grade' : `${result.grade} / ${result.max_grade}`}</small></div>
            <StatusBadge status={result.status} />
          </article>
        ))}</div> : <p className="enrollment-detail-empty">No assessment submissions yet.</p>}
      </section>

      <section className="enrollment-detail-section enrollment-payment-section">
        <div className="enrollment-detail-section-head"><div><h3>Payment</h3><p>Enrollment purchase information</p></div><CreditCard size={18} /></div>
      {payment ? (
        <div className="enrollment-payment-card">
          <div><small>Amount paid</small><strong>{payment.currency} {Number(payment.amount).toFixed(2)}</strong></div>
          <span>{payment.payment_method || 'Payment method unavailable'}<small>{formatDate(payment.paid_at)}</small></span>
          <StatusBadge status={payment.status} />
        </div>
      ) : <p className="enrollment-detail-empty">{record.payment_id == null ? 'This enrollment is free.' : 'Matching payment unavailable.'}</p>}
      </section>
    </div>
  );
}

function ClipboardIcon({ type }) {
  return type === 'quiz' ? <BookOpen size={16} /> : <ClipboardCheck size={16} />;
}

export default function Enrollments() {
  return (
    <LearningTable name="enrollments" search="Student or course" service={enrollmentsService} detailsWidth={760}
      columns={columns} details={details}
      fields={({ courses = [] }) => [
        ['course_id', 'Course', courses.map((course) => ({ value: course.id, label: course.title }))],
        ['status', 'Status', ['active', 'completed', 'cancelled']],
        ['from', 'Enrolled from', 'date'], ['to', 'Enrolled through', 'date'],
      ]}
      sorts={[
        { value: 'enrolled_at', label: 'Enrollment date' },
        { value: 'completed_at', label: 'Completion date' },
        { value: 'status', label: 'Status' },
      ]} />
  );
}
