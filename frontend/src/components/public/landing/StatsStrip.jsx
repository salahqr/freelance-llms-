import { useEffect, useRef } from 'react';
import gsap from 'gsap';

export default function StatsStrip({ stats }) {
  const rootRef = useRef(null);

  const items = [
    { label: 'Courses', value: stats?.courses },
    { label: 'Lessons', value: stats?.lessons },
    { label: 'Instructors', value: stats?.instructors },
    { label: 'Students', value: stats?.students },
  ];

  useEffect(() => {
    if (!stats) return undefined;
    const numbers = rootRef.current.querySelectorAll('[data-count]');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tweens = [];
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      numbers.forEach((el) => {
        const counter = { v: 0 };
        tweens.push(gsap.to(counter, { v: Number(el.dataset.count), duration: reduce ? 0 : 1.6, ease: 'power2.out', onUpdate: () => { el.textContent = Math.round(counter.v); } }));
      });
    }, { threshold: 0.5 });
    observer.observe(rootRef.current);
    return () => {
      observer.disconnect();
      tweens.forEach((t) => t.kill());
      numbers.forEach((el) => { el.textContent = el.dataset.count; });
    };
  }, [stats]);

  return (
    <section ref={rootRef} className="lh-stats" aria-label="LanceHub in numbers">
      <ul className="lh-container lh-stats-list">
        {items.map((item) => (
          <li key={item.label}>
            <strong data-count={item.value ?? 0}>{item.value ?? '—'}</strong>
            <span className="lh-mono">{item.label}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
