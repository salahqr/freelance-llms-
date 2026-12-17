import { Eye, Trash2 } from 'lucide-react';
import DataTable from '../../../../components/common/DataTable';
import IconButton from '../../../../components/common/IconButton';
import { Avatar, Thumbnail, RatingStars } from '../../../../components/common/Media';
import { formatDate } from '../../../../utils/format';

function Person({ person }) {
  return (
    <div className="row reviews-person">
      <Avatar src={person?.avatar} name={person?.name || 'Unknown'} size={34} />
      <span className="reviews-name">{person?.name || 'Unknown user'}</span>
    </div>
  );
}

export default function ReviewsTable({ type, reviews, loading, onView, onDelete }) {
  const target = type === 'courses'
    ? {
      key: 'course',
      label: 'Course',
      render: (r) => (
        <div className="row reviews-person">
          <Thumbnail src={r.course?.thumbnail} alt="" className="reviews-thumb" />
          <span className="reviews-name">{r.course?.title || 'Deleted course'}</span>
        </div>
      ),
    }
    : { key: 'instructor', label: 'Instructor', render: (r) => <Person person={r.instructor} /> };

  const columns = [
    { key: 'student', label: 'Student', render: (r) => <Person person={r.student} /> },
    target,
    { key: 'rating', label: 'Rating', render: (r) => <RatingStars value={r.rating} size={13} /> },
    {
      key: 'comment',
      label: 'Comment',
      render: (r) => (r.comment
        ? <span className="reviews-comment" title={r.comment}>{r.comment}</span>
        : <span className="muted reviews-no-comment">No comment</span>),
    },
    { key: 'date', label: 'Date', render: (r) => <span className="reviews-date">{formatDate(r.created_at)}</span> },
    {
      key: 'actions',
      label: <span className="sr-only">Actions</span>,
      align: 'right',
      render: (r) => (
        <div className="row end reviews-actions" onClick={(e) => e.stopPropagation()}>
          <IconButton icon={Eye} label="View details" size="sm" onClick={() => onView(r)} />
          <IconButton icon={Trash2} label="Delete review" size="sm" className="reviews-delete-btn" onClick={() => onDelete(r)} />
        </div>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={reviews}
      loading={loading}
      onRowClick={onView}
      emptyTitle="No reviews found"
      emptyMessage="Try changing the search or filters."
    />
  );
}
