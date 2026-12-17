import { ArrowRight, Receipt } from 'lucide-react';
import Button from '../../../components/common/Button';
import { Avatar } from '../../../components/common/Media';
import { EmptyState, Skeleton, StatusBadge } from '../../../components/common/Feedback';
import { formatDateTime, formatMoney } from '../../../utils/format';

export default function RecentTransactions({ items = [], loading }) {
  return (
    <section className="card">
      <div className="card-head dash-section-head">
        <div>
          <h3>Recent Transactions</h3>
          <p className="small muted mb-0">Latest payments created in the selected period.</p>
        </div>
        <Button variant="ghost" size="sm" iconRight={ArrowRight} to="/admin/payments">View all</Button>
      </div>
      {loading ? (
        <div className="stack-sm">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} height={56} radius={12} />)}</div>
      ) : items.length === 0 ? (
        <EmptyState icon={Receipt} title="No transactions in this period" message="Try a wider date range to see older payments." />
      ) : (
        <ul className="dash-list">
          {items.map((p) => (
            <li key={p.id} className="dash-list-item">
              <Avatar src={p.student?.avatar} name={p.student?.name || '?'} size={40} />
              <div className="flex-1 min-w-0">
                <div className="small strong truncate">{p.student?.name || 'Deleted student'}</div>
                <div className="xs muted truncate" title={p.course?.title}>{p.course?.title || 'Deleted course'}</div>
                <div className="xs muted">{formatDateTime(p.created_at)}</div>
              </div>
              <div className="dash-list-end">
                <strong className="small nowrap">{formatMoney(p.amount, p.currency)}</strong>
                <StatusBadge status={p.status} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
