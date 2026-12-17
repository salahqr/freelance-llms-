import { useCallback, useEffect, useMemo, useState } from 'react';
import { CreditCard, CheckCircle2, Clock, XCircle, Search, RotateCcw } from 'lucide-react';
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
import { paymentsService } from '../../services/admin/paymentsService';

const STATUS_OPTIONS = [
  { value: 'succeeded', label: 'Succeeded' },
  { value: 'pending', label: 'Pending' },
  { value: 'failed', label: 'Failed' },
  { value: 'refunded', label: 'Refunded' },
];

const SORT_OPTIONS = [
  { value: 'created_at:desc', label: 'Newest first' },
  { value: 'created_at:asc', label: 'Oldest first' },
  { value: 'paid_at:desc', label: 'Recently paid' },
  { value: 'amount:desc', label: 'Highest amount' },
  { value: 'amount:asc', label: 'Lowest amount' },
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

const formatMoney = (amount, currency = 'USD') => {
  if (amount === null || amount === undefined || amount === '') return '—';
  const code = String(currency || 'USD').toUpperCase();
  const num = Number(amount);
  if (Number.isNaN(num)) return `${amount} ${code}`;
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: code,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num);
  } catch {
    return `${num.toFixed(2)} ${code}`;
  }
};

const normalizeRevenueByCurrency = (summary) => {
  const raw = summary?.revenue_by_currency || summary?.totals_by_currency || summary?.currencies || [];
  if (Array.isArray(raw)) {
    return raw
      .map((item) => ({
        currency: String(item.currency || '').toUpperCase(),
        total: item.total ?? item.revenue ?? item.amount ?? 0,
        count: item.count ?? item.payments_count ?? null,
      }))
      .filter((item) => item.currency);
  }
  if (raw && typeof raw === 'object') {
    return Object.entries(raw).map(([currency, value]) => ({
      currency: String(currency).toUpperCase(),
      total: typeof value === 'object' ? value?.total ?? value?.revenue ?? value?.amount ?? 0 : value,
      count: typeof value === 'object' ? value?.count ?? value?.payments_count ?? null : null,
    }));
  }
  return [];
};

const getStudent = (payment) => payment?.student || payment?.user || null;
const getCourse = (payment) => payment?.course || payment?.enrollment?.course || null;

