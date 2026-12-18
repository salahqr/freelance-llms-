import { useState } from 'react';
import { Star, MessageSquareQuote } from 'lucide-react';
import {
  Avatar, Badge, Card, EmptyState, ErrorState, PageHeader, Pagination,
  ProgressBar, RatingStars, SearchBar, Select, Skeleton, StatCard, Tabs,
} from '../../components/common';
import { useAsync } from '../../hooks/useAsync';
import { instructorApi } from '../../services/instructor/instructorClient';
import { timeAgo } from '../../utils/format';

const reviewTabs = [
  { value: '', label: 'All' },
  { value: 'course', label: 'Course reviews' },
  { value: 'instructor', label: 'Instructor reviews' },
];

const ratingOptions = [5, 4, 3, 2, 1].map((rating) => ({
  value: rating,
  label: rating === 1 ? '1 star' : `${rating} stars`,
}));

export default function Reviews() {
  const [filters, setFilters] = useState({
    type: '', rating: '', course_id: '', search: '', page: 1,
  });
  const { data, loading, error, reload } = useAsync(
    () => instructorApi.get('/reviews', filters),
    [filters],
  );
  const summary = data?.summary;
  const totalReviews = summary?.total;

  function updateFilter(name, value) {
    setFilters((current) => ({
      ...current,
      [name]: value,
      ...(name === 'type' && value === 'instructor' ? { course_id: '' } : {}),
      page: 1,
    }));
  }

  return (
    <section>
      <PageHeader
        title="Reviews"
        subtitle="What students say about your courses and teaching. Reviews are read-only."
      />

      <div className="instructor-reviews-overview">
        <div className="instructor-reviews-content">
          <div className="instructor-reviews-stats">
            <StatCard
              icon={Star}
              label="Course rating"
              value={summary?.course_rating}
              loading={loading && !data}
              tone="amber"
            />

            <StatCard
              icon={Star}
              label="Instructor rating"
              value={summary?.instructor_rating}
              loading={loading && !data}
              tone="violet"
            />

            <StatCard
              icon={MessageSquareQuote}
              label="Total reviews"
              value={totalReviews}
              loading={loading && !data}
            />
          </div>

          <Tabs tabs={reviewTabs} value={filters.type} onChange={(value) => updateFilter('type', value)} />
          <div className="instructor-reviews-filters">
            <SearchBar
              value={filters.search}
              onChange={(value) => updateFilter('search', value)}
              placeholder="Search comments or students…"
            />
            <Select
              aria-label="Rating"
              placeholder="Any rating"
              value={filters.rating}
              options={ratingOptions}
              onChange={(event) => updateFilter('rating', event.target.value)}
            />
            <Select
              aria-label="Course"
              placeholder="All courses"
              value={filters.course_id}
              disabled={filters.type === 'instructor'}
              options={(data?.courses ?? []).map(({ id, title }) => ({ value: id, label: title }))}
              onChange={(event) => updateFilter('course_id', event.target.value)}
            />
          </div>
        </div>

        <div className="card instructor-reviews-distribution">
          <strong>Rating distribution</strong>

          {loading && !data && <Skeleton height={140} />}
          {summary?.distribution.map((item) => (
            <div className="instructor-rating-row" key={item.stars}>
              <span>{item.stars}★</span>
              <ProgressBar
                value={totalReviews ? (item.count / totalReviews) * 100 : 0}
                size="sm"
              />
              <span className="instructor-rating-count">{item.count}</span>
            </div>
          ))}
        </div>
      </div>

      {error && <ErrorState error={error} onRetry={reload} />}
      {loading && <Skeleton height={180} />}
      {!loading && !error && data?.reviews.length === 0 && (
        <EmptyState icon={MessageSquareQuote} title="No reviews match" />
      )}
      {!loading && !error && data?.reviews.length > 0 && (
        <>
          <div className="grid grid-2">
            {data.reviews.map((review) => (
              <Card key={`${review.kind}-${review.id}`} className="stack-sm">
                <div className="row between">
                  <div className="row">
                    <Avatar name={review.student_name} size={36} />
                    <div>
                      <div className="strong small">{review.student_name}</div>
                      <div className="xs muted">{timeAgo(review.created_at)}</div>
                    </div>
                  </div>
                  <RatingStars value={Number(review.rating)} showValue={false} />
                </div>
                <div>
                  <Badge tone={review.kind === 'course' ? 'primary' : 'violet'}>
                    {review.kind === 'course' ? review.course_title : 'Instructor review'}
                  </Badge>
                </div>
                {review.comment && <p className="small mb-0">{review.comment}</p>}
              </Card>
            ))}
          </div>
          <Pagination
            meta={data.meta}
            onPageChange={(page) => setFilters((current) => ({ ...current, page }))}
          />
        </>
      )}
    </section>
  );
}
