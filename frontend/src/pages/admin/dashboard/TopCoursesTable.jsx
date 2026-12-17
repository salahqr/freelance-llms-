import { ArrowRight, Eye } from 'lucide-react';
import Button from '../../../components/common/Button';
import DataTable from '../../../components/common/DataTable';
import { Pills } from '../../../components/common/Navigation';
import { Thumbnail, RatingStars } from '../../../components/common/Media';
import { Badge, ProgressBar, ErrorState } from '../../../components/common/Feedback';
import { formatMoney, formatNumber } from '../../../utils/format';

const SORTS = [
  { value: 'enrollments', label: 'Most enrolled' },
  { value: 'revenue', label: 'Highest revenue' },
  { value: 'rating', label: 'Highest rated' },
  { value: 'completion', label: 'Highest completion' },
];

const COLUMNS = [
  { key: 'rank', label: 'Rank', width: 64, render: (c) => <span className={`dash-rank ${c.rank <= 3 ? `top-${c.rank}` : ''}`}>{c.rank}</span> },
  {
    key: 'course', label: 'Course', render: (c) => (
      <div className="dash-course">
        <Thumbnail src={c.thumbnail} alt="" className="dash-course-thumb" />
        <div className="min-w-0">
          <div className="small strong truncate" title={c.title}>{c.title}</div>
          {!c.is_published && <Badge tone="warning">Draft</Badge>}
        </div>
      </div>
    ),
  },
  { key: 'instructor', label: 'Instructor', render: (c) => <span className="small">{c.instructor?.name || '—'}</span> },
  { key: 'students', label: 'Students', align: 'right', render: (c) => <strong>{formatNumber(c.students_count)}</strong> },
  {
    key: 'rating', label: 'Rating', render: (c) => (c.average_rating === null
      ? <span className="xs muted">No ratings yet</span>
      : <RatingStars value={c.average_rating} count={c.reviews_count} size={13} />),
  },
  {
    key: 'completion', label: 'Completion', render: (c) => (c.completion_rate === null
      ? <span className="xs muted">—</span>
      : <div style={{ minWidth: 110 }}><ProgressBar value={c.completion_rate} size="sm" showValue /></div>),
  },
  { key: 'revenue', label: 'Revenue', align: 'right', render: (c) => <span className="small strong nowrap">{formatMoney(c.revenue, c.currency)}</span> },
  {
    key: 'action', label: <span className="sr-only">Action</span>, align: 'right', render: (c) => (
      <Button variant="ghost" size="sm" icon={Eye} to={`/admin/courses?course=${c.id}`} aria-label={`View details for ${c.title}`}>View</Button>
    ),
  },
];

export default function TopCoursesTable({ courses, sortBy, onSort, loading, error, onRetry }) {
  return (
    <section className="card">
      <div className="card-head dash-section-head">
        <div>
          <h3>Top Performing Courses</h3>
          <p className="small muted mb-0">Explore the most successful courses on your platform.</p>
        </div>
        <div className="row wrap" style={{ gap: 12 }}>
          <Pills label="Sort courses" value={sortBy} onChange={onSort} options={SORTS} />
          <Button variant="ghost" size="sm" iconRight={ArrowRight} to="/admin/courses">View all</Button>
        </div>
      </div>
      {error
        ? <ErrorState error={error} onRetry={onRetry} title="Couldn't sort courses" />
        : <DataTable columns={COLUMNS} rows={courses} loading={loading} emptyTitle="No courses yet" emptyMessage="Courses will be ranked here once instructors create them." />}
    </section>
  );
}