export default function Payments() {
  const page = ADMIN_PAGES.payments;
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
    currency: '',
    date_from: '',
    date_to: '',
    sort: 'created_at:desc',
    page: 1,
    per_page: 15,
  });

  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((prev) => (prev.search === searchInput ? prev : { ...prev, search: searchInput, page: 1 }));
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchPayments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [sort_by, sort_dir] = filters.sort.split(':');
      const res = await paymentsService.list({
        search: filters.search,
        status: filters.status,
        currency: filters.currency,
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
      setError(err?.message || 'Failed to load payments.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  const revenueByCurrency = useMemo(() => normalizeRevenueByCurrency(summary), [summary]);

  const currencyOptions = useMemo(() => {
    const set = new Set(['USD', 'JOD', 'EUR']);
    revenueByCurrency.forEach((item) => set.add(item.currency));
    rows.forEach((row) => {
      if (row.currency) set.add(String(row.currency).toUpperCase());
    });
    if (filters.currency) set.add(filters.currency);
    return Array.from(set).map((code) => ({ value: code, label: code }));
  }, [revenueByCurrency, rows, filters.currency]);

  const topCourses = useMemo(() => summary?.top_courses || [], [summary]);

  const openDetail = async (row) => {
    setSelectedId(row.id);
    setDetail(null);
    setDetailLoading(true);
    try {
      const data = await paymentsService.get(row.id);
      setDetail(data);
    } catch (err) {
      toast?.error?.(err?.message || 'Failed to load payment details.');
      setSelectedId(null);
    } finally {
      setDetailLoading(false);
    }
  };

  const resetFilters = () => {
    setSearchInput('');
    setFilters({
      search: '',
      status: '',
      currency: '',
      date_from: '',
      date_to: '',
      sort: 'created_at:desc',
      page: 1,
      per_page: 15,
    });
  };

  const columns = [
    {
      key: 'transaction_id',
      label: 'Transaction',
      render: (row) => (
        <div>
          <div className="strong small">{row.transaction_id || `#${row.id}`}</div>
          <div className="xs muted">{formatDate(row.paid_at || row.created_at)}</div>
        </div>
      ),
    },
    {
      key: 'student',
      label: 'Student',
      render: (row) => {
        const student = getStudent(row);
        if (!student) return <span className="muted">—</span>;
        return (
          <div className="row" style={{ gap: 10 }}>
            <Avatar src={student.avatar} name={student.name} size={32} />
            <div>
              <div className="strong small">{student.name}</div>
              <div className="xs muted">{student.email}</div>
            </div>
          </div>
        );
      },
    },
    {
      key: 'course',
      label: 'Course',
      render: (row) => {
        const course = getCourse(row);
        return course?.title || row.course_title || <span className="muted">—</span>;
      },
    },
    {
      key: 'amount',
      label: 'Amount',
      align: 'right',
      render: (row) => <span className="strong">{formatMoney(row.amount, row.currency)}</span>,
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <StatusBadge status={row.status} label={row.status} />,
    },
  ];

  const detailStudent = getStudent(detail);
  const detailCourse = getCourse(detail);

  return (
    <>
      <AdminPageHeader title={page.label} description={page.description} />

      <div className="stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 16, marginBottom: 16 }}>
        <StatCard
          icon={CreditCard}
          label="Total Payments"
          value={summary?.total_payments ?? summary?.total_count ?? summary?.total ?? meta.total ?? 0}
          loading={loading && !summary}
        />
        <StatCard
          icon={CheckCircle2}
          label="Succeeded"
          value={summary?.succeeded_count ?? summary?.succeeded_payments ?? summary?.succeeded ?? 0}
          tone="success"
          loading={loading && !summary}
        />
        <StatCard
          icon={Clock}
          label="Pending"
          value={summary?.pending_count ?? summary?.pending_payments ?? summary?.pending ?? 0}
          tone="warning"
          loading={loading && !summary}
        />
        <StatCard
          icon={XCircle}
          label="Failed"
          value={summary?.failed_count ?? summary?.failed_payments ?? summary?.failed ?? 0}
          tone="danger"
          loading={loading && !summary}
        />
      </div>

      {revenueByCurrency.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, marginBottom: 16 }}>
          {revenueByCurrency.map((item) => (
            <Card key={item.currency} style={{ padding: 14 }}>
              <div className="xs muted">Succeeded Revenue ({item.currency})</div>
              <div className="strong" style={{ fontSize: 20, marginTop: 4 }}>
                {formatMoney(item.total, item.currency)}
              </div>
              {item.count !== null && (
                <div className="xs muted" style={{ marginTop: 2 }}>{item.count} payments</div>
              )}
            </Card>
          ))}
        </div>
      )}

      {topCourses.length > 0 && (
        <Card style={{ padding: 16, marginBottom: 16 }}>
          <h4 style={{ marginBottom: 12 }}>Top Courses by Revenue</h4>
          <div style={{ display: 'grid', gap: 8 }}>
            {topCourses.map((course, idx) => (
              <div key={course.course_id || course.id || idx} className="row between" style={{ padding: '6px 0', borderBottom: idx < topCourses.length - 1 ? '1px solid var(--color-border, #e5e7eb)' : 'none' }}>
                <div>
                  <div className="strong small">{course.course_title || course.title || `Course #${course.course_id || course.id}`}</div>
                  <div className="xs muted">{course.payments_count ?? course.sales_count ?? 0} payments</div>
                </div>
                <span className="strong small">{formatMoney(course.revenue ?? course.total, course.currency)}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card style={{ padding: 16, marginBottom: 16 }}>
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div className="filter-control" style={{ flex: '1 1 240px' }}>
            <label htmlFor="payment-search" className="filter-label">Search</label>
            <div className="filter-select-wrap">
              <Search size={15} className="filter-icon" aria-hidden="true" />
              <input
                id="payment-search"
                type="text"
                className="filter-select has-icon"
                placeholder="Transaction, student, or course..."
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
            label="Currency"
            value={filters.currency}
            onChange={(value) => setFilters((prev) => ({ ...prev, currency: value, page: 1 }))}
            options={currencyOptions}
          />

          <FilterDropdown
            label="Sort by"
            value={filters.sort}
            allLabel={null}
            onChange={(value) => setFilters((prev) => ({ ...prev, sort: value, page: 1 }))}
            options={SORT_OPTIONS}
          />

          <DateRangeFilter
            label="Payment date"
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
        <ErrorState message={error} onRetry={fetchPayments} />
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={rows}
            loading={loading}
            onRowClick={openDetail}
            emptyTitle="No payments found"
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
        title={detail?.transaction_id || (detail?.id ? `Payment #${detail.id}` : 'Payment Details')}
        subtitle={detail ? formatDateTime(detail.paid_at || detail.created_at) : undefined}
        footer={
          detail && (
            <div className="row between" style={{ width: '100%' }}>
              <StatusBadge status={detail.status} label={detail.status} />
              <Button variant="ghost" size="sm" onClick={() => setSelectedId(null)}>
                Close
              </Button>
            </div>
          )
        }
      >
        {detailLoading ? (
          <div style={{ display: 'grid', gap: 12 }}>
            <Skeleton height={64} />
            <Skeleton height={90} />
            <Skeleton height={110} />
          </div>
        ) : detail ? (
          <div style={{ display: 'grid', gap: 18 }}>
            <Card style={{ padding: 14 }}>
              <div className="xs muted">Amount</div>
              <div className="strong" style={{ fontSize: 22, marginTop: 4 }}>
                {formatMoney(detail.amount, detail.currency)}
              </div>
              <div style={{ display: 'grid', gap: 6, marginTop: 12 }}>
                <div className="row between small">
                  <span className="muted">Transaction ID</span>
                  <span className="strong">{detail.transaction_id || '—'}</span>
                </div>
                <div className="row between small">
                  <span className="muted">Method</span>
                  <span>{detail.payment_method || detail.method || detail.provider || '—'}</span>
                </div>
                <div className="row between small">
                  <span className="muted">Paid at</span>
                  <span>{formatDateTime(detail.paid_at)}</span>
                </div>
                <div className="row between small">
                  <span className="muted">Created at</span>
                  <span>{formatDateTime(detail.created_at)}</span>
                </div>
              </div>
            </Card>

            <div>
              <h4 style={{ marginBottom: 8 }}>Student</h4>
              {detailStudent ? (
                <Card style={{ padding: 12 }}>
                  <div className="row" style={{ gap: 10 }}>
                    <Avatar src={detailStudent.avatar} name={detailStudent.name} size={42} />
                    <div>
                      <div className="strong">{detailStudent.name}</div>
                      <div className="small muted">{detailStudent.email}</div>
                    </div>
                  </div>
                </Card>
              ) : (
                <p className="small muted">No student linked.</p>
              )}
            </div>

            <div>
              <h4 style={{ marginBottom: 8 }}>Course</h4>
              {detailCourse || detail.course_title ? (
                <Card style={{ padding: 12 }}>
                  <div className="strong small">{detailCourse?.title || detail.course_title}</div>
                  {detailCourse?.id && <div className="xs muted">Course ID: #{detailCourse.id}</div>}
                </Card>
              ) : (
                <p className="small muted">No course linked.</p>
              )}
            </div>

            <div>
              <h4 style={{ marginBottom: 8 }}>Enrollment</h4>
              {detail.enrollment ? (
                <Card style={{ padding: 12 }}>
                  <div className="row between">
                    <span className="strong small">Enrollment #{detail.enrollment.id}</span>
                    {detail.enrollment.status && (
                      <StatusBadge status={detail.enrollment.status} label={detail.enrollment.status} />
                    )}
                  </div>
                  <div className="xs muted" style={{ marginTop: 4 }}>
                    Enrolled: {formatDate(detail.enrollment.enrolled_at || detail.enrollment.created_at)}
                  </div>
                </Card>
              ) : (
                <p className="small muted">No enrollment linked to this payment.</p>
              )}
            </div>
          </div>
        ) : null}
      </DetailsDrawer>
    </>
  );
}