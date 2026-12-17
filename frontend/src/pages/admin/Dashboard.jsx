import { RefreshCw } from 'lucide-react';
import AdminPageHeader from '../../components/admin/layout/AdminPageHeader';
import Button from '../../components/common/Button';
import { Alert, ErrorState } from '../../components/common/Feedback';
import { useAdminDashboard } from '../../hooks/admin/useAdminDashboard';
import { formatDate } from '../../utils/format';
import DashboardFilters from './dashboard/DashboardFilters';
import DashboardStats from './dashboard/DashboardStats';
import { RevenueOverviewChart, UserGrowthChart, EnrollmentTrendsChart, CoursesByLevelChart } from './dashboard/DashboardCharts';
import TopCoursesTable from './dashboard/TopCoursesTable';
import PendingInstructors from './dashboard/PendingInstructors';
import RecentTransactions from './dashboard/RecentTransactions';
import '../../css/admin/dashboard.css';

export default function Dashboard() {
  const d = useAdminDashboard();
  const { statistics, charts, meta, loading, refreshing, error } = d;
  const initial = loading && !statistics;
  const invalidFilters = error?.status === 422;

  return (
    <>
      <AdminPageHeader
        title="Dashboard Overview"
        description="Monitor your platform's performance, revenue, and learning activity."
        actions={(
          <DashboardFilters
            filters={d.filters}
            onChange={d.setFilters}
            onReset={d.resetFilters}
            onRefresh={d.refresh}
            refreshing={refreshing}
            lastUpdated={d.lastUpdated}
          />
        )}
      >
        {meta && (
          <p className="xs muted dash-period mb-0">
            Showing activity from <strong>{formatDate(meta.start_date)}</strong> to <strong>{formatDate(meta.end_date)}</strong>
            {meta.previous_start_date && <> · compared with {formatDate(meta.previous_start_date)} – {formatDate(meta.previous_end_date)}</>}
            {' '}· times in {meta.timezone}
          </p>
        )}
      </AdminPageHeader>

      {error && !statistics && !invalidFilters ? (
        <ErrorState error={error} onRetry={d.retry} title="We couldn't load the dashboard" />
      ) : (
        <div className={`stack-lg dash ${refreshing ? 'is-refreshing' : ''}`} aria-busy={loading || refreshing}>
          {invalidFilters && (
            <Alert tone="danger">{Object.values(error.errors).flat()[0] || error.message}</Alert>
          )}
          {error && statistics && !invalidFilters && (
            <Alert tone="danger">
              <span className="flex-1">Couldn't update the dashboard: {error.message} Showing the last loaded data.</span>
              <Button variant="secondary" size="sm" icon={RefreshCw} onClick={d.retry}>Retry</Button>
            </Alert>
          )}

          <DashboardStats statistics={statistics} meta={meta} loading={initial} />

          <div className="grid dash-grid-wide">
            <RevenueOverviewChart points={charts?.revenue_overview} stat={statistics?.total_revenue} meta={meta} loading={initial} />
            <UserGrowthChart points={charts?.user_growth} loading={initial} />
          </div>

          <div className="grid dash-grid-wide">
            <EnrollmentTrendsChart points={charts?.enrollment_trends} loading={initial} />
            <CoursesByLevelChart items={charts?.courses_by_level} loading={initial} />
          </div>

          <TopCoursesTable
            courses={d.topCourses}
            sortBy={d.filters.sort_by}
            onSort={d.sortTopCourses}
            loading={initial || d.topCoursesLoading}
            error={d.topCoursesError}
            onRetry={() => d.sortTopCourses(d.filters.sort_by)}
          />

          <div className="grid grid-2">
            <PendingInstructors data={d.pendingInstructors} loading={initial} />
            <RecentTransactions items={d.recentTransactions} loading={initial} />
          </div>
        </div>
      )}
    </>
  );
}
