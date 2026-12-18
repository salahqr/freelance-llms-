import { ArrowRight, GraduationCap } from 'lucide-react';
import { Button } from '../../common';
import ScrollReveal from './ScrollReveal';

const LINES = Array.from({ length: 14 }, (_, i) => i);

export default function CallToAction() {
  return (
    <section className="lh-section lh-section--cta" aria-labelledby="lh-cta-title">
      <div className="lh-container">
        <ScrollReveal className="lh-cta">
          <svg className="lh-cta-lines" viewBox="0 0 1200 400" preserveAspectRatio="none" aria-hidden="true">
            {LINES.map((i) => (
              <path key={i} d={`M -50 ${330 - i * 6} C 300 ${380 - i * 14}, 520 ${60 + i * 9}, 820 ${150 + i * 4} S 1150 ${40 + i * 10}, 1260 ${90 + i * 8}`} style={{ '--i': i }} />
            ))}
          </svg>
          <div className="lh-cta-content">
            <span className="lh-eyebrow lh-mono lh-eyebrow--light" data-reveal>Learn. Build. Freelance.</span>
            <h2 id="lh-cta-title" data-reveal>Your first client starts with <em className="lh-serif">your first lesson.</em></h2>
            <p data-reveal>Create a free account, enrol in a course and start building the skills clients pay for.</p>
            <div className="lh-cta-actions" data-reveal>
              <Button to="/register" size="lg" variant="secondary" iconRight={ArrowRight} className="lh-cta-primary">Get Started</Button>
              <Button to="/become-instructor" size="lg" variant="ghost" icon={GraduationCap} className="lh-cta-ghost">Teach on LanceHub</Button>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
