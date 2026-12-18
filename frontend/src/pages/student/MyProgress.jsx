import { useCallback, useEffect, useMemo, useState } from 'react';
import { Award, BookOpen, CheckCircle2, Circle, Clock, RotateCcw, TrendingUp } from 'lucide-react';
import {
  Button,
  Card,
  DateRangeFilter,
  ErrorState,
  FilterDropdown,
  Skeleton,
  StatCard,
  StatusBadge,
} from '../../components/common';
import { BarsChart, DonutChart, TrendChart } from '../../components/common/Charts';
import { studentProgressService } from '../../services/student/progressService';

const SUBMISSION_STATUS_META = [
  { key: 'graded', name: 'Graded', color: '#10B981' },
  { key: 'returned', name: 'Returned', color: '#EC4899' },
  { key: 'submitted', name: 'Pending Review', color: '#F59E0B' },
  { key: 'in_progress', name: 'In Progress', color: '#0097A7' },
];

const formatDate = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString();
};

const formatPercent = (value) => {
  if (value === null || value === undefined) return '—';
  return `${Number(value).toFixed(1)}%`;
};

const formatDuration = (seconds) => {
  const s = Number(seconds) || 0;
  if (s < 60) return `${s}s`;
  const mins = Math.floor(s / 60);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ${mins % 60}m`;
};

export default function MyProgress() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedCourseId, setExpandedCourseId] = useState(null);

  const [filters, setFilters] = useState({
    course_id: '',
    date_from: '',
    date_to: '',
  });

  const fetchProgress = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await studentProgressService.get(filters);
      setData(res);
      if (res?.course_progress?.length && expandedCourseId === null) {
        setExpandedCourseId(res.course_progress[0].course_id);
      }
    } catch (err) {
      setError(err?.message || 'Failed to load learning progress.');
    } finally {
      setLoading(false);
    }
  }, [filters, expandedCourseId]);

  useEffect(() => {
    fetchProgress();
  }, [fetchProgress]);

  const overview = data?.overview || {};
  const courses = data?.courses || [];
  const monthlyActivity = data?.monthly_activity || [];
  const gradeTrend = data?.grade_trend || [];
  const submissionBreakdown = data?.submission_breakdown || {};
  const courseProgress = data?.course_progress || [];

  const courseOptions = useMemo(
    () => courses.map((c) => ({ value: String(c.id), label: c.title })),
    [courses],
  );

  const courseBarData = useMemo(
    () =>
      courseProgress.map((c) => ({
        title: String(c.course_title || `Course #${c.course_id}`),
        progress_percent: Number(c.progress_percent) || 0,
        average_grade: c.average_grade !== null && c.average_grade !== undefined ? Number(c.average_grade) : 0,
      })),
    [courseProgress],
  );

  const submissionDonutData = useMemo(
    () =>
      SUBMISSION_STATUS_META.map((item) => ({
        name: item.name,
        value: Number(submissionBreakdown[item.key]) || 0,
        color: item.color,
      })).filter((item) => item.value > 0),
    [submissionBreakdown],
  );

  const totalSubmissions = useMemo(
    () => SUBMISSION_STATUS_META.reduce((acc, item) => acc + (Number(submissionBreakdown[item.key]) || 0), 0),
    [submissionBreakdown],
  );

  const resetFilters = () => {
    setFilters({ course_id: '', date_from: '', date_to: '' });
  };

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <div>
        <h1 style={{ margin: 0, fontSize: 24 }}>My Progress</h1>
        <p className="muted small" style={{ margin: '4px 0 0' }}>
          Track your completed lessons, course milestones, watch time, and performance trends.
        </p>
      </div>

      <Card style={{ padding: 16 }}>
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <FilterDropdown
            label="Course"
            value={filters.course_id}
            onChange={(value) => setFilters((prev) => ({ ...prev, course_id: value }))}
            options={courseOptions}
            allLabel="All courses"
          />

          <DateRangeFilter
            label="Date range"
            from={filters.date_from}
            to={filters.date_to}
            onChange={({ from, to }) => setFilters((prev) => ({ ...prev, date_from: from, date_to: to }))}
          />

          <Button variant="ghost" size="sm" onClick={resetFilters}>
            <RotateCcw size={14} /> Reset
          </Button>
        </div>
      </Card>

      {error ? (
        <ErrorState message={error} onRetry={fetchProgress} />
      ) : (
        <>
          <div className="stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 16 }}>
            <StatCard
              icon={TrendingUp}
              label="Overall Progress"
              value={formatPercent(overview.overall_progress_percent ?? 0)}
              tone="success"
              hint={`${overview.completed_lessons_count ?? 0}/${overview.total_lessons_count ?? 0} lessons completed`}
              loading={loading && !data}
            />
            <StatCard
              icon={BookOpen}
              label="Courses"
              value={`${overview.completed_courses_count ?? 0} / ${overview.enrolled_courses_count ?? 0}`}
              hint={`${overview.active_courses_count ?? 0} in progress`}
              loading={loading && !data}
            />
            <StatCard
              icon={Award}
              label="Average Grade"
              value={formatPercent(overview.average_grade)}
              tone="info"
              hint={`${overview.graded_assessments_count ?? 0}/${overview.total_assessments_count ?? 0} assessments graded`}
              loading={loading && !data}
            />
            <StatCard
              icon={Clock}
              label="Total Watch Time"
              value={formatDuration(overview.total_watched_seconds ?? 0)}
              loading={loading && !data}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 16 }}>
            <Card style={{ padding: 18 }}>
              <h3 style={{ margin: '0 0 4px', fontSize: 16 }}>Monthly Learning Activity</h3>
              <p className="xs muted" style={{ margin: '0 0 14px' }}>Lessons completed vs. assessments submitted per month</p>
              {loading && !data ? (
                <Skeleton height={240} />
              ) : monthlyActivity.length > 0 ? (
                <TrendChart
                  data={monthlyActivity}
                  xKey="label"
                  series={[
                    { key: 'completed_lessons', label: 'Completed Lessons', color: '#00C2D1' },
                    { key: 'submissions_count', label: 'Submissions', color: '#10B981' },
                  ]}
                  height={250}
                />
              ) : (
                <p className="small muted" style={{ padding: '40px 0', textAlign: 'center' }}>
                  No learning activity recorded in this period.
                </p>
              )}
            </Card>

            <Card style={{ padding: 18 }}>
              <h3 style={{ margin: '0 0 4px', fontSize: 16 }}>Grade Trend (%)</h3>
              <p className="xs muted" style={{ margin: '0 0 14px' }}>Your approved assessment scores over time</p>
              {loading && !data ? (
                <Skeleton height={240} />
              ) : gradeTrend.length > 0 ? (
                <TrendChart
                  data={gradeTrend}
                  xKey="label"
                  series={[{ key: 'grade_percent', label: 'Grade %', color: '#10B981' }]}
                  height={250}
                  yFormatter={(v) => `${v}%`}
                  formatter={(value, name, item) => [
                    `${Number(value).toFixed(1)}%`,
                    item?.payload?.assessment_title || name,
                  ]}
                />
              ) : (
                <p className="small muted" style={{ padding: '40px 0', textAlign: 'center' }}>
                  No graded assessments yet.
                </p>
              )}
            </Card>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 16 }}>
            <Card style={{ padding: 18 }}>
              <h3 style={{ margin: '0 0 4px', fontSize: 16 }}>Progress & Grades by Course (%)</h3>
              <p className="xs muted" style={{ margin: '0 0 14px' }}>Completion percentage and average grade across your courses</p>
              {loading && !data ? (
                <Skeleton height={240} />
              ) : courseBarData.length > 0 ? (
                <BarsChart
                  data={courseBarData}
                  xKey="title"
                  layout="vertical"
                  height={Math.max(240, courseBarData.length * 48)}
                  series={[
                    { key: 'progress_percent', label: 'Progress %', color: '#00C2D1' },
                    { key: 'average_grade', label: 'Avg. Grade %', color: '#10B981' },
                  ]}
                  formatter={(value, name) => [`${Number(value).toFixed(1)}%`, name]}
                />
              ) : (
                <p className="small muted" style={{ padding: '40px 0', textAlign: 'center' }}>
                  Enroll in a course to track progress.
                </p>
              )}
            </Card>

            <Card style={{ padding: 18 }}>
              <h3 style={{ margin: '0 0 4px', fontSize: 16 }}>Assessment Status Breakdown</h3>
              <p className="xs muted" style={{ margin: '0 0 14px' }}>Overview of your quiz and assignment submissions</p>
              {loading && !data ? (
                <Skeleton height={220} />
              ) : submissionDonutData.length > 0 ? (
                <>
                  <DonutChart
                    data={submissionDonutData}
                    height={210}
                    centerLabel={
                      <div>
                        <div className="strong" style={{ fontSize: 22 }}>{totalSubmissions}</div>
                        <div className="xs muted">Submissions</div>
                      </div>
                    }
                  />
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 12 }}>
                    {SUBMISSION_STATUS_META.map((item) => (
                      <div
                        key={item.key}
                        className="row between xs"
                        style={{ padding: '4px 8px', borderRadius: 8, background: 'var(--color-surface-subtle, #f8fafc)' }}
                      >
                        <span className="row" style={{ gap: 6 }}>
                          <span style={{ width: 8, height: 8, borderRadius: '50%', background: item.color, display: 'inline-block' }} />
                          {item.name}
                        </span>
                        <strong>{submissionBreakdown[item.key] ?? 0}</strong>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <p className="small muted" style={{ padding: '40px 0', textAlign: 'center' }}>
                  No submissions in this period.
                </p>
              )}
            </Card>
          </div>

          <Card style={{ padding: 18 }}>
            <h3 style={{ margin: '0 0 14px', fontSize: 16 }}>Courses & Lessons Breakdown ({courseProgress.length})</h3>
            {loading && !data ? (
              <Skeleton height={140} />
            ) : courseProgress.length > 0 ? (
              <div style={{ display: 'grid', gap: 12 }}>
                {courseProgress.map((course) => {
                  const isOpen = expandedCourseId === course.course_id;
                  const pct = Math.max(0, Math.min(100, Number(course.progress_percent) || 0));
                  return (
                    <Card key={course.enrollment_id} style={{ padding: 14 }}>
                      <div
                        className="row between"
                        style={{ cursor: 'pointer', gap: 12, flexWrap: 'wrap' }}
                        onClick={() => setExpandedCourseId(isOpen ? null : course.course_id)}
                      >
                        <div>
                          <div className="strong">{course.course_title}</div>
                          <div className="xs muted" style={{ marginTop: 2 }}>
                            {course.teacher_name} · {course.completed_lessons_count}/{course.total_lessons_count} lessons · Watched {formatDuration(course.watched_seconds)}
                            {course.average_grade !== null && course.average_grade !== undefined
                              ? ` · Avg. grade: ${formatPercent(course.average_grade)}`
                              : ''}
                          </div>
                        </div>
                        <div className="row" style={{ gap: 10 }}>
                          <span className="strong small">{pct.toFixed(0)}%</span>
                          <StatusBadge status={course.status} label={course.status} />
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
                          {course.lessons?.length ? (
                            course.lessons.map((lesson) => (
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
                                      ? `Watched ${formatDuration(lesson.watched_seconds)}`
                                      : 'Not started'}
                                </span>
                              </div>
                            ))
                          ) : (
                            <p className="xs muted mb-0">No published lessons in this course yet.</p>
                          )}
                        </div>
                      )}
                    </Card>
                  );
                })}
              </div>
            ) : (
              <p className="small muted mb-0">You are not enrolled in any courses yet.</p>
            )}
          </Card>
        </>
      )}
    </div>
  );
}