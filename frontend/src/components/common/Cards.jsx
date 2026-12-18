import { Link } from 'react-router-dom';
import { Clock, BookOpen, Users, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { Thumbnail, Avatar, RatingStars } from './Media';
import { StatusBadge, Skeleton } from './Feedback';
import { formatPrice, formatDuration, capitalize } from '../../utils/format';

export const Card = ({ className = '', children, ...props }) => <div className={`card ${className}`} {...props}>{children}</div>;

const TREND_ICONS = { up: TrendingUp, down: TrendingDown, neutral: Minus };

export function StatCard({ icon: Icon, label, value, tone, hint, trend, loading, onClick, title, children }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag type={onClick ? 'button' : undefined} className={`card stat-card ${onClick ? 'card-hover stat-card-btn' : ''}`} onClick={onClick} title={title}>
      {Icon && <div className={`stat-icon ${tone || ''}`}><Icon size={22} /></div>}
      <div className="flex-1">
        {loading ? <Skeleton height={26} width="50%" style={{ marginBottom: 6 }} /> : <div className="stat-value">{value ?? '—'}</div>}
        <div className="stat-label">{label}</div>
        {trend && !loading && (
          <div className={`stat-trend ${TREND_ICONS[trend.direction] ? trend.direction : 'up'}`}>
            {(() => { const TrendIcon = TREND_ICONS[trend.direction] || TrendingUp; return <TrendIcon size={14} />; })()}
            <strong>{trend.value}</strong>{trend.label && <span className="muted"> {trend.label}</span>}
          </div>
        )}
        {hint && <div className="xs muted">{hint}</div>}
        {children}
      </div>
    </Tag>
  );
}

export function CourseCard({ course, to, footer }) {
  return (
    <Link to={to || `/courses/${course.id}`} className="card card-hover course-card">
      <Thumbnail src={course.thumbnail} alt={course.title} />
      <div className="course-card-body">
        <div className="row between"><StatusBadge status={course.level} label={capitalize(course.level)} /><RatingStars value={course.rating} count={course.reviews_count} size={13} /></div>
        <h3 className="clamp-2">{course.title}</h3>
        {course.teacher && <div className="row small muted" style={{ gap: 8 }}><Avatar src={course.teacher.avatar} name={course.teacher.name} size={22} />{course.teacher.name}</div>}
        <div className="course-card-meta">
          <span><BookOpen size={14} />{course.lessons_count} lessons</span>
          <span><Clock size={14} />{formatDuration(course.duration_seconds)}</span>
          <span><Users size={14} />{course.students_count}</span>
        </div>
        {footer || (
          <div className="course-card-foot">
            <span className={`price ${Number(course.price) === 0 ? 'free' : ''}`}>{formatPrice(course.price)}</span>
            <span className="small strong" style={{ color: 'var(--color-primary-text)' }}>View course →</span>
          </div>
        )}
      </div>
    </Link>
  );
}

export function InstructorCard({ instructor }) {
  return (
    <Link to={`/instructors/${instructor.id}`} className="card card-hover instructor-card">
      <Avatar src={instructor.avatar} name={instructor.name} size={76} />
      <div>
        <h3 style={{ marginBottom: 4 }}>{instructor.name}</h3>
        <div className="small" style={{ color: 'var(--color-primary-text)', fontWeight: 600 }}>{instructor.specialization}</div>
      </div>
      {instructor.bio && <p className="small muted clamp-3 mb-0">{instructor.bio}</p>}
      <div className="row small muted" style={{ marginTop: 'auto', gap: 14 }}>
        <RatingStars value={instructor.rating} size={13} />
        <span><BookOpen size={13} style={{ verticalAlign: -2 }} /> {instructor.courses_count} courses</span>
      </div>
    </Link>
  );
}
