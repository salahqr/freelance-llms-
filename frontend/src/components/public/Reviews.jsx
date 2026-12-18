// Review list + eligible-student review form (shared by course and instructor pages).
import { useState } from 'react';
import { MessageSquareQuote } from 'lucide-react';
import { Avatar, RatingStars, RatingInput, Textarea, Button, EmptyState, useToast } from '../common';
import { timeAgo } from '../../utils/format';

export function ReviewList({ reviews = [], limit }) {
  if (!reviews.length) return <EmptyState icon={MessageSquareQuote} title="No reviews yet" message="Be the first to share your experience." />;
  return (
    <div className="stack">
      {reviews.slice(0, limit || reviews.length).map((r) => (
        <div key={r.id} className="review-item">
          <div className="row between">
            <div className="row"><Avatar src={r.student?.avatar} name={r.student?.name} size={36} /><div><div className="strong small">{r.student?.name}</div><div className="xs muted">{timeAgo(r.updated_at || r.created_at)}</div></div></div>
            <RatingStars value={r.rating} showValue={false} />
          </div>
          {r.comment && <p className="small mt-2 mb-0" style={{ color: 'var(--color-text-soft)' }}>{r.comment}</p>}
        </div>
      ))}
    </div>
  );
}

export function ReviewForm({ existing, onSubmit, title = 'Your review' }) {
  const toast = useToast();
  const [rating, setRating] = useState(existing?.rating || 0);
  const [comment, setComment] = useState(existing?.comment || '');
  const [saving, setSaving] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (!rating) return toast.error('Please choose a star rating.');
    setSaving(true);
    try { await onSubmit({ rating, comment }); toast.success(existing ? 'Review updated.' : 'Thanks for your review!'); } catch (err) { toast.error(err); } finally { setSaving(false); }
  };
  return (
    <form className="card card-flat stack" onSubmit={submit} style={{ background: 'var(--color-surface)' }}>
      <div className="row between wrap"><h4 className="mb-0">{existing ? `Update ${title.toLowerCase()}` : title}</h4><RatingInput value={rating} onChange={setRating} /></div>
      <Textarea placeholder="What did you find most valuable?" rows={3} value={comment} onChange={(e) => setComment(e.target.value)} maxLength={1000} />
      <div className="row end"><Button type="submit" size="sm" loading={saving}>{existing ? 'Update review' : 'Submit review'}</Button></div>
    </form>
  );
}
