import { useRef } from 'react';
import InView from './InView';
import { useCountUp, useInView } from './motion';

const ITEMS = [
  { key: 'courses', label: 'Published courses', note: 'Live on the platform and open for enrollment.' },
  { key: 'students', label: 'Registered learners', note: 'Students building skills on LanceHub.' },
  { key: 'instructors', label: 'Expert instructors', note: 'Approved professionals teaching what they do.' },
  { key: 'reviews', label: 'Course reviews', note: 'Ratings students left on LanceHub courses.' },
];

function Stat({ item, value, start }) {
  const shown = useCountUp(value, { start, duration: 1800 });
  return (
    <div className="hm-stat">
      <dt className="hm-stat-label">{item.label}</dt>
      <dd className="hm-stat-value">{value == null ? '—' : shown.toLocaleString()}</dd>
      <dd className="hm-stat-note">{item.note}</dd>
    </div>
  );
}

export default function NumbersSection({ stats }) {
  const ref = useRef(null);
  const inView = useInView(ref, { threshold: 0.35 });

  return (
    <section className="hm-section hm-numbers" aria-labelledby="hm-numbers-title">
      <div className="hm-wrap">
        <InView className="hm-numbers-head">
          <h2 id="hm-numbers-title" className="hm-display">
            <span>We build skills.</span>
            <span className="hm-accent-text">We create opportunities.</span>
          </h2>
          <p className="hm-lead">LanceHub connects learners with working professionals. These are live figures from the platform, not projections.</p>
        </InView>
        <hr className="hm-rule" />
        <dl className="hm-stats" ref={ref}>
          {ITEMS.map((item) => <Stat key={item.key} item={item} value={stats ? stats[item.key] ?? null : null} start={inView && !!stats} />)}
        </dl>
      </div>
    </section>
  );
}
