import { Link } from 'react-router-dom';
import { Avatar, RatingStars } from '../../common';
import ScrollReveal from './ScrollReveal';

export default function Testimonials({ reviews = [] }) {
  if (!reviews.length) return null;
  return (
    <section className="lh-section" id="reviews" aria-labelledby="lh-reviews-title">
      <div className="lh-container">
        <ScrollReveal className="lh-head">
          <span className="lh-eyebrow lh-mono" data-reveal>Student reviews</span>
          <h2 id="lh-reviews-title" data-reveal>Freelancers who <em className="lh-serif">levelled up.</em></h2>
        </ScrollReveal>
        <ScrollReveal className="lh-quotes">
          {reviews.slice(0, 6).map((r) => (
            <figure key={r.id} className="lh-quote" data-reveal>
              <RatingStars value={r.rating} showValue={false} size={13} />
              <blockquote>{r.comment}</blockquote>
              <figcaption>
                <Avatar src={r.student?.avatar} name={r.student?.name} size={34} />
                <div>
                  <strong>{r.student?.name}</strong>
                  <Link to={`/courses/${r.course.id}`} className="lh-mono">{r.course.title}</Link>
                </div>
              </figcaption>
            </figure>
          ))}
        </ScrollReveal>
      </div>
    </section>
  );
}
