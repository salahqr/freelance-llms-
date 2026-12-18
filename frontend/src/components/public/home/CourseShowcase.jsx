import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import InView from './InView';
import { assignPhotoSets, coursePhoto } from './coursePhotos';

const LEVELS = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' };

const priceLabel = (course) => (course.is_free ? 'Free' : `$${Number(course.price).toFixed(Number(course.price) % 1 ? 2 : 0)}`);

function CourseItem({ course, photo, feature, delay }) {
  return (
    <InView as="article" className={`hm-course ${feature ? 'is-feature' : ''}`} delay={delay}>
      <Link to={`/courses/${course.id}`} className="hm-course-link">
        <span className="hm-course-media">
          <img src={photo.large} alt={photo.alt || course.title} loading="lazy" decoding="async" width="1000" height="750" />
          <span className="hm-course-level">{LEVELS[course.level] || course.level}</span>
        </span>
        <span className="hm-course-body">
          <span className="hm-course-title">{course.title}<ArrowUpRight size={18} aria-hidden="true" /></span>
          <span className="hm-course-meta">
            {course.teacher?.name && <span>{course.teacher.name}</span>}
            {course.lessons_count > 0 && <span>{course.lessons_count} {course.lessons_count === 1 ? 'lesson' : 'lessons'}</span>}
            <span className="hm-course-price">{priceLabel(course)}</span>
          </span>
        </span>
      </Link>
    </InView>
  );
}

export default function CourseShowcase({ courses, loading, error, onRetry }) {
  const byCourse = useMemo(() => assignPhotoSets(courses), [courses]);
  const shown = courses.slice(0, 6);

  return (
    <section className="hm-section hm-courses" aria-labelledby="hm-courses-title">
      <div className="hm-wrap">
        <InView className="hm-section-head">
          <div>
            <p className="hm-eyebrow">Explore courses</p>
            <h2 id="hm-courses-title" className="hm-display">Skills clients<br /><span className="hm-accent-text">hire for.</span></h2>
          </div>
          <Link to="/courses" className="btn btn-secondary btn-lg hm-view-all">View All Courses <ArrowRight size={18} /></Link>
        </InView>

        {loading && (
          <div className="hm-course-grid" aria-busy="true" aria-label="Loading courses">
            {[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className={`hm-course hm-course-skeleton ${i === 0 ? 'is-feature' : ''}`} />)}
          </div>
        )}
        {!loading && error && (
          <div className="hm-empty">
            <p>We couldn&apos;t load the courses right now.</p>
            <button type="button" className="btn btn-secondary" onClick={onRetry}>Try again</button>
          </div>
        )}
        {!loading && !error && shown.length === 0 && <div className="hm-empty"><p>New courses are being prepared. Check back soon.</p></div>}
        {!loading && !error && shown.length > 0 && (
          <div className="hm-course-grid">
            {shown.map((course, i) => <CourseItem key={course.id} course={course} photo={coursePhoto(course, byCourse)} feature={i === 0} delay={(i % 3) * 90} />)}
          </div>
        )}
      </div>
    </section>
  );
}
