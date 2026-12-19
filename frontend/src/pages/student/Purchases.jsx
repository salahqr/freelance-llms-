import { useState } from 'react';
import { ArrowRight, Receipt } from 'lucide-react';
import { Button, Card, EmptyState, ErrorState, PageHeader, Pagination, Skeleton, StatCard, Thumbnail } from '../../components/common';
import { useAsync } from '../../hooks/useAsync';
import { studentApi } from '../../services/student/studentClient';

const statusLabels = {
  succeeded: 'Succeeded',
  pending: 'Pending',
  failed: 'Failed',
  refunded: 'Refunded',
};

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

function formatMoney(amount, currency) {
  return new Intl.NumberFormat('en-JO', {
    style: 'currency',
    currency,
    currencyDisplay: 'code',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export default function Purchases() {
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useAsync(
    () => studentApi.get('/purchases', { page }),
    [page],
  );
  const purchases = data?.purchases ?? [];
  const summary = data?.summary;
  const totalSpent = summary && (
    summary.total_spent.map(({ amount, currency }) => formatMoney(amount, currency)).join(' + ')
    || '0.00'
  );

  return (
    <section className="stack">
      <PageHeader
        title="Purchase History"
        subtitle="View your course purchases and payment statuses."
      />

      <div className="student-purchases-summary">
        <StatCard icon={Receipt} label="Total spent" value={totalSpent} loading={loading && !summary} />
        <StatCard icon={Receipt} label="Successful payments" value={summary?.successful_payments} tone="green" loading={loading && !summary} />
        <StatCard icon={Receipt} label="Failed payments" value={summary?.failed_payments} tone="amber" loading={loading && !summary} />
      </div>

      {error && <ErrorState error={error} onRetry={reload} />}
      {loading && <Skeleton height={160} />}
      {!error && !loading && data?.meta.total === 0 && (
        <Card className="card-tight">
          <EmptyState icon={Receipt} title="No purchases yet" message="Courses you buy will appear here with their receipts." action={<Button size="sm" to="/courses" iconRight={ArrowRight}>Browse courses</Button>} />
        </Card>
      )}
      {!error && !loading && purchases.length > 0 && (
        <div className="card student-purchases-table-wrap" role="region" aria-label="Purchase history table" tabIndex={0}>
          <table className="student-purchases-table" aria-label="Course purchases">
            <thead>
              <tr>
                <th scope="col">Course</th>
                <th scope="col">Amount</th>
                <th scope="col">Date</th>
                <th scope="col">Method</th>
                <th scope="col">Status</th>
                <th scope="col">Reference</th>
              </tr>
            </thead>

            <tbody>
              {purchases.map((purchase) => (
                <tr key={purchase.id}>
                  <th scope="row" data-label="Course">
                    <div className="student-purchases-course">
                      <div className="student-purchases-thumbnail" aria-hidden="true">
                        <Thumbnail src={purchase.thumbnail} />
                      </div>
                      <span>{purchase.course}</span>
                    </div>
                  </th>
                  <td data-label="Amount">{formatMoney(purchase.amount, purchase.currency)}</td>
                  <td data-label="Date">{purchase.date ? dateFormat.format(new Date(purchase.date)) : '—'}</td>
                  <td data-label="Method">{purchase.method ?? '—'}</td>
                  <td data-label="Status">
                    <span
                      className="student-purchases-status"
                      data-status={purchase.status}
                    >
                      {statusLabels[purchase.status] ?? purchase.status}
                    </span>
                  </td>
                  <td data-label="Reference">{purchase.reference ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!error && !loading && <Pagination meta={data?.meta} onPageChange={setPage} />}
    </section>
  );
}
