import { MessageSquareText, Star, BookOpen, Presentation } from 'lucide-react';
import { StatCard } from '../../../../components/common/Cards';
import { formatNumber } from '../../../../utils/format';

export default function ReviewStats({ statistics, loading }) {
  const s = statistics;
  const average = s?.average_rating;

  return (
    <div className="grid grid-4 reviews-stats">
      <StatCard icon={MessageSquareText} label="Total Reviews" value={s && formatNumber(s.total_reviews)} loading={loading} hint="Course and instructor reviews" />
      <StatCard icon={Star} tone="amber" label="Average Rating" value={average == null ? '—' : `${average.toFixed(1)} / 5`} loading={loading} hint="Across all reviews" />
      <StatCard icon={BookOpen} tone="violet" label="Course Reviews" value={s && formatNumber(s.course_reviews)} loading={loading} hint="Reviews on courses" />
      <StatCard icon={Presentation} tone="green" label="Instructor Reviews" value={s && formatNumber(s.instructor_reviews)} loading={loading} hint="Reviews on instructors" />
    </div>
  );
}
