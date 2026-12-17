import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, BookOpen, CheckCircle2, TrendingUp, Search, RotateCcw } from 'lucide-react';
import {
  Avatar,
  Button,
  Card,
  DataTable,
  ErrorState,
  FilterDropdown,
  StatCard,
  StatusBadge,
} from '../../components/common';
import { instructorStudentsService } from '../../services/instructor/studentsService';

const STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

const SORT_OPTIONS = [
  { value: 'enrolled_at:desc', label: 'Recently enrolled' },
  { value: 'enrolled_at:asc', label: 'Oldest enrolled' },
  { value: 'name:asc', label: 'Name (A–Z)' },
  { value: 'name:desc', label: 'Name (Z–A)' },
  { value: 'progress:desc', label: 'Highest progress' },
  { value: 'average_grade:desc', label: 'Highest grade' },
];

const formatDate = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString();
};

const formatGrade = (value) => {
  if (value === null || value === undefined) return '—';
  return `${Number(value).toFixed(1)}%`;
};

function MiniProgress({ value = 0 }) {
  const pct = Math.max(0, Math.min(100, Number(value) || 0));
  return (
    <div style={{ minWidth: 110 }}>
      <div className="row between xs" style={{ marginBottom: 4 }}>
        <span className="strong">{pct.toFixed(0)}%</span>
      </div>
      <div style={{ height: 6, borderRadius: 999, background: 'var(--color-border, #e5e7eb)', overflow: 'hidden' }}>
        <div
          style={{
            width: `${pct}%`,
            height: '100%',
            borderRadius: 999,
            background: pct >= 100 ? 'var(--color-success, #16a34a)' : 'var(--color-primary, #4f46e5)',
          }}
        />
      </div>
    </div>
  );
}

export default function MyStudents() {
  const navigate = useNavigate();

  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [courses, setCourses] = useState([]);
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1, per_page: 15, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState({
    search: '',
    course_id: '',
    status: '',
    sort: 'enrolled_at:desc',
    page: 1,
    per_page: 15,
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((prev) => (prev.search === searchInput ? prev : { ...prev, search: searchInput, page: 1 }));
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [sort_by, sort_dir] = filters.sort.split(':');
      const res = await instructorStudentsService.list({
        search: filters.search,
        course_id: filters.course_id,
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
      setError(err?.message || 'Failed to load students.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  const courseOptions = useMemo(
    () => courses.map((c) => ({ value: String(c.id), label: c.title })),
    [courses],
  );

  const resetFilters = () => {
    setSearchInput('');
    setFilters({
      search: '',
      course_id: '',
      status: '',
      sort: 'enrolled_at:desc',
      page: 1,
      per_page: 15,
    });
  };

  const columns = [
    {
      key: 'name',
      label: 'Student',
      render: (row) => (
        <div className="row" style={{ gap: 10 }}>
          <Avatar src={row.avatar} name={row.name} size={34} />
          <div>
            <div className="strong">{row.name}</div>
            <div className="xs muted">{row.email}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'courses',
      label: 'Courses',
      render: (row) => (
        <div>
          <div className="strong small">{row.enrolled_courses_count ?? 0} enrolled</div>
          {row.courses?.length > 0 && (
            <div className="xs muted">
              {row.courses.slice(0, 2).map((c) => c.course_title).join(', ')}
              {row.courses.length > 2 ? ` +${row.courses.length - 2}` : ''}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'progress_percent',
      label: 'Progress',
      render: (row) => (
        <div>
          <MiniProgress value={row.progress_percent} />
          <div className="xs muted" style={{ marginTop: 2 }}>
            {row.completed_lessons_count ?? 0}/{row.total_lessons_count ?? 0} lessons
          </div>
        </div>
      ),
    },
    {
      key: 'average_grade',
      label: 'Avg. Grade',
      align: 'center',
      render: (row) => <span className="strong">{formatGrade(row.average_grade)}</span>,
    },
    {
      key: 'submissions_count',
      label: 'Submissions',
      align: 'center',
      render: (row) => (
        <span className="small">
          {row.graded_submissions_count ?? 0}/{row.submissions_count ?? 0} graded
        </span>
      ),
    },
    {
      key: 'last_enrolled_at',
      label: 'Enrolled',
      render: (row) => formatDate(row.last_enrolled_at),
    },
    {
      key: 'is_active',
      label: 'Account',
      render: (row) => (
        <StatusBadge status={row.is_active ? 'active' : 'inactive'} label={row.is_active ? 'Active' : 'Inactive'} />
      ),
    },
  ];

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div>
        <h1 style={{ margin: 0, fontSize: 24 }}>My Students</h1>
        <p className="muted small" style={{ margin: '4px 0 0' }}>
          Track students enrolled across your courses, their progress, and grades.
        </p>
      </div>

      <div className="stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 16 }}>
        <StatCard icon={Users} label="Total Students" value={summary?.total_students ?? 0} loading={loading && !summary} />
        <StatCard icon={BookOpen} label="Active Enrollments" value={summary?.active_enrollments ?? 0} tone="info" loading={loading && !summary} />
        <StatCard icon={CheckCircle2} label="Completed" value={summary?.completed_enrollments ?? 0} tone="success" loading={loading && !summary} />
        <StatCard
          icon={TrendingUp}
          label="Avg. Progress"
          value={summary ? `${Number(summary.average_progress ?? 0).toFixed(1)}%` : '0%'}
          loading={loading && !summary}
        />
      </div>

      <Card style={{ padding: 16 }}>
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div className="filter-control" style={{ flex: '1 1 240px' }}>
            <label htmlFor="instructor-student-search" className="filter-label">Search</label>
            <div className="filter-select-wrap">
              <Search size={15} className="filter-icon" aria-hidden="true" />
              <input
                id="instructor-student-search"
                type="text"
                className="filter-select has-icon"
                placeholder="Student name or email..."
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
            label="Enrollment status"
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
        <ErrorState message={error} onRetry={fetchStudents} />
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={rows}
            loading={loading}
            onRowClick={(row) => navigate(`/instructor/students/${row.id}`)}
            emptyTitle="No students found"
            emptyMessage="No students match your current filters."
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
    </div>
  );
}