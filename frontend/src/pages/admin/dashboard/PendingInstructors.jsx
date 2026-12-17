import { ArrowRight, CheckCircle2 } from 'lucide-react';
import Button from '../../../components/common/Button';
import { Avatar } from '../../../components/common/Media';
import { Badge, EmptyState, Skeleton, StatusBadge } from '../../../components/common/Feedback';
import { formatDate } from '../../../utils/format';

export default function PendingInstructors({ data, loading }) {
  const { total = 0, items = [] } = data || {};
  return (
    <section className="card">
      <div className="card-head dash-section-head">
        <div>
          <h3>Pending Instructor Applications {total > 0 && <Badge tone="warning">{total}</Badge>}</h3>
          <p className="small muted mb-0">All waiting applications, regardless of the date range.</p>
        </div>
        <Button variant="ghost" size="sm" iconRight={ArrowRight} to="/admin/instructors?approval_status=pending">View all</Button>
      </div>
      {loading ? (
        <div className="stack-sm">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} height={56} radius={12} />)}</div>
      ) : items.length === 0 ? (
        <EmptyState icon={CheckCircle2} title="No pending applications" message="Every instructor application has been reviewed." />
      ) : (
        <ul className="dash-list">
          {items.map((t) => (
            <li key={t.id} className="dash-list-item">
              <Avatar src={t.avatar} name={t.name} size={40} />
              <div className="flex-1 min-w-0">
                <div className="small strong truncate">{t.name}</div>
                <div className="xs muted truncate">{t.email}</div>
                <div className="xs muted truncate">{t.specialization || 'No specialization given'} · Applied {formatDate(t.registered_at)}</div>
              </div>
              <div className="dash-list-end">
                <StatusBadge status="pending" />
                <Button variant="secondary" size="sm" to={`/admin/instructors?approval_status=pending&review=${t.id}`} aria-label={`Review application from ${t.name}`}>Review</Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
