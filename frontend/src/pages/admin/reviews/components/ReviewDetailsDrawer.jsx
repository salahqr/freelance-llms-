import { Trash2 } from 'lucide-react';
import DetailsDrawer from '../../../../components/common/DetailsDrawer';
import Button from '../../../../components/common/Button';
import { Avatar, RatingStars } from '../../../../components/common/Media';
import { Alert, Badge } from '../../../../components/common/Feedback';
import { LoadingSpinner } from '../../../../components/common/Loading';
import { formatDate } from '../../../../utils/format';

const SUBMITTED_FORMAT = { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' };

export default function ReviewDetailsDrawer({ open, review, loading, error, onClose, onDelete }) {
  const isCourse = review?.type === 'courses';

  return (
    <DetailsDrawer
      open={open}
      onClose={onClose}
      title="Review Details"
      subtitle={isCourse ? 'Course review' : 'Instructor review'}
      footer={(
        <>
          <Button variant="secondary" onClick={onClose}>Close</Button>
          <Button variant="danger" icon={Trash2} onClick={() => onDelete(review)} disabled={!review || loading}>Delete Review</Button>
        </>
      )}
    >
      {error && <Alert tone="danger" className="mb-4">{error}</Alert>}
      {review && (
        <div className="stack reviews-details">
          <div className="row">
            <Avatar src={review.student?.avatar} name={review.student?.name || 'Unknown'} size={52} />
            <div className="flex-1">
              <strong className="reviews-details-name">{review.student?.name || 'Unknown user'}</strong>
              <div className="xs muted">Student</div>
            </div>
            <Badge tone="primary">{isCourse ? 'Course' : 'Instructor'}</Badge>
          </div>

          <dl className="info-list">
            <div><dt>{isCourse ? 'Course' : 'Instructor'}</dt><dd>{isCourse ? review.course?.title : review.instructor?.name}</dd></div>
            <div><dt>Rating</dt><dd><RatingStars value={review.rating} size={15} showValue={false} /> <strong className="reviews-details-score">{review.rating} / 5</strong></dd></div>
            <div><dt>Submitted</dt><dd>{formatDate(review.created_at, SUBMITTED_FORMAT)}</dd></div>
          </dl>

          <div>
            <div className="field-label mb-2">Comment</div>
            {review.comment
              ? <p className="reviews-details-comment">{review.comment}</p>
              : <p className="muted reviews-no-comment mb-0">The student left a rating without a comment.</p>}
          </div>
          {loading && <LoadingSpinner size={18} label="Loading latest details" />}
        </div>
      )}
    </DetailsDrawer>
  );
}
