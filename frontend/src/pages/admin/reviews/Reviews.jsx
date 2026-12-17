import { useCallback, useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { BookOpen, Presentation } from 'lucide-react';
import AdminPageHeader from '../../../components/admin/layout/AdminPageHeader';
import { Tabs, Pagination } from '../../../components/common/Navigation';
import { Alert, ErrorState } from '../../../components/common/Feedback';
import { ConfirmDialog } from '../../../components/common/Overlay';
import { useToast } from '../../../hooks';
import { reviewsService } from '../../../services/admin/reviewsService';
import {
  fetchReviews, deleteReview, typeChanged, filtersChanged, filtersCleared, pageChanged, selectAdminReviews,
} from '../../../store/slices/adminReviewsSlice';
import { formatNumber } from '../../../utils/format';
import ReviewStats from './components/ReviewStats';
import RatingDistribution from './components/RatingDistribution';
import ReviewFilters from './components/ReviewFilters';
import ReviewsTable from './components/ReviewsTable';
import ReviewDetailsDrawer from './components/ReviewDetailsDrawer';
import '../../../css/admin/reviews.css';

const CLOSED_DETAILS = { open: false, review: null, loading: false, error: null };

const reviewTarget = (review) => (review?.type === 'courses' ? review.course?.title : review?.instructor?.name) || 'this item';

export default function Reviews() {
  const dispatch = useDispatch();
  const toast = useToast();
  const { type, filters, page, reviews, meta, statistics, distribution, loading, error, deleting } = useSelector(selectAdminReviews);
  const [details, setDetails] = useState(CLOSED_DETAILS);
  const [toDelete, setToDelete] = useState(null);
  const deletingRef = useRef(false);

  useEffect(() => {
    const request = dispatch(fetchReviews());
    return () => request.abort();
  }, [dispatch, type, filters, page]);

  const changeFilters = useCallback((patch) => dispatch(filtersChanged(patch)), [dispatch]);
  const clearFilters = useCallback(() => dispatch(filtersCleared()), [dispatch]);
  const closeDetails = useCallback(() => setDetails(CLOSED_DETAILS), []);

  const openDetails = (row) => {
    setDetails({ open: true, review: row, loading: true, error: null });
    reviewsService.getReviewDetails(row.type, row.id)
      .then((review) => setDetails((d) => (d.open && d.review?.id === row.id ? { ...d, review, loading: false } : d)))
      .catch((e) => setDetails((d) => ({
        ...d,
        loading: false,
        error: e.status === 404 ? 'This review no longer exists.' : e.message,
      })));
  };

  const confirmDelete = () => {
    if (!toDelete || deletingRef.current) return;
    deletingRef.current = true;
    dispatch(deleteReview({ type: toDelete.type, id: toDelete.id }))
      .unwrap()
      .then(() => {
        toast.success('Review deleted successfully.');
        setToDelete(null);
        setDetails(CLOSED_DETAILS);
        if (reviews.length === 1 && page > 1) dispatch(pageChanged(page - 1));
        else dispatch(fetchReviews());
      })
      .catch((e) => toast.error(e.message || 'The review could not be deleted. Please try again.'))
      .finally(() => { deletingRef.current = false; });
  };

  const tabs = [
    { value: 'courses', label: 'Course Reviews', icon: BookOpen, count: statistics?.course_reviews },
    { value: 'instructors', label: 'Instructor Reviews', icon: Presentation, count: statistics?.instructor_reviews },
  ];

  const invalidFilters = error?.status === 422;
  const firstValidationError = invalidFilters && Object.values(error.errors)[0]?.[0];
  const firstLoad = loading && !statistics;

  return (
    <>
      <AdminPageHeader
        title="Reviews Management"
        description="Monitor and manage student feedback across courses and instructors."
      />

      <ReviewStats statistics={statistics} loading={firstLoad} />

      <Tabs tabs={tabs} value={type} onChange={(value) => value !== type && dispatch(typeChanged(value))} className="reviews-tabs" />

      <div className="card reviews-panel">
        <ReviewFilters filters={filters} onChange={changeFilters} onClear={clearFilters} type={type} />
        {invalidFilters && <Alert tone="warning" className="mt-4">{firstValidationError || error.message}</Alert>}
      </div>

      <RatingDistribution distribution={distribution} loading={loading} typeLabel={type === 'courses' ? 'course reviews' : 'instructor reviews'} />

      <div className="card reviews-panel">
        <div className="row between wrap reviews-table-head">
          <h3 className="mb-0">{type === 'courses' ? 'Course Reviews' : 'Instructor Reviews'}</h3>
          <span className="small muted" aria-live="polite">
            {meta ? `${formatNumber(meta.total)} result${meta.total === 1 ? '' : 's'}` : ' '}
          </span>
        </div>

        {error && !invalidFilters
          ? <ErrorState error={error} onRetry={() => dispatch(fetchReviews())} title="Could not load reviews" />
          : (
            <div className={loading && reviews.length ? 'reviews-refreshing' : ''}>
              <ReviewsTable
                type={type}
                reviews={reviews}
                loading={loading && !reviews.length}
                onView={openDetails}
                onDelete={setToDelete}
              />
              <Pagination meta={meta} onPageChange={(p) => dispatch(pageChanged(p))} />
            </div>
          )}
      </div>

      <ReviewDetailsDrawer
        open={details.open}
        review={details.review}
        loading={details.loading}
        error={details.error}
        onClose={closeDetails}
        onDelete={setToDelete}
      />

      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => !deleting && setToDelete(null)}
        onConfirm={confirmDelete}
        title="Delete Review?"
        danger
        loading={deleting}
        confirmLabel="Delete Review"
        message={toDelete && (
          <>
            Are you sure you want to permanently delete this review? This action cannot be undone.
            <span className="reviews-confirm-target">
              <strong>{toDelete.student?.name || 'Unknown user'}</strong> → <strong>{reviewTarget(toDelete)}</strong>
            </span>
          </>
        )}
      />
    </>
  );
}
