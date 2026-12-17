import { ProgressBar, StatusBadge } from '../../components/common';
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

function LessonList({ title, lessons }) {
  return (
    <section>
      <h3>{title} ({lessons.length})</h3>
      <ul>{lessons.map((lesson, index) => <li key={index}>{lesson}</li>)}</ul>
    </section>
  );
}

function details(record) {
  const { student, course, payment, results } = record;
  return (
    <div className="stack">
      <div className="row wrap"><strong>{student.name}</strong><StatusBadge status={record.status} /></div>
      <div>Instructor · {course.teacher.name}</div>
      <div>Enrolled · {formatDate(record.enrolled_at)}</div>
      {record.completed_at && <div>Completed · {formatDate(record.completed_at)}</div>}
      <ProgressBar value={record.progress} label="Published lessons" showValue />
      <LessonList title="Completed lessons" lessons={record.completed} />
      <LessonList title="Remaining lessons" lessons={record.remaining} />
      <h3>Assessment results</h3>
      {!results.length && <p className="muted">No submissions yet.</p>}
      {results.map((result) => (
        <div className="card" key={result.id}>
          <strong>{capitalize(result.type)} · {result.title}</strong>
          <div>{result.grade == null ? 'Awaiting grade' : result.grade + ' / ' + result.max_grade}</div>
          <StatusBadge status={result.status} />
        </div>
      ))}
      <h3>Payment</h3>
      {payment ? (
        <div className="card stack">
          <strong>{payment.currency} {payment.amount}</strong>
          <div>{payment.payment_method} · {formatDate(payment.paid_at)}</div>
          <StatusBadge status={payment.status} />
        </div>
      ) : <p>{record.payment_id == null ? 'Free enrollment' : 'Matching payment unavailable'}</p>}
    </div>
  );
}

export default function Enrollments() {
  return (
    <LearningTable name="enrollments" search="Student or course" service={enrollmentsService}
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
