import { useEffect, useRef, useState } from 'react';
import { LayoutDashboard, BookOpen, ClipboardCheck, BarChart3, Lightbulb, Receipt } from 'lucide-react';
import ScrollReveal from './ScrollReveal';

const NAV = [
  { icon: LayoutDashboard, label: 'Dashboard' },
  { icon: BookOpen, label: 'My courses' },
  { icon: ClipboardCheck, label: 'Assessments' },
  { icon: BarChart3, label: 'Results' },
  { icon: Lightbulb, label: 'AI Advisor' },
  { icon: Receipt, label: 'Purchases' },
];

const POINTS = [
  { key: 'courses', title: 'Pick up where you left off', text: 'Every enrolled course shows your progress and the next lesson to watch.' },
  { key: 'results', title: 'See every result', text: 'Quiz scores and graded assignments, with your instructor’s feedback attached.' },
  { key: 'activity', title: 'Keep a steady rhythm', text: 'Your learning activity at a glance, so a busy week never turns into a lost month.' },
];

const PROGRESS = [72, 45, 18];
const WEEK = [['Mon', 30], ['Tue', 52], ['Wed', 40], ['Thu', 68], ['Fri', 58], ['Sat', 86]];

export default function DashboardPreview({ courses = [] }) {
  const rootRef = useRef(null);
  const [inView, setInView] = useState(false);
  const [focus, setFocus] = useState(0);
  const [hold, setHold] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.35 });
    observer.observe(rootRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!inView || hold || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const timer = setTimeout(() => setFocus((f) => (f + 1) % POINTS.length), 3800);
    return () => clearTimeout(timer);
  }, [inView, hold, focus]);

  const titles = courses.slice(0, 3).map((c) => c.title);
  const active = POINTS[focus].key;

  return (
    <section className="lh-section" id="workspace" aria-labelledby="lh-dash-title">
      <div ref={rootRef} className={`lh-container lh-dash-grid ${inView ? 'is-in' : ''}`}>
        <ScrollReveal className="lh-dash-text">
          <span className="lh-eyebrow lh-mono" data-reveal>Your workspace</span>
          <h2 id="lh-dash-title" data-reveal>One place for courses, results and <em className="lh-serif">momentum.</em></h2>
          <ul className="lh-dash-points" data-reveal>
            {POINTS.map((p, i) => (
              <li key={p.key}>
                <button type="button" className={`lh-dash-point ${focus === i ? 'is-active' : ''}`} aria-pressed={focus === i} onClick={() => { setFocus(i); setHold(true); }}>
                  <span className="lh-dash-point-bar" aria-hidden="true"><span key={`${focus}-${hold}`} className={focus === i && !hold ? 'is-running' : ''} /></span>
                  <strong>{p.title}</strong>
                  <span>{p.text}</span>
                </button>
              </li>
            ))}
          </ul>
        </ScrollReveal>

        <div className="lh-dash-window" data-focus={active} role="img" aria-label="Illustrative preview of the student dashboard with a sample learner">
          <div className="lh-ws-chrome">
            <span className="lh-ws-dots"><i /><i /><i /></span>
            <span className="lh-mono lh-ws-path">lancehub / student</span>
            <span className="lh-ws-tag lh-mono">Sample learner</span>
          </div>
          <div className="lh-dash-body">
            <nav className="lh-dash-nav" aria-hidden="true">
              {NAV.map((n, i) => <span key={n.label} className={i === 0 ? 'is-active' : ''}><n.icon size={14} />{n.label}</span>)}
            </nav>
            <div className="lh-dash-main">
              <div className="lh-dash-stats">
                <div><span className="lh-mono">In progress</span><strong>3</strong></div>
                <div><span className="lh-mono">Lessons done</span><strong>14</strong></div>
                <div><span className="lh-mono">Avg. score</span><strong>88%</strong></div>
              </div>

              <div className="lh-dash-panel" data-area="courses">
                <span className="lh-mono lh-dash-label">Continue learning</span>
                {(titles.length ? titles : ['Course one', 'Course two', 'Course three']).map((t, i) => (
                  <div key={t} className="lh-dash-course">
                    <span className="lh-dash-course-title">{t}</span>
                    <span className="lh-dash-track"><span style={{ '--to': `${PROGRESS[i]}%`, '--d': `${0.2 + i * 0.15}s` }} /></span>
                    <span className="lh-mono">{PROGRESS[i]}%</span>
                  </div>
                ))}
              </div>

              <div className="lh-dash-split">
                <div className="lh-dash-panel" data-area="results">
                  <span className="lh-mono lh-dash-label">Latest results</span>
                  <div className="lh-dash-result"><span>Quiz · Pricing basics</span><b className="is-pass">9/10</b></div>
                  <div className="lh-dash-result"><span>Assignment · Proposal</span><b className="is-pass">92</b></div>
                  <div className="lh-dash-result"><span>Quiz · Negotiation</span><b>Pending</b></div>
                </div>
                <div className="lh-dash-panel" data-area="activity">
                  <span className="lh-mono lh-dash-label">Minutes this week</span>
                  <div className="lh-dash-bars">
                    {WEEK.map(([day, h], i) => (
                      <span key={day} className="lh-dash-bar" style={{ '--h': `${h}%`, '--d': `${0.25 + i * 0.08}s` }}>
                        <i /><small className="lh-mono">{day}</small>
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
