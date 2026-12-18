import { useCallback, useEffect, useMemo, useState } from 'react';
import { Award, CheckCircle2, Clock, FileCheck2, RotateCcw, Search, Trophy, X } from 'lucide-react';
import {
  Avatar,
  Button,
  Card,
  DataTable,
  ErrorState,
  FilterDropdown,
  Skeleton,
  StatCard,
  StatusBadge,
} from '../../components/common';
import { studentResultsService } from '../../services/student/resultsService';

const TYPE_OPTIONS = [
  { value: 'quiz', label: 'Quiz' },
  { value: 'assignment', label: 'Assignment' },
];

const STATUS_OPTIONS = [
  { value: 'graded', label: 'Graded' },
  { value: 'returned', label: 'Returned' },
  { value: 'submitted', label: 'Pending Review' },
];

const SORT_OPTIONS = [
  { value: 'graded_at:desc', label: 'Recently graded' },
  { value: 'submitted_at:desc', label: 'Recently submitted' },
  { value: 'grade_percent:desc', label: 'Highest grade' },
  { value: 'grade_percent:asc', label: 'Lowest grade' },
  { value: 'title:asc', label: 'Title (A–Z)' },
];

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

const formatPercent = (value) => {
  if (value === null || value === undefined) return '—';
  return `${Number(value).toFixed(1)}%`;
};

const formatScore = (grade, maxGrade, percent) => {
  if (grade === null || grade === undefined) return 'Pending';
  return `${grade} / ${maxGrade} (${formatPercent(percent)})`;
};

