import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, CheckCircle2, TrendingUp, Star, RotateCcw, CreditCard } from 'lucide-react';
import {
  Button,
  Card,
  DataTable,
  DateRangeFilter,
  ErrorState,
  FilterDropdown,
  Skeleton,
  StatCard,
  StatusBadge,
} from '../../components/common';
import { TrendChart, BarsChart, DonutChart } from '../../components/common/Charts';
import { instructorAnalyticsService } from '../../services/instructor/analyticsService';

const CURRENCY_COLORS = ['#4F46E5', '#10B981', '#F59E0B', '#EC4899', '#06B6D4'];

const SUBMISSION_STATUS_META = [
  { key: 'graded', name: 'Graded', color: '#10B981' },
  { key: 'submitted', name: 'Pending Grading', color: '#F59E0B' },
  { key: 'in_progress', name: 'In Progress', color: '#6366F1' },
  { key: 'returned', name: 'Returned', color: '#EC4899' },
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

const formatMoney = (amount, currency = 'JOD') => {
  if (amount === null || amount === undefined || amount === '') return '—';
  const code = String(currency || 'JOD').toUpperCase();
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

export default function Analytics() {
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [filters, setFilters] = useState({
    course_id: '',
    currency: '',
    date_from: '',
    date_to: '',
  });

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await instructorAnalyticsService.get(filters);
      setData(res);
    } catch (err) {
      setError(err?.message || 'Failed to load analytics.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const overview = data?.overview || {};
  const courses = data?.courses || [];
  const revenueByCurrency = data?.revenue_by_currency || [];
  const monthlyEarningsRaw = data?.monthly_earnings || [];
  const monthlyEnrollments = data?.monthly_enrollments || [];
  const coursePerformance = data?.course_performance || [];
  const submissionBreakdown = data?.submission_breakdown || {};
  const recentPayments = data?.recent_payments || [];

  const courseOptions = useMemo(
    () => courses.map((c) => ({ value: String(c.id), label: c.title })),
    [courses],
  );

  const currencyOptions = useMemo(() => {
    const set = new Set(['JOD', 'USD', 'EUR']);
    revenueByCurrency.forEach((item) => {
      if (item.currency) set.add(String(item.currency).toUpperCase());
    });
    if (filters.currency) set.add(filters.currency);
    return Array.from(set).map((code) => ({ value: code, label: code }));
  }, [revenueByCurrency, filters.currency]);

  // Pivot monthly earnings so each currency is plotted as its own series (never summed across currencies)
  const { earningsChartData, earningsSeries } = useMemo(() => {
    const currencies = [];
    const byMonth = new Map();

    monthlyEarningsRaw.forEach((row) => {
      const code = String(row.currency || 'JOD').toUpperCase();
      if (!currencies.includes(code)) currencies.push(code);

      if (!byMonth.has(row.month)) {
        byMonth.set(row.month, { month: row.month, label: row.label });
      }
      byMonth.get(row.month)[code] = Number(row.total) || 0;
    });

    const chartData = Array.from(byMonth.values()).map((entry) => {
      const filled = { ...entry };
      currencies.forEach((code) => {
        if (filled[code] === undefined) filled[code] = 0;
      });
      return filled;
    });

    const series = currencies.map((code, i) => ({
      key: code,
      label: `Revenue (${code})`,
      color: CURRENCY_COLORS[i % CURRENCY_COLORS.length],
    }));

    return { earningsChartData: chartData, earningsSeries: series };
  }, [monthlyEarningsRaw]);

  const courseBarData = useMemo(
    () =>
      coursePerformance.map((c) => ({
        title: String(c.title || `Course #${c.course_id}`),
        average_progress: Number(c.average_progress) || 0,
        completion_rate: Number(c.completion_rate) || 0,
      })),
    [coursePerformance],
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
    () =>
      SUBMISSION_STATUS_META.reduce(
        (acc, item) => acc + (Number(submissionBreakdown[item.key]) || 0),
        0,
      ),
    [submissionBreakdown],
  );

  const resetFilters = () => {
    setFilters({ course_id: '', currency: '', date_from: '', date_to: '' });
  };

  const courseColumns = [
    {
      key: 'title',
      label: 'Course',
      render: (row) => (
        <div>
          <div className="strong small">{row.title}</div>
          <div className="xs muted">
            {row.level} · {row.is_published ? 'Published' : 'Draft'}
          </div>
        </div>
      ),
    },
    {
      key: 'students_count',
      label: 'Students',
      align: 'center',
      render: (row) => (
        <div>
          <div className="strong small">{row.students_count}</div>
          <div className="xs muted">{row.enrollments_count} enrollments</div>
        </div>
      ),
    },
    {
      key: 'average_progress',
      label: 'Avg. Progress',
      align: 'center',
      render: (row) => <span className="strong small">{formatPercent(row.average_progress)}</span>,
    },
    {
      key: 'completion_rate',
      label: 'Completion',
      align: 'center',
      render: (row) => (
        <div>
          <div className="strong small">{formatPercent(row.completion_rate)}</div>
          <div className="xs muted">{row.completed_count}/{row.enrollments_count}</div>
        </div>
      ),
    },
    {
      key: 'average_grade',
      label: 'Avg. Grade',
      align: 'center',
      render: (row) => <span className="small">{formatPercent(row.average_grade)}</span>,
    },
    {
      key: 'average_rating',
      label: 'Rating',
      align: 'center',
      render: (row) =>
        row.average_rating !== null && row.average_rating !== undefined ? (
          <span className="small">
            <strong>{Number(row.average_rating).toFixed(1)}</strong>{' '}
            <span className="xs muted">({row.reviews_count})</span>
          </span>
        ) : (
          <span className="muted">—</span>
        ),
    },
    {
      key: 'revenue_by_currency',
      label: 'Revenue',
      align: 'right',
      render: (row) =>
        row.revenue_by_currency?.length ? (
          <div style={{ display: 'grid', gap: 2 }}>
            {row.revenue_by_currency.map((rev) => (
              <span key={rev.currency} className="strong small">
                {formatMoney(rev.total, rev.currency)}
              </span>
            ))}
          </div>
        ) : (
          <span className="muted">—</span>
        ),
    },
  ];

  const paymentColumns = [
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
      key: 'student_name',
      label: 'Student',
      render: (row) => (
        <div>
          <div className="strong small">{row.student_name}</div>
          <div className="xs muted">{row.student_email}</div>
        </div>
      ),
    },
    {
      key: 'course_title',
      label: 'Course',
      render: (row) => <span className="small">{row.course_title}</span>,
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

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <div>
        <h1 style={{ margin: 0, fontSize: 24 }}>Analytics & Earnings</h1>
        <p className="muted small" style={{ margin: '4px 0 0' }}>
          Monitor your course revenue, enrollment trends, and student performance.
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

          <FilterDropdown
            label="Currency"
            value={filters.currency}
            onChange={(value) => setFilters((prev) => ({ ...prev, currency: value }))}
            options={currencyOptions}
            allLabel="All currencies"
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
        <ErrorState message={error} onRetry={fetchAnalytics} />
      ) : (
        <>
          <div className="stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 16 }}>
            <StatCard
              icon={Users}
              label="Total Students"
              value={overview.total_students ?? 0}
              hint={`${overview.total_enrollments ?? 0} enrollments (${overview.active_enrollments ?? 0} active)`}
              loading={loading && !data}
            />
            <StatCard
              icon={CheckCircle2}
              label="Completion Rate"
              value={formatPercent(overview.completion_rate ?? 0)}
              tone="success"
              hint={`${overview.completed_enrollments ?? 0} completed`}
              loading={loading && !data}
            />
            <StatCard
              icon={TrendingUp}
              label="Avg. Student Progress"
              value={formatPercent(overview.average_progress ?? 0)}
              tone="info"
              hint={
                overview.average_grade !== null && overview.average_grade !== undefined
                  ? `Avg. grade: ${formatPercent(overview.average_grade)}`
                  : 'No graded submissions yet'
              }
              loading={loading && !data}
            />
            <StatCard
              icon={Star}
              label="Average Rating"
              value={
                overview.average_rating !== null && overview.average_rating !== undefined
                  ? `${Number(overview.average_rating).toFixed(2)} / 5`
                  : '—'
              }
              tone="warning"
              hint={`${overview.reviews_count ?? 0} course reviews`}
              loading={loading && !data}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
            {loading && !data ? (
              <Skeleton height={86} />
            ) : revenueByCurrency.length > 0 ? (
              revenueByCurrency.map((item) => (
                <Card key={item.currency} style={{ padding: 16 }}>
                  <div className="row between">
                    <span className="xs muted">Succeeded Earnings ({item.currency})</span>
                    <CreditCard size={16} className="muted" />
                  </div>
                  <div className="strong" style={{ fontSize: 22, marginTop: 6 }}>
                    {formatMoney(item.total, item.currency)}
                  </div>
                  <div className="xs muted" style={{ marginTop: 4 }}>
                    {item.count} succeeded {item.count === 1 ? 'payment' : 'payments'}
                  </div>
                </Card>
              ))
            ) : (
              <Card style={{ padding: 16 }}>
                <div className="xs muted">Succeeded Earnings</div>
                <div className="strong" style={{ fontSize: 20, marginTop: 6 }}>—</div>
                <div className="xs muted" style={{ marginTop: 4 }}>No succeeded payments in this range</div>
              </Card>
            )}

            <Card style={{ padding: 16 }}>
              <div className="xs muted">Payment Status Summary</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 10 }}>
                <div className="xs">Succeeded: <strong>{overview.succeeded_payments_count ?? 0}</strong></div>
                <div className="xs">Pending: <strong>{overview.pending_payments_count ?? 0}</strong></div>
                <div className="xs">Failed: <strong>{overview.failed_payments_count ?? 0}</strong></div>
                <div className="xs">Refunded: <strong>{overview.refunded_payments_count ?? 0}</strong></div>
              </div>
            </Card>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 16 }}>
            <Card style={{ padding: 18 }}>
              <h3 style={{ margin: '0 0 4px', fontSize: 16 }}>Monthly Earnings</h3>
              <p className="xs muted" style={{ margin: '0 0 14px' }}>Succeeded payments grouped by month and currency</p>
              {loading && !data ? (
                <Skeleton height={240} />
              ) : earningsChartData.length > 0 ? (
                <TrendChart
                  data={earningsChartData}
                  xKey="label"
                  series={earningsSeries}
                  height={250}
                  formatter={(value, name) => {
                    const match = /\(([^)]+)\)/.exec(String(name));
                    return [formatMoney(value, match?.[1] || 'JOD'), name];
                  }}
                />
              ) : (
                <p className="small muted" style={{ padding: '40px 0', textAlign: 'center' }}>
                  No succeeded earnings recorded for this period.
                </p>
              )}
            </Card>

            <Card style={{ padding: 18 }}>
              <h3 style={{ margin: '0 0 4px', fontSize: 16 }}>Monthly Enrollments</h3>
              <p className="xs muted" style={{ margin: '0 0 14px' }}>New enrollments vs. completed enrollments</p>
              {loading && !data ? (
                <Skeleton height={240} />
              ) : monthlyEnrollments.length > 0 ? (
                <TrendChart
                  data={monthlyEnrollments}
                  xKey="label"
                  series={[
                    { key: 'enrollments_count', label: 'Enrollments', color: '#4F46E5' },
                    { key: 'completed_count', label: 'Completed', color: '#10B981' },
                  ]}
                  height={250}
                />
              ) : (
                <p className="small muted" style={{ padding: '40px 0', textAlign: 'center' }}>
                  No enrollment activity in this period.
                </p>
              )}
            </Card>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 16 }}>
            <Card style={{ padding: 18 }}>
              <h3 style={{ margin: '0 0 4px', fontSize: 16 }}>Course Progress & Completion (%)</h3>
              <p className="xs muted" style={{ margin: '0 0 14px' }}>Average lesson progress vs. course completion rate</p>
              {loading && !data ? (
                <Skeleton height={240} />
              ) : courseBarData.length > 0 ? (
                <BarsChart
                  data={courseBarData}
                  xKey="title"
                  layout="vertical"
                  height={Math.max(240, courseBarData.length * 48)}
                  series={[
                    { key: 'average_progress', label: 'Avg. Progress %', color: '#4F46E5' },
                    { key: 'completion_rate', label: 'Completion %', color: '#10B981' },
                  ]}
                  formatter={(value, name) => [`${Number(value).toFixed(1)}%`, name]}
                />
              ) : (
                <p className="small muted" style={{ padding: '40px 0', textAlign: 'center' }}>
                  No courses available to compare.
                </p>
              )}
            </Card>

            <Card style={{ padding: 18 }}>
              <h3 style={{ margin: '0 0 4px', fontSize: 16 }}>Submissions Overview</h3>
              <p className="xs muted" style={{ margin: '0 0 14px' }}>Distribution of student assessment submissions</p>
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
                      <div key={item.key} className="row between xs" style={{ padding: '4px 8px', borderRadius: 8, background: 'var(--color-surface-subtle, #f8fafc)' }}>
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
            <h3 style={{ margin: '0 0 14px', fontSize: 16 }}>Course Performance Breakdown</h3>
            <DataTable
              columns={courseColumns}
              rows={coursePerformance}
              loading={loading}
              emptyTitle="No courses found"
              emptyMessage="Create and publish courses to start tracking performance."
            />
          </Card>

          <Card style={{ padding: 18 }}>
            <h3 style={{ margin: '0 0 14px', fontSize: 16 }}>Recent Payments</h3>
            <DataTable
              columns={paymentColumns}
              rows={recentPayments}
              loading={loading}
              onRowClick={(row) => row.student_id && navigate(`/instructor/students/${row.student_id}`)}
              emptyTitle="No payments yet"
              emptyMessage="Payments for your courses will appear here."
            />
          </Card>
        </>
      )}
    </div>
  );
}