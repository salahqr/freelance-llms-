import { useCallback, useEffect, useState } from 'react';
import { Users, UserCheck, UserX, UserPlus, Search, RotateCcw } from 'lucide-react';
import AdminPageHeader from '../../components/admin/layout/AdminPageHeader';
import {
  Avatar,
  Button,
  Card,
  DataTable,
  DateRangeFilter,
  DetailsDrawer,
  ErrorState,
  FilterDropdown,
  Skeleton,
  StatCard,
  StatusBadge,
  useToast,
} from '../../components/common';
import { ADMIN_PAGES } from '../../config/adminNavigation';
import { studentsService } from '../../services/admin/studentsService';

const STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];

const SORT_OPTIONS = [
  { value: 'created_at:desc', label: 'Newest first' },
  { value: 'created_at:asc', label: 'Oldest first' },
  { value: 'name:asc', label: 'Name (A–Z)' },
  { value: 'name:desc', label: 'Name (Z–A)' },
  { value: 'enrolled_courses_count:desc', label: 'Most courses' },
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

export default function Students() {
  const page = ADMIN_PAGES.students;
  const toast = useToast?.();

  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1, per_page: 15, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState({
    search: '',
    status: '',
    date_from: '',
    date_to: '',
    sort: 'created_at:desc',
    page: 1,
    per_page: 15,
  });

  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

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
      const res = await studentsService.list({
        search: filters.search,
        status: filters.status,
        date_from: filters.date_from,
        date_to: filters.date_to,
        sort_by,
        sort_dir,
        page: filters.page,
        per_page: filters.per_page,
      });
      setRows(res?.data || []);
      setSummary(res?.summary || null);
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

  const openDetail = async (row) => {
    setSelectedId(row.id);
    setDetail(null);
    setDetailLoading(true);
    try {
      const data = await studentsService.get(row.id);
      setDetail(data);
    } catch (err) {
      toast?.error?.(err?.message || 'Failed to load student details.');
      setSelectedId(null);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleToggleStatus = async (student) => {
    const nextStatus = !student.is_active;
    setUpdatingStatus(true);
    try {
      await studentsService.updateStatus(student.id, { is_active: nextStatus });
      toast?.success?.(nextStatus ? 'Student activated.' : 'Student deactivated.');
      setRows((prev) => prev.map((r) => (r.id === student.id ? { ...r, is_active: nextStatus } : r)));
      setDetail((prev) => (prev && prev.id === student.id ? { ...prev, is_active: nextStatus } : prev));
      fetchStudents();
    } catch (err) {
      toast?.error?.(err?.message || 'Failed to update student status.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const resetFilters = () => {
    setSearchInput('');
    setFilters({
      search: '',
      status: '',
      date_from: '',
      date_to: '',
      sort: 'created_at:desc',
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
      key: 'is_active',
      label: 'Status',
      render: (row) => (
        <StatusBadge status={row.is_active ? 'active' : 'inactive'} label={row.is_active ? 'Active' : 'Inactive'} />
      ),
    },
    {
      key: 'enrolled_courses_count',
      label: 'Courses',
      align: 'center',
      render: (row) => row.enrolled_courses_count ?? 0,
    },
    {
      key: 'average_grade',
      label: 'Avg. Grade',
      align: 'center',
      render: (row) => formatGrade(row.average_grade),
    },
    {
      key: 'created_at',
      label: 'Joined',
      render: (row) => formatDate(row.created_at),
    },
  ];

  return (
    <>
      <AdminPageHeader title={page.label} description={page.description} />

      <div className="stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 16, marginBottom: 20 }}>
        <StatCard icon={Users} label="Total Students" value={summary?.total_students ?? summary?.total ?? 0} loading={loading && !summary} />
        <StatCard icon={UserCheck} label="Active Students" value={summary?.active_students ?? summary?.active ?? 0} tone="success" loading={loading && !summary} />
        <StatCard icon={UserX} label="Inactive Students" value={summary?.inactive_students ?? summary?.inactive ?? 0} tone="danger" loading={loading && !summary} />
        <StatCard icon={UserPlus} label="New (30 days)" value={summary?.new_students ?? summary?.new_last_30_days ?? 0} tone="info" loading={loading && !summary} />
      </div>

      <Card style={{ padding: 16, marginBottom: 16 }}>
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div className="filter-control" style={{ flex: '1 1 240px' }}>
            <label htmlFor="student-search" className="filter-label">Search</label>
            <div className="filter-select-wrap">
              <Search size={15} className="filter-icon" aria-hidden="true" />
              <input
                id="student-search"
                type="text"
                className="filter-select has-icon"
                placeholder="Name or email..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </div>
          </div>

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

          <DateRangeFilter
            label="Joined date"
            from={filters.date_from}
            to={filters.date_to}
            onChange={({ from, to }) => setFilters((prev) => ({ ...prev, date_from: from, date_to: to, page: 1 }))}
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
            onRowClick={openDetail}
            emptyTitle="No students found"
            emptyMessage="Try adjusting your search or filter criteria."
          />

          {meta.last_page > 1 && (
            <div className="row between" style={{ marginTop: 16 }}>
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

      <DetailsDrawer
        open={Boolean(selectedId)}
        onClose={() => setSelectedId(null)}
        title={detail?.name || 'Student Details'}
        subtitle={detail?.email}
        footer={
          detail && (
            <div className="row between" style={{ width: '100%' }}>
              <StatusBadge status={detail.is_active ? 'active' : 'inactive'} label={detail.is_active ? 'Active' : 'Inactive'} />
              <Button
                variant={detail.is_active ? 'danger' : 'primary'}
                size="sm"
                disabled={updatingStatus}
                onClick={() => handleToggleStatus(detail)}
              >
                {updatingStatus ? 'Saving...' : detail.is_active ? 'Deactivate Student' : 'Activate Student'}
              </Button>
            </div>
          )
        }
      >
        {detailLoading ? (
          <div style={{ display: 'grid', gap: 12 }}>
            <Skeleton height={48} />
            <Skeleton height={80} />
            <Skeleton height={120} />
          </div>
        ) : detail ? (
          <div style={{ display: 'grid', gap: 20 }}>
            <div className="row" style={{ gap: 12 }}>
              <Avatar src={detail.avatar} name={detail.name} size={52} />
              <div>
                <div className="strong">{detail.name}</div>
                <div className="small muted">{detail.email}</div>
                <div className="xs muted">Joined {formatDate(detail.created_at)}</div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
              <Card style={{ padding: 12 }}>
                <div className="xs muted">Enrolled</div>
                <div className="strong">{detail.stats?.enrolled_courses_count ?? 0}</div>
              </Card>
              <Card style={{ padding: 12 }}>
                <div className="xs muted">Completed</div>
                <div className="strong">{detail.stats?.completed_courses_count ?? 0}</div>
              </Card>
              <Card style={{ padding: 12 }}>
                <div className="xs muted">Avg. Grade</div>
                <div className="strong">{formatGrade(detail.stats?.average_grade)}</div>
              </Card>
            </div>

            <div>
              <h4 style={{ marginBottom: 8 }}>Enrollments ({detail.enrollments?.length || 0})</h4>
              {detail.enrollments?.length ? (
                <div style={{ display: 'grid', gap: 8 }}>
                  {detail.enrollments.map((item) => (
                    <Card key={item.id} style={{ padding: 12 }}>
                      <div className="row between">
                        <span className="strong small">{item.course_title || item.course?.title || `Course #${item.course_id}`}</span>
                        <StatusBadge status={item.status} label={item.status} />
                      </div>
                      <div className="xs muted">Enrolled: {formatDate(item.enrolled_at)}</div>
                    </Card>
                  ))}
                </div>
              ) : (
                <p className="small muted">No enrollments yet.</p>
              )}
            </div>

            <div>
              <h4 style={{ marginBottom: 8 }}>Payments ({detail.payments?.length || 0})</h4>
              {detail.payments?.length ? (
                <div style={{ display: 'grid', gap: 8 }}>
                  {detail.payments.map((pay) => (
                    <Card key={pay.id} style={{ padding: 12 }}>
                      <div className="row between">
                        <span className="strong small">{pay.amount} {pay.currency}</span>
                        <StatusBadge status={pay.status} label={pay.status} />
                      </div>
                      <div className="xs muted">{pay.transaction_id} · {formatDate(pay.paid_at || pay.created_at)}</div>
                    </Card>
                  ))}
                </div>
              ) : (
                <p className="small muted">No payments recorded.</p>
              )}
            </div>
          </div>
        ) : null}
      </DetailsDrawer>
    </>
  );
} 