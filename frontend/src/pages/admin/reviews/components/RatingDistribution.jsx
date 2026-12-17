import { Star } from 'lucide-react';
import { RatingStars } from '../../../../components/common/Media';
import { Skeleton } from '../../../../components/common/Feedback';
import { formatNumber } from '../../../../utils/format';

export default function RatingDistribution({ distribution, loading, typeLabel }) {
  const ratings = distribution?.ratings ?? [5, 4, 3, 2, 1].map((rating) => ({ rating, count: 0, percentage: 0 }));
  const average = distribution?.average;

  return (
    <section className="card reviews-distribution" aria-label="Rating distribution">
      <div className="reviews-distribution-summary">
        <span className="xs muted">Average for these results</span>
        {loading && !distribution
          ? <Skeleton height={40} width={90} />
          : <strong className="reviews-average">{average == null ? '—' : average.toFixed(1)}</strong>}
        <RatingStars value={average ?? 0} size={16} showValue={false} />
        <span className="xs muted">{formatNumber(distribution?.total ?? 0)} {typeLabel}</span>
      </div>

      <ul className="reviews-bars">
        {ratings.map((r) => (
          <li key={r.rating} className="reviews-bar-row">
            <span className="reviews-bar-label">{r.rating}<Star size={13} fill="currentColor" aria-hidden="true" /></span>
            <div className="reviews-bar-track" role="progressbar" aria-label={`${r.rating} star reviews`} aria-valuenow={r.percentage} aria-valuemin={0} aria-valuemax={100}>
              <div className="reviews-bar-fill" style={{ width: `${r.percentage}%` }} />
            </div>
            <span className="reviews-bar-count">{formatNumber(r.count)}</span>
            <span className="reviews-bar-pct xs muted">{r.percentage}%</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
