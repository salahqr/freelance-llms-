import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, CheckCircle2, Award, FileCheck2, Circle } from 'lucide-react';
import {
  Avatar,
  Button,
  Card,
  ErrorState,
  Skeleton,
  StatCard,
  StatusBadge,
} from '../../components/common';
import { instructorStudentsService } from '../../services/instructor/studentsService';

const formatDate = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString();
};

const formatDateTime = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleString();
};

const formatGrade = (value) => {
  if (value === null || value === undefined) return '—';
  return `${Number(value).toFixed(1)}%`;
};

const formatMoney = (amount, currency = 'JOD') => {
  if (amount === null || amount === undefined) return '—';
  const code = String(currency || 'JOD').toUpperCase();
  const num = Number(amount);
  if (Number.isNaN(num)) return `${amount} ${code}`;
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: code }).format(num);
  } catch {
    return `${num.toFixed(2)} ${code}`;
  }
};

const formatMinutes = (seconds) => {
  const s = Number(seconds) || 0;
  if (s < 60) return `${s}s`;
  const mins = Math.floor(s / 60);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ${mins % 60}m`;
};

export default function StudentDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedCourseId, setExpandedCourseId] = useState(null);

  const fetchStudent = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await instructorStudentsService.get(id);
      setStudent(data);
      if (data?.enrollments?.length) {
        setExpandedCourseId(data.enrollments[0].course_id);
      }
    } catch (err) {
      setError(err?.message || 'Failed to load student details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchStudent();
  }, [fetchStudent]);

  if (loading) {
    return (
      <div style={{ display: 'grid', gap: 16 }}>
        <Skeleton height={44} width={220} />
        <Skeleton height={100} />
        <Skeleton height={180} />
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ display: 'grid', gap: 12 }}>
        <div>
          <Button variant="ghost" size="sm" onClick={() => navigate('/instructor/students')}>
            <ArrowLeft size={15} /> Back to My Students
          </Button>
        </div>
        <ErrorState message={error} onRetry={fetchStudent} />
      </div>
    );
  }

  if (!student) return null;

  const stats = student.stats || {};

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <div>
        <Button variant="ghost" size="sm" onClick={() => navigate('/instructor/students')}>
          <ArrowLeft size={15} /> Back to My Students
        </Button>
      </div>

      <Card style={{ padding: 20 }}>
        <div className="row between" style={{ flexWrap: 'wrap', gap: 14 }}>
          <div className="row" style={{ gap: 14 }}>
            <Avatar src={student.avatar} name={student.name} size={60} />
            <div>
              <div className="row" style={{ gap: 10 }}>
                <h1 style={{ margin: 0, fontSize: 22 }}>{student.name}</h1>
                <StatusBadge status={student.is_active ? 'active' : 'inactive'} label={student.is_active ? 'Active' : 'Inactive'} />
              </div>
              <div className="small muted" style={{ marginTop: 4 }}>{student.email}</div>
              <div className="xs muted" style={{ marginTop: 2 }}>Joined {formatDate(student.created_at)}</div>
            </div>
          </div>
        </div>
      </Card>

      <div className="stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
        <StatCard
          icon={BookOpen}
          label="Enrolled Courses"
          value={stats.enrolled_courses_count ?? 0}
          hint={`${stats.completed_courses_count ?? 0} completed`}
        />
        <StatCard
          icon={CheckCircle2}
          label="Overall Progress"
          value={`${Number(stats.overall_progress_percent ?? 0).toFixed(1)}%`}
          tone="success"
          hint={`${stats.completed_lessons_count ?? 0}/${stats.total_lessons_count ?? 0} lessons`}
        />
        <StatCard
          icon={Award}
          label="Average Grade"
          value={formatGrade(stats.average_grade)}
          tone="info"
          hint={`${stats.graded_submissions_count ?? 0} graded`}
        />
        <StatCard
          icon={FileCheck2}
          label="Submissions"
          value={stats.submissions_count ?? 0}
          tone={stats.pending_grading_count > 0 ? 'warning' : undefined}
          hint={`${stats.pending_grading_count ?? 0} pending grading`}
        />
      </div>

      <Card style={{ padding: 18 }}>
        <h3 style={{ margin: '0 0 14px' }}>Courses & Lesson Progress ({student.enrollments?.length || 0})</h3>
        {student.enrollments?.length ? (
          <div style={{ display: 'grid', gap: 12 }}>
            {student.enrollments.map((enr) => {
              const isOpen = expandedCourseId === enr.course_id;
              const pct = Math.max(0, Math.min(100, Number(enr.progress_percent) || 0));
              return (
                <Card key={enr.id} style={{ padding: 14 }}>
                  <div
                    className="row between"
                    style={{ cursor: 'pointer', gap: 12, flexWrap: 'wrap' }}
                    onClick={() => setExpandedCourseId(isOpen ? null : enr.course_id)}
                  >
                    <div>
                      <div className="strong">{enr.course_title}</div>
                      <div className="xs muted" style={{ marginTop: 2 }}>
                        Enrolled {formatDate(enr.enrolled_at)} · {enr.completed_lessons_count}/{enr.total_lessons_count} lessons · Watched {formatMinutes(enr.watched_seconds)}
                      </div>
                    </div>
                    <div className="row" style={{ gap: 10 }}>
                      <span className="strong small">{pct.toFixed(0)}%</span>
                      <StatusBadge status={enr.status} label={enr.status} />
                    </div>
                  </div>

                  <div style={{ height: 6, borderRadius: 999, background: 'var(--color-border, #e5e7eb)', overflow: 'hidden', marginTop: 10 }}>
                    <div
                      style={{
                        width: `${pct}%`,
                        height: '100%',
                        background: pct >= 100 ? 'var(--color-success, #16a34a)' : 'var(--color-primary, #4f46e5)',
                      }}
                    />
                  </div>

                  {isOpen && (
                    <div style={{ display: 'grid', gap: 8, marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--color-border, #e5e7eb)' }}>
                      {enr.lessons?.length ? (
                        enr.lessons.map((lesson) => (
                          <div key={lesson.lesson_id} className="row between small" style={{ gap: 10 }}>
                            <div className="row" style={{ gap: 8 }}>
                              {lesson.is_completed ? (
                                <CheckCircle2 size={16} color="var(--color-success, #16a34a)" />
                              ) : (
                                <Circle size={16} color="var(--color-muted, #9ca3af)" />
                              )}
                              <span>{lesson.position}. {lesson.title}</span>
                            </div>
                            <span className="xs muted">
                              {lesson.is_completed
                                ? `Completed ${formatDate(lesson.completed_at)}`
                                : lesson.watched_seconds > 0
                                  ? `Watched ${formatMinutes(lesson.watched_seconds)}`
                                  : 'Not started'}
                            </span>
                          </div>
                        ))
                      ) : (
                        <p className="xs muted mb-0">No lessons in this course yet.</p>
                      )}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        ) : (
          <p className="small muted mb-0">No enrollments found.</p>
        )}
      </Card>

      <Card style={{ padding: 18 }}>
        <h3 style={{ margin: '0 0 14px' }}>Submissions & Grades ({student.submissions?.length || 0})</h3>
        {student.submissions?.length ? (
          <div style={{ display: 'grid', gap: 10 }}>
            {student.submissions.map((sub) => (
              <Card key={sub.id} style={{ padding: 14 }}>
                <div className="row between" style={{ flexWrap: 'wrap', gap: 8 }}>
                  <div>
                    <div className="strong small">{sub.assessment_title}</div>
                    <div className="xs muted">
                      {sub.course_title} · {sub.lesson_title} · {sub.assessment_type}
                    </div>
                  </div>
                  <div className="row" style={{ gap: 10 }}>
                    <span className="strong small">
                      {sub.grade !== null && sub.grade !== undefined
                        ? `${sub.grade} / ${sub.max_grade} (${formatGrade(sub.grade_percent)})`
                        : 'Not graded'}
                    </span>
                    <StatusBadge status={sub.status} label={sub.status} />
                  </div>
                </div>

                <div className="xs muted" style={{ marginTop: 6 }}>
                  Submitted: {formatDateTime(sub.submitted_at)}
                  {sub.graded_at ? ` · Graded: ${formatDateTime(sub.graded_at)}` : ''}
                </div>

                {sub.feedback && (
                  <div className="small" style={{ marginTop: 8, padding: 10, borderRadius: 8, background: 'var(--color-surface-subtle, #f8fafc)' }}>
                    <strong>Feedback:</strong> {sub.feedback}
                  </div>
                )}

                {sub.ai_suggested_grade !== null && sub.ai_suggested_grade !== undefined && (
                  <div className="xs muted" style={{ marginTop: 6 }}>
                    AI suggested grade: <strong>{sub.ai_suggested_grade} / {sub.max_grade}</strong>
                    {sub.ai_feedback ? ` — ${sub.ai_feedback}` : ''}
                  </div>
                )}
              </Card>
            ))}
          </div>
        ) : (
          <p className="small muted mb-0">No submissions yet.</p>
        )}
      </Card>

      <Card style={{ padding: 18 }}>
        <h3 style={{ margin: '0 0 14px' }}>Payments ({student.payments?.length || 0})</h3>
        {student.payments?.length ? (
          <div style={{ display: 'grid', gap: 8 }}>
            {student.payments.map((pay) => (
              <div key={pay.id} className="row between small" style={{ padding: '8px 0', borderBottom: '1px solid var(--color-border, #e5e7eb)' }}>
                <div>
                  <div className="strong">{pay.course_title}</div>
                  <div className="xs muted">{pay.transaction_id || `#${pay.id}`} · {formatDate(pay.paid_at || pay.created_at)}</div>
                </div>
                <div className="row" style={{ gap: 10 }}>
                  <span className="strong">{formatMoney(pay.amount, pay.currency)}</span>
                  <StatusBadge status={pay.status} label={pay.status} />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="small muted mb-0">No payments recorded.</p>
        )}
      </Card>
    </div>
  );
}