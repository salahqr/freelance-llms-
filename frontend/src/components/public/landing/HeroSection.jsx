import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { Button } from '../../common';
import DeveloperWorkspace from './DeveloperWorkspace';

const WORDS = [
  { text: 'Learn.', className: '' },
  { text: 'Build.', className: '' },
  { text: 'Freelance.', className: 'lh-serif lh-gradient-text' },
];

export default function HeroSection({ stats, course, hasFree }) {
  const rootRef = useRef(null);

  useLayoutEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const context = gsap.context(() => {
      gsap.timeline({ defaults: { ease: 'power3.out' } })
        .from('.lh-hero-badge', { opacity: 0, y: 14, duration: 0.6 })
        .from('.lh-hero-word > span', { yPercent: 110, opacity: 0, duration: 1, stagger: 0.12 }, '-=0.3')
        .from('.lh-hero-copy, .lh-hero-actions, .lh-hero-meta', { opacity: 0, y: 18, duration: 0.8, stagger: 0.1 }, '-=0.55')
        .from('.lh-ws-panel', { opacity: 0, y: 40, scale: 0.97, duration: 1.1, stagger: 0.14 }, 0.45);
    }, rootRef);
    return () => context.revert();
  }, []);

  return (
    <section ref={rootRef} className="lh-hero" aria-labelledby="lh-hero-title">
      <div className="lh-container lh-hero-grid">
        <div className="lh-hero-text">
          <p className="lh-hero-badge lh-mono">
            <span className="lh-pulse" aria-hidden="true" />
            Freelance academy
            {stats && <span className="lh-hero-badge-sep">/ {stats.courses} courses · {stats.lessons} lessons</span>}
          </p>

          <h1 id="lh-hero-title" className="lh-hero-title">
            {WORDS.map((w) => (
              <span key={w.text} className="lh-hero-word"><span className={w.className}>{w.text}</span></span>
            ))}
          </h1>

          <p className="lh-hero-copy">
            Learn the skills behind independent work, build real client deliverables in guided assignments,
            and step into freelancing with a portfolio, a proposal and a price you can defend.
          </p>

          <div className="lh-hero-actions">
            <Button to="/register" size="lg" iconRight={ArrowRight} className="lh-btn-glow">Get Started</Button>
            <Button to="/courses" size="lg" variant="secondary" iconRight={ArrowUpRight}>Explore Courses</Button>
          </div>

          <p className="lh-hero-meta lh-mono">{hasFree ? 'Free courses available · ' : ''}Learn at your own pace</p>
        </div>

        <DeveloperWorkspace course={course} />
      </div>
    </section>
  );
}