export default function Results() {
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [courses, setCourses] = useState([]);
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1, per_page: 15, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState(null);

  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState({
    search: '',
    course_id: '',
    type: '',
    status: '',
    sort: 'graded_at:desc',
    page: 1,
    per_page: 15,
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((prev) => (prev.search === searchInput ? prev : { ...prev, search: searchInput, page: 1 }));
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchResults = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [sort_by, sort_dir] = filters.sort.split(':');
      const res = await studentResultsService.list({
        search: filters.search,
        course_id: filters.course_id,
        type: filters.type,
        status: filters.status,
        sort_by,
        sort_dir,
        page: filters.page,
        per_page: filters.per_page,
      });
      setRows(res?.data || []);
      setSummary(res?.summary || null);
      const courseList = res?.courses || res?.summary?.courses;
      if (Array.isArray(courseList)) setCourses(courseList);
      if (res?.meta) setMeta(res.meta);
    } catch (err) {
      setError(err?.message || 'Failed to load results.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchResults();
  }, [fetchResults]);

  const openDetail = useCallback(async (submissionId) => {
    setSelectedId(submissionId);
    setDetail(null);
    setDetailError(null);
    setDetailLoading(true);
    try {
      const res = await studentResultsService.get(submissionId);
      setDetail(res);
    } catch (err) {
      setDetailError(err?.message || 'Failed to load submission details.');
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const closeDetail = () => {
    setSelectedId(null);
    setDetail(null);
    setDetailError(null);
  };

  const courseOptions = useMemo(
    () => courses.map((c) => ({ value: String(c.id), label: c.title })),
    [courses],
  );

  const resetFilters = () => {
    setSearchInput('');
    setFilters({
      search: '',
      course_id: '',
      type: '',
      status: '',
      sort: 'graded_at:desc',
      page: 1,
      per_page: 15,
    });
  };

  const columns = [
    {
      key: 'assessment_title',
      label: 'Assessment',
      render: (row) => (
        <div>
          <div className="strong small">{row.assessment_title}</div>
          <div className="xs muted">
            {row.course_title} · {row.lesson_title}
          </div>
        </div>
      ),
    },
    {
      key: 'assessment_type',
      label: 'Type',
      render: (row) => (
        <StatusBadge
          status={row.assessment_type === 'quiz' ? 'info' : 'active'}
          label={row.assessment_type === 'quiz' ? 'Quiz' : 'Assignment'}
        />
      ),
    },
    {
      key: 'grade',
      label: 'Grade',
      align: 'center',
      render: (row) => (
        <div>
          <div className="strong small">{formatScore(row.grade, row.max_grade, row.grade_percent)}</div>
          {row.passed !== null && row.passed !== undefined && (
            <div className="xs" style={{ color: row.passed ? 'var(--color-success, #16a34a)' : 'var(--color-danger, #dc2626)' }}>
              {row.passed ? 'Passed' : `Below pass (${row.passing_score}%)`}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <StatusBadge status={row.status} label={row.status === 'submitted' ? 'Pending Review' : row.status} />,
    },
    {
      key: 'feedback',
      label: 'Instructor Feedback',
      render: (row) =>
        row.feedback ? (
          <span className="small" style={{ display: 'block', maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {row.feedback}
          </span>
        ) : (
          <span className="xs muted">{row.status === 'submitted' ? 'Awaiting grading' : 'No notes'}</span>
        ),
    },
    {
      key: 'graded_at',
      label: 'Date',
      render: (row) => (
        <div className="xs muted">
          {row.graded_at ? `Graded ${formatDate(row.graded_at)}` : `Submitted ${formatDate(row.submitted_at)}`}
        </div>
      ),
    },
  ];

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div>
        <h1 style={{ margin: 0, fontSize: 24 }}>Results & Feedback</h1>
        <p className="muted small" style={{ margin: '4px 0 0' }}>
          Review your approved grades, average scores, and instructor feedback across all courses.
        </p>
      </div>

      <div className="stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 16 }}>
        <StatCard
          icon={Award}
          label="Average Grade"
          value={formatPercent(summary?.average_grade)}
          tone="info"
          hint={`${summary?.graded_count ?? 0} graded submissions`}
          loading={loading && !summary}
        />
        <StatCard
          icon={Trophy}
          label="Highest Grade"
          value={formatPercent(summary?.highest_grade)}
          tone="success"
          hint={`${summary?.passed_count ?? 0} passed`}
          loading={loading && !summary}
        />
        <StatCard
          icon={FileCheck2}
          label="Total Submissions"
          value={summary?.total_submissions ?? 0}
          loading={loading && !summary}
        />
        <StatCard
          icon={Clock}
          label="Pending Review"
          value={summary?.pending_count ?? 0}
          tone={summary?.pending_count > 0 ? 'warning' : undefined}
          hint="Waiting for instructor approval"
          loading={loading && !summary}
        />
      </div>

      <Card style={{ padding: 16 }}>
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div className="filter-control" style={{ flex: '1 1 220px' }}>
            <label htmlFor="student-results-search" className="filter-label">Search</label>
            <div className="filter-select-wrap">
              <Search size={15} className="filter-icon" aria-hidden="true" />
              <input
                id="student-results-search"
                type="text"
                className="filter-select has-icon"
                placeholder="Assessment, course, or lesson..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </div>
          </div>

          <FilterDropdown
            label="Course"
            value={filters.course_id}
            onChange={(value) => setFilters((prev) => ({ ...prev, course_id: value, page: 1 }))}
            options={courseOptions}
            allLabel="All courses"
          />

          <FilterDropdown
            label="Type"
            value={filters.type}
            onChange={(value) => setFilters((prev) => ({ ...prev, type: value, page: 1 }))}
            options={TYPE_OPTIONS}
            allLabel="All types"
          />

          <FilterDropdown
            label="Status"
            value={filters.status}
            onChange={(value) => setFilters((prev) => ({ ...prev, status: value, page: 1 }))}
            options={STATUS_OPTIONS}
          />

          <FilterDropdown
            label="Sort by"
            value={filters.sort}
            allLabel={null}
            onChange={(value) => setFilters((prev) => ({ ...prev, sort: value, page: 1 }))}
            options={SORT_OPTIONS}
          />

          <Button variant="ghost" size="sm" onClick={resetFilters}>
            <RotateCcw size={14} /> Reset
          </Button>
        </div>
      </Card>

      {error ? (
        <ErrorState message={error} onRetry={fetchResults} />
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={rows}
            loading={loading}
            onRowClick={(row) => openDetail(row.id)}
            emptyTitle="No results yet"
            emptyMessage="Submit quizzes or assignments to view your grades and instructor feedback here."
          />

          {meta.last_page > 1 && (
            <div className="row between">
              <span className="small muted">
                Page {meta.current_page} of {meta.last_page} ({meta.total} total)
              </span>
              <div className="row" style={{ gap: 8 }}>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={meta.current_page <= 1 || loading}
                  onClick={() => setFilters((prev) => ({ ...prev, page: prev.page - 1 }))}
                >
                  Previous
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={meta.current_page >= meta.last_page || loading}
                  onClick={() => setFilters((prev) => ({ ...prev, page: prev.page + 1 }))}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {selectedId !== null && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={closeDetail}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.45)',
            display: 'flex',
            justifyContent: 'flex-end',
            zIndex: 1000,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: 'min(520px, 100vw)',
              height: '100%',
              background: 'var(--color-surface, #fff)',
              padding: 22,
              overflowY: 'auto',
              boxShadow: '-8px 0 30px rgba(15, 23, 42, 0.16)',
              display: 'grid',
              gap: 16,
              alignContent: 'start',
            }}
          >
            <div className="row between">
              <h2 style={{ margin: 0, fontSize: 18 }}>Result Details</h2>
              <Button variant="ghost" size="sm" onClick={closeDetail} aria-label="Close">
                <X size={18} />
              </Button>
            </div>

            {detailLoading ? (
              <div style={{ display: 'grid', gap: 12 }}>
                <Skeleton height={60} />
                <Skeleton height={110} />
                <Skeleton height={120} />
              </div>
            ) : detailError ? (
              <ErrorState message={detailError} onRetry={() => openDetail(selectedId)} />
            ) : detail ? (
              <>
                <Card style={{ padding: 14 }}>
                  <div className="row between" style={{ gap: 10, flexWrap: 'wrap' }}>
                    <div>
                      <div className="strong">{detail.assessment_title}</div>
                      <div className="xs muted" style={{ marginTop: 2 }}>
                        {detail.course_title} · {detail.lesson_title}
                      </div>
                    </div>
                    <StatusBadge
                      status={detail.status}
                      label={detail.status === 'submitted' ? 'Pending Review' : detail.status}
                    />
                  </div>
                  {detail.assessment_description && (
                    <p className="xs muted" style={{ margin: '10px 0 0' }}>{detail.assessment_description}</p>
                  )}
                </Card>

                <Card style={{ padding: 16 }}>
                  <div className="xs muted">Approved Grade</div>
                  <div className="row between" style={{ marginTop: 6, flexWrap: 'wrap', gap: 8 }}>
                    <div className="strong" style={{ fontSize: 22 }}>
                      {formatScore(detail.grade, detail.max_grade, detail.grade_percent)}
                    </div>
                    {detail.passed !== null && detail.passed !== undefined && (
                      <span
                        className="row small strong"
                        style={{
                          gap: 6,
                          color: detail.passed ? 'var(--color-success, #16a34a)' : 'var(--color-danger, #dc2626)',
                        }}
                      >
                        <CheckCircle2 size={16} />
                        {detail.passed ? 'Passed' : `Pass threshold: ${detail.passing_score}%`}
                      </span>
                    )}
                  </div>
                  <div className="xs muted" style={{ marginTop: 8 }}>
                    Submitted: {formatDateTime(detail.submitted_at)}
                    {detail.graded_at ? ` · Graded: ${formatDateTime(detail.graded_at)}` : ''}
                  </div>
                </Card>

                <Card style={{ padding: 16 }}>
                  <div className="row" style={{ gap: 10, marginBottom: 10 }}>
                    <Avatar src={detail.teacher?.avatar} name={detail.teacher?.name || 'Instructor'} size={32} />
                    <div>
                      <div className="strong small">Instructor Feedback</div>
                      <div className="xs muted">{detail.teacher?.name}</div>
                    </div>
                  </div>
                  {detail.feedback ? (
                    <p className="small" style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{detail.feedback}</p>
                  ) : (
                    <p className="xs muted" style={{ margin: 0 }}>
                      {detail.status === 'submitted'
                        ? 'Your submission is waiting for your instructor to review and approve.'
                        : 'No written feedback was added for this submission.'}
                    </p>
                  )}
                </Card>

                {(detail.content || detail.file_path) && (
                  <Card style={{ padding: 16 }}>
                    <div className="strong small" style={{ marginBottom: 8 }}>Your Submission</div>
                    {detail.content && (
                      <p className="small" style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{detail.content}</p>
                    )}
                    {detail.file_path && (
                      <div className="xs" style={{ marginTop: 8 }}>
                        <a href={detail.file_path} target="_blank" rel="noreferrer" style={{ color: 'var(--color-primary-text)' }}>
                          View attached file →
                        </a>
                      </div>
                    )}
                  </Card>
                )}
              </>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}