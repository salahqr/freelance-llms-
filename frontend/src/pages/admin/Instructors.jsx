import { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, CircleOff, GraduationCap, Search, Star, Users } from 'lucide-react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import AdminPageHeader from '../../components/admin/layout/AdminPageHeader';
import { Avatar, DataTable, DonutChart, ErrorState, Pagination, RatingStars, StatCard, StatusBadge } from '../../components/common';
import { useDebounce } from '../../hooks';
import { ADMIN_PAGES } from '../../config/adminNavigation';
import { instructorsService } from '../../services/admin/instructorsService';
import { CHART_COLORS } from '../../components/common/constants';
import { formatDate } from '../../utils/format';
import '../../css/admin/instructors.css';

const tabs = [
  { value: '', label: 'All instructors' }, { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' }, { value: 'rejected', label: 'Rejected' },
];
const statusForTab = (value) => ['pending', 'approved', 'rejected'].includes(value) ? value : '';

function InstructorIdentity({ instructor }) {
  return <div className="instructor-identity"><Avatar src={instructor.avatar} name={instructor.name} size={42} /><div className="instructor-identity-copy"><strong>{instructor.name}</strong></div></div>;
}

function StatusChart({ title, data, labels, colors }) {
  const chartData = labels.map((item) => ({ name: item.label, value: Number(data?.[item.key] || 0) }));
  return <section className="card instructor-chart-card"><h3>{title}</h3><div className="instructor-chart-content"><DonutChart data={chartData} height={150} /><ul className="instructor-chart-legend">{labels.map((item, index) => <li key={item.key}><span className="instructor-legend-dot" style={{ backgroundColor: colors[index] }} /><span>{item.label}</span><strong>{chartData[index].value}</strong></li>)}</ul></div></section>;
}

export default function Instructors() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const filterFromUrl = statusForTab(searchParams.get('approval_status') || searchParams.get('status'));
  const [search, setSearch] = useState('');
  const [active, setActive] = useState('');
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState('created_at');
  const [sortDirection, setSortDirection] = useState('desc');
  const [payload, setPayload] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const requestId = useRef(0);
  const controller = useRef(null);
  const debouncedSearch = useDebounce(search, 350);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    controller.current?.abort();
    controller.current = new AbortController();
    setLoading(true);
    setError(null);
    try {
      const result = await instructorsService.list({ page, per_page: 10, search: debouncedSearch, approval_status: filterFromUrl, is_active: active, sort_by: sortBy, sort_direction: sortDirection }, { signal: controller.current.signal });
      if (id === requestId.current) setPayload(result);
    } catch (requestError) {
      if (id === requestId.current) setError(requestError);
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [page, debouncedSearch, filterFromUrl, active, sortBy, sortDirection]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => { if (!cancelled) load(); });
    return () => { cancelled = true; requestId.current += 1; controller.current?.abort(); };
  }, [load]);

  const setTab = (value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set('approval_status', value);
    else next.delete('approval_status');
    next.delete('status');
    setSearchParams(next, { replace: true });
    setPage(1);
  };
  const clearFilters = () => {
    setSearch(''); setActive(''); setPage(1);
    setSearchParams({}, { replace: true });
  };
  const openInstructor = (row) => {
    const returnTo = `${location.pathname}${location.search}`;
    navigate(`/admin/instructors/${row.id}?returnTo=${encodeURIComponent(returnTo)}`, { state: { returnTo } });
  };

  const columns = [
    { key: 'name', label: 'Instructor', width: '27%', render: (row) => <InstructorIdentity instructor={row} /> },
    { key: 'specialization', label: 'Specialization', render: (row) => row.specialization || <span className="muted">Not set</span> },
    { key: 'courses_count', label: 'Courses', align: 'center', render: (row) => <span className="instructor-table-metric"><BookOpen size={15} />{row.courses_count ?? 0}</span> },
    { key: 'students_count', label: 'Students', align: 'center', render: (row) => <span className="instructor-table-metric"><Users size={15} />{row.students_count ?? 0}</span> },
    { key: 'instructor_reviews_received_avg_rating', label: 'Rating', render: (row) => row.instructor_reviews_received_avg_rating == null ? <span className="muted">—</span> : <RatingStars value={row.instructor_reviews_received_avg_rating} count={row.instructor_reviews_received_count} size={13} /> },
    { key: 'created_at', label: 'Joined', render: (row) => formatDate(row.created_at) },
    { key: 'approval_status', label: 'Request', render: (row) => <StatusBadge status={row.approval_status || 'pending'} /> },
    { key: 'is_active', label: 'Account', render: (row) => <StatusBadge status={row.is_active ? 'active' : 'inactive'} label={row.is_active ? 'Active' : 'Inactive'} /> },
    { key: 'actions', label: 'Details', align: 'right', render: (row) => <button type="button" className="btn btn-secondary btn-sm instructor-details-button" onClick={(event) => { event.stopPropagation(); openInstructor(row); }}>View details</button> },
  ];

  const stats = payload?.statistics || {};
  const pagination = payload?.pagination;
  const tableMeta = pagination ? { current_page: pagination.current_page, last_page: pagination.last_page, per_page: pagination.per_page, total: pagination.total, from: pagination.total ? ((pagination.current_page - 1) * pagination.per_page) + 1 : 0, to: Math.min(pagination.current_page * pagination.per_page, pagination.total) } : null;
  const filtered = Boolean(search || filterFromUrl || active);

  return <>
    <AdminPageHeader title={ADMIN_PAGES.instructors.label} description={ADMIN_PAGES.instructors.description} />
    <section className="instructor-stats" aria-label="Instructor totals">
      <StatCard icon={Users} label="All instructors" value={stats.total} loading={loading && !payload} />
      <StatCard icon={GraduationCap} label="Approved requests" value={stats.approved} tone="green" loading={loading && !payload} />
      <StatCard icon={Star} label="Pending requests" value={stats.pending} tone="amber" loading={loading && !payload} />
      <StatCard icon={CircleOff} label="Rejected requests" value={stats.rejected} tone="red" loading={loading && !payload} />
    </section>
    <section className="instructor-charts" aria-label="Instructor status charts">
      <StatusChart title="Request approval status" data={payload?.approval_chart} labels={[{ key: 'approved', label: 'Approved' }, { key: 'pending', label: 'Pending' }, { key: 'rejected', label: 'Rejected' }]} colors={[CHART_COLORS[0], '#F59E0B', '#EF4444']} />
      <StatusChart title="Account activation status" data={payload?.activation_chart} labels={[{ key: 'active', label: 'Active account' }, { key: 'inactive', label: 'Inactive account' }]} colors={[CHART_COLORS[0], '#94A3B8']} />
    </section>
    <section className="card instructor-directory" aria-label="Instructor directory">
      <div className="instructor-directory-head"><div><h3>Instructor directory</h3><p className="muted mb-0">{pagination?.total ?? 0} matching instructors</p></div></div>
      <div className="instructor-toolbar">
        <div className="input-wrap instructor-search"><Search size={17} className="input-icon" /><input className="input" type="search" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search name, email or subject" aria-label="Search instructors" /></div>
        <label className="instructor-sort">Sort by<select className="select" value={`${sortBy}:${sortDirection}`} onChange={(event) => { const [field, direction] = event.target.value.split(':'); setSortBy(field); setSortDirection(direction); setPage(1); }}><option value="created_at:desc">Newest first</option><option value="created_at:asc">Oldest first</option><option value="rating:desc">Highest rated</option><option value="rating:asc">Lowest rated</option></select></label>
        <label className="instructor-account-filter">Account status<select className="select" value={active} onChange={(event) => { setActive(event.target.value); setPage(1); }}><option value="">All accounts</option><option value="1">Active</option><option value="0">Inactive</option></select></label>
        {filtered && <button type="button" className="btn btn-ghost btn-sm instructor-clear" onClick={clearFilters}>Clear filters</button>}
      </div>
      <div className="instructor-tabs" role="tablist" aria-label="Filter by request status">{tabs.map((tab) => <button type="button" key={tab.value || 'all'} role="tab" aria-selected={filterFromUrl === tab.value} className={filterFromUrl === tab.value ? 'active' : ''} onClick={() => setTab(tab.value)}>{tab.label}{tab.value === 'pending' && Number(stats.pending) > 0 && <span>{stats.pending}</span>}</button>)}</div>
      {error ? <ErrorState error={error} onRetry={load} title="Could not load instructors" /> : <DataTable columns={columns} rows={payload?.data || []} loading={loading} onRowClick={openInstructor} emptyTitle="No instructors found" emptyMessage={filtered ? 'Try changing or clearing your filters.' : 'Instructor accounts will appear here.'} />}
      {!error && <Pagination meta={tableMeta} onPageChange={setPage} />}
    </section>
  </>;
}
