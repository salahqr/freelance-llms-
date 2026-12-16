import { Skeleton, EmptyState, ErrorState } from '../../common/Feedback';

export default function ChartCard({
  title, subtitle, actions, loading = false, error = null, onRetry, empty = false,
  emptyTitle = 'No data for this period', emptyMessage, height = 260, className = '', children,
}) {
  let body = children;
  if (loading) body = <Skeleton height={height} radius={12} />;
  else if (error) body = <ErrorState error={error} onRetry={onRetry} />;
  else if (empty) body = <EmptyState title={emptyTitle} message={emptyMessage} />;

  return (
    <section className={`card chart-card ${className}`} aria-busy={loading || undefined}>
      <header className="chart-card-head">
        <div className="flex-1">
          <h3 className="chart-card-title">{title}</h3>
          {subtitle && <p className="muted small mb-0">{subtitle}</p>}
        </div>
        {actions && <div className="row wrap">{actions}</div>}
      </header>
      <div className="chart-card-body" style={{ minHeight: height }}>{body}</div>
    </section>
  );
}
