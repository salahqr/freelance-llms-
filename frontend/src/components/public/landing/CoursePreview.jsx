import { useState } from 'react';
import { ArrowRight, ArrowUpRight, BookOpen, Clock, Users, Check } from 'lucide-react';
import { Button, Thumbnail, RatingStars, Avatar, Pills, ErrorState, Skeleton } from '../../common';
import { formatDuration, formatPrice, capitalize, splitLines } from '../../../utils/format';
import ScrollReveal from './ScrollReveal';

export default function CoursePreview({ featured, popular, loading, error, onRetry }) {
  const [tab, setTab] = useState('featured');
  const [picked, setPicked] = useState(0);

  const courses = (tab === 'featured' ? featured : popular) || [];
  const course = courses[Math.min(picked, courses.length - 1)];

  function changeTab(value) {
    setTab(value);
    setPicked(0);
  }

  return (
    <section className="lh-section" id="courses" aria-labelledby="lh-courses-title">
      <div className="lh-container">
        <ScrollReveal className="lh-head lh-head--split">
          <div>
            <span className="lh-eyebrow lh-mono" data-reveal>Courses</span>
            <h2 id="lh-courses-title" data-reveal>Practical courses for <em className="lh-serif">every stage.</em></h2>
          </div>
          <div data-reveal>
            <Pills label="Course list" value={tab} onChange={changeTab} options={[{ value: 'featured', label: 'Top rated' }, { value: 'popular', label: 'Most popular' }]} />
          </div>
        </ScrollReveal>

        {error ? <ErrorState error={error} onRetry={onRetry} /> : loading ? (
          <div className="lh-courses"><Skeleton height={360} /><Skeleton height={360} /></div>
        ) : courses.length > 0 && (
          <ScrollReveal className="lh-courses">
            <ul className="lh-course-list" data-reveal>
              {courses.slice(0, 6).map((c, i) => (
                <li key={c.id}>
                  <button type="button" className={`lh-course-item ${c.id === course.id ? 'is-active' : ''}`} aria-pressed={c.id === course.id} onClick={() => setPicked(i)}>
                    <span className="lh-mono lh-course-num">{String(i + 1).padStart(2, '0')}</span>
                    <span className="lh-course-name">
                      <strong>{c.title}</strong>
                      <span>{c.teacher?.name} · {capitalize(c.level)}</span>
                    </span>
                    <span className={`lh-course-price lh-mono ${Number(c.price) === 0 ? 'is-free' : ''}`}>{formatPrice(c.price)}</span>
                  </button>
                </li>
              ))}
            </ul>

            <article key={course.id} className="lh-course-detail" data-reveal>
              <Thumbnail src={course.thumbnail} alt={course.title} ratio="16/5" />
              <div className="lh-course-body">
                <div className="lh-course-top">
                  <span className="lh-mono lh-course-level">{capitalize(course.level)}</span>
                  <RatingStars value={course.rating} count={course.reviews_count} size={13} />
                </div>
                <h3>{course.title}</h3>
                <p className="lh-course-desc">{course.description}</p>
                {splitLines(course.learning_outcomes).length > 0 && (
                  <ul className="lh-course-outcomes">
                    {splitLines(course.learning_outcomes).slice(0, 4).map((o) => <li key={o}><Check size={14} />{o}</li>)}
                  </ul>
                )}
                <div className="lh-course-meta">
                  <span><BookOpen size={14} />{course.lessons_count} lessons</span>
                  <span><Clock size={14} />{formatDuration(course.duration_seconds)}</span>
                  <span><Users size={14} />{course.students_count} students</span>
                  {course.teacher && <span><Avatar src={course.teacher.avatar} name={course.teacher.name} size={20} />{course.teacher.name}</span>}
                </div>
                <div className="lh-course-actions">
                  <Button to={`/courses/${course.id}`} iconRight={ArrowUpRight}>View course</Button>
                  <Button to="/courses" variant="ghost" iconRight={ArrowRight}>Browse all courses</Button>
                </div>
              </div>
            </article>
          </ScrollReveal>
        )}
      </div>
    </section>
  );
}
