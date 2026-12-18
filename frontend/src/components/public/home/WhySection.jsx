import InView from './InView';
import { WHY_PHOTOS } from './coursePhotos';

const REASONS = [
  { title: 'Practical learning', text: 'Short, focused lessons built around the tasks you will do for real clients.' },
  { title: 'Technical skill development', text: 'Courses across web, mobile, data, design, cloud and security, from beginner to advanced.' },
  { title: 'Project-based experience', text: 'Assessments and graded submissions with instructor feedback turn lessons into portfolio work.' },
  { title: 'AI-powered guidance', text: 'An AI Freelance Advisor for pricing, proposals, client communication and portfolios.' },
  { title: 'Freelancing preparation', text: 'Dedicated freelancing content on finding clients, scoping work and running your own business.' },
];

export default function WhySection() {
  return (
    <section className="hm-section hm-why" aria-labelledby="hm-why-title">
      <div className="hm-wrap hm-why-grid">
        <InView className="hm-why-visual">
          <h2 id="hm-why-title" className="hm-display">Why<br /><span className="hm-accent-text">LanceHub?</span></h2>
          <figure className="hm-why-photo">
            <img src={WHY_PHOTOS.student.large} alt={WHY_PHOTOS.student.alt} loading="lazy" decoding="async" width="1200" height="900" />
          </figure>
          <figure className="hm-why-photo is-small">
            <img src={WHY_PHOTOS.team.large} alt={WHY_PHOTOS.team.alt} loading="lazy" decoding="async" width="1200" height="900" />
          </figure>
        </InView>
        <ol className="hm-why-list">
          {REASONS.map((reason, i) => (
            <InView as="li" key={reason.title} className="hm-why-item" delay={i * 80}>
              <span className="hm-why-index" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
              <div>
                <h3>{reason.title}</h3>
                <p>{reason.text}</p>
              </div>
            </InView>
          ))}
        </ol>
      </div>
    </section>
  );
}
