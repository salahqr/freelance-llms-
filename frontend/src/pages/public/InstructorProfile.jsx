import { useParams } from 'react-router-dom';
import { BookOpen, Users, Star } from 'lucide-react';
import { useAsync, useDocumentTitle } from '../../hooks';
import { Avatar, RatingStars, CourseCard, ErrorState, PageLoader, Breadcrumbs, EmptyState, StatCard } from '../../components/common';
import { directory } from '../../services/public/instructorDirectory';

export default function InstructorProfilePage() {
  const { id } = useParams();
  const { data: ins, loading, error, reload } = useAsync(() => directory.instructor(id), [id]);
  useDocumentTitle(ins?.name || 'Instructor');
  if (loading && !ins) return <PageLoader />;
  if (error) return <div className="container section"><ErrorState error={error} onRetry={reload} /></div>;

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <Breadcrumbs items={[{ label: 'Instructors', to: '/instructors' }, { label: ins.name }]} />
          <div className="profile-hero">
            <Avatar src={ins.avatar} name={ins.name} size={112} />
            <div className="flex-1">
              <h1 style={{ fontSize: 'clamp(1.8rem,3.5vw,2.4rem)', marginBottom: 4 }}>{ins.name}</h1>
              <div className="strong" style={{ color: 'var(--color-primary-text)' }}>{ins.specialization}</div>
              <div className="mt-2"><RatingStars value={ins.rating} count={ins.reviews_count} /></div>
            </div>
          </div>
        </div>
      </section>
      <section className="section-sm">
        <div className="container stack-lg">
          <div className="grid grid-3">
            <StatCard icon={BookOpen} label="Published courses" value={ins.courses_count} />
            <StatCard icon={Users} label="Students taught" value={ins.students_count} tone="violet" />
            <StatCard icon={Star} label="Average rating" value={ins.rating ? Number(ins.rating).toFixed(1) : 'New'} tone="amber" />
          </div>
          <div className="card"><h3>Biography</h3><p className="muted mb-0">{ins.bio}</p></div>
          <div>
            <h2 style={{ fontSize: '1.5rem' }}>Courses by {ins.name.split(' ')[0]}</h2>
            {ins.courses.length ? <div className="grid grid-3 mt-4">{ins.courses.map((c) => <CourseCard key={c.id} course={c} />)}</div> : <EmptyState title="No published courses yet" />}
          </div>
          <div className="card stack">
            <div className="card-head mb-0"><h3>Student reviews</h3><RatingStars value={ins.rating} count={ins.reviews_count} /></div>
            {!ins.reviews.length && <p>No reviews yet.</p>}
            {ins.reviews.map((review) => (
              <article key={review.id}>
                <div className="row">
                  <Avatar name={review.student.name} src={review.student.avatar} size={34} />
                  <strong>{review.student.name}</strong>
                  <RatingStars value={review.rating} />
                </div>
                <p>{review.comment}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
