import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ArrowUpRight, BadgeCheck } from 'lucide-react';
import ScrollReveal from './ScrollReveal';

const OUTCOMES = ['Portfolio with two case studies', 'Proposal template that wins', 'A rate you can explain', 'Client onboarding plan'];

export default function FreelancePrep({ courses = [] }) {
  const rootRef = useRef(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setInView(true); observer.disconnect(); }
    }, { threshold: 0.3 });
    observer.observe(rootRef.current);
    return () => observer.disconnect();
  }, []);

  const skills = courses.slice(0, 5);

  return (
    <section className="lh-section" id="freelance" aria-labelledby="lh-prep-title">
      <div className="lh-container">
        <ScrollReveal className="lh-head">
          <span className="lh-eyebrow lh-mono" data-reveal>Freelancing preparation</span>
          <h2 id="lh-prep-title" data-reveal>Knowledge becomes <em className="lh-serif">client‑ready work.</em></h2>
          <p data-reveal>Each skill course feeds the same goal: a professional you can put in front of a client with confidence.</p>
        </ScrollReveal>

        <div ref={rootRef} className={`lh-prep ${inView ? 'is-in' : ''}`}>
          <ul className="lh-prep-skills">
            {skills.map((c, i) => (
              <li key={c.id} style={{ '--i': i }}>
                <Link to={`/courses/${c.id}`} className="lh-prep-skill">
                  <span className="lh-mono">{String(i + 1).padStart(2, '0')}</span>
                  <span className="lh-prep-skill-title">{c.title}</span>
                  <ArrowUpRight size={15} />
                </Link>
              </li>
            ))}
          </ul>

          <svg className="lh-prep-flow" viewBox="0 0 200 400" preserveAspectRatio="none" aria-hidden="true">
            {skills.map((c, i) => {
              const y = 40 + i * (320 / Math.max(1, skills.length - 1));
              return <path key={c.id} d={`M 0 ${y} C 90 ${y}, 110 200, 200 200`} style={{ '--i': i }} />;
            })}
          </svg>

          <div className="lh-prep-card" role="img" aria-label="Illustrative freelance-ready profile">
            <div className="lh-prep-card-head">
              <BadgeCheck size={20} />
              <div><strong>Freelance-ready profile</strong><span className="lh-mono">Illustrative preview</span></div>
            </div>
            <ul>
              {OUTCOMES.map((o, i) => <li key={o} style={{ '--i': i }}><span><Check size={12} /></span>{o}</li>)}
            </ul>
            <div className="lh-prep-meter"><span className="lh-mono">Readiness</span><span className="lh-prep-meter-track"><span /></span></div>
          </div>
        </div>
      </div>
    </section>
  );
}
