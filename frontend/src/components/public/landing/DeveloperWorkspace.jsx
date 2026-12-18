import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { BookOpen, PenLine, Rocket, Check, Lock, Play, Lightbulb, MessageSquareText, FileText, Award } from 'lucide-react';
import { formatDuration } from '../../../utils/format';

const STAGES = [
  { key: 'learn', label: 'Learn', icon: BookOpen },
  { key: 'build', label: 'Build', icon: PenLine },
  { key: 'freelance', label: 'Freelance', icon: Rocket },
];

const LOG = {
  learn: ['lesson.completed', 'Set up your business basics'],
  build: ['assignment.graded', 'Client proposal · 92 / 100'],
  freelance: ['advisor.answered', 'Handling a discount request'],
};

const PROPOSAL = [
  ['h', '# Proposal — Website refresh'],
  ['k', 'Client:   ', 'Northwind Studio'],
  ['k', 'Scope:    ', '3 pages · 2 revision rounds'],
  ['k', 'Timeline: ', '14 days, weekly check-ins'],
  ['k', 'Price:    ', 'JOD 450 · value-based'],
  ['c', '// Next: send with a short case study'],
];

const LINE_STARTS = PROPOSAL.map((_, i) => PROPOSAL.slice(0, i).reduce((sum, line) => sum + line.slice(1).join('').length, 0));

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function LearnPanel({ course }) {
  const lessons = [
    { title: 'Choose a focused niche', state: 'done' },
    { title: 'Set up your business basics', state: 'done' },
    { title: 'Price your first package', state: 'active' },
    { title: 'Plan your first 30 days', state: 'locked' },
  ];
  return (
    <div className="lh-ws-grid">
      <div className="lh-ws-card lh-ws-card--main">
        <span className="lh-mono lh-ws-label">Course</span>
        <h4 className="lh-ws-title">{course?.title ?? 'Freelancing Foundations'}</h4>
        {course && <p className="lh-ws-meta">{course.lessons_count} lessons · {formatDuration(course.duration_seconds)}</p>}
        <ul className="lh-ws-lessons">
          {lessons.map((l) => (
            <li key={l.title} className={`is-${l.state}`}>
              <span className="lh-ws-lesson-icon">{l.state === 'done' ? <Check size={12} /> : l.state === 'active' ? <Play size={11} /> : <Lock size={11} />}</span>
              <span>{l.title}</span>
              {l.state === 'active' && <span className="lh-mono lh-ws-time">08:12</span>}
            </li>
          ))}
        </ul>
      </div>
      <div className="lh-ws-card">
        <span className="lh-mono lh-ws-label">Course progress</span>
        <div className="lh-ws-big">62<small>%</small></div>
        <div className="lh-ws-bar"><span style={{ '--to': '62%' }} /></div>
        <div className="lh-ws-quiz">
          <Award size={15} />
          <div><strong>Quiz passed</strong><span>9 / 10 correct</span></div>
        </div>
      </div>
    </div>
  );
}

function BuildPanel() {
  const total = PROPOSAL.reduce((sum, line) => sum + line.slice(1).join('').length, 0);
  const [typed, setTyped] = useState(() => (reduceMotion() ? total : 0));

  useEffect(() => {
    if (typed >= total) return undefined;
    const timer = setTimeout(() => setTyped((t) => Math.min(total, t + 2)), 28);
    return () => clearTimeout(timer);
  }, [typed, total]);

  return (
    <div className="lh-ws-grid">
      <div className="lh-ws-card lh-ws-card--main lh-ws-editor">
        <div className="lh-ws-editor-tabs"><span className="is-active"><FileText size={12} /> proposal.md</span><span>brief.pdf</span></div>
        <pre className="lh-mono" aria-label="Proposal being written">
          {PROPOSAL.map(([kind, ...parts], i) => {
            const text = parts.join('');
            const shown = text.slice(0, Math.max(0, typed - LINE_STARTS[i]));
            const key = parts[0];
            return (
              <div key={key} className="lh-ws-line">
                <span className="lh-ws-ln">{i + 1}</span>
                <span className={`tok-${kind}`}>
                  {kind === 'k' ? <><span className="tok-key">{shown.slice(0, parts[0].length)}</span>{shown.slice(parts[0].length)}</> : shown}
                  {shown.length > 0 && shown.length < text.length && <i className="lh-caret" />}
                </span>
              </div>
            );
          })}
          {typed >= total && <i className="lh-caret lh-caret--end" />}
        </pre>
      </div>
      <div className="lh-ws-card">
        <span className="lh-mono lh-ws-label">Assignment</span>
        <h4 className="lh-ws-title sm">Write a client proposal</h4>
        <span className={`lh-ws-status ${typed >= total ? 'is-done' : ''}`}>{typed >= total ? 'Graded · 92 / 100' : 'Drafting…'}</span>
        <p className="lh-ws-feedback">“Clear scope and a confident price. Add one result from a past project.”</p>
        <span className="lh-mono lh-ws-sub">Instructor feedback</span>
      </div>
    </div>
  );
}

function FreelancePanel() {
  const checklist = ['Portfolio case study', 'Proposal template', 'Minimum rate calculated', 'Client onboarding email'];
  return (
    <div className="lh-ws-grid">
      <div className="lh-ws-card lh-ws-card--main lh-ws-chat">
        <span className="lh-mono lh-ws-label"><Lightbulb size={12} /> AI Freelance Advisor</span>
        <p className="lh-ws-bubble lh-ws-bubble--me">A client wants a 30% discount. How do I answer?</p>
        <p className="lh-ws-bubble">Keep your rate and offer a trade-off: a smaller scope, a longer timeline, or a retainer that earns the lower price.</p>
      </div>
      <div className="lh-ws-card">
        <span className="lh-mono lh-ws-label">Freelance ready</span>
        <ul className="lh-ws-checks">
          {checklist.map((item, i) => <li key={item} style={{ '--i': i }}><Check size={12} /> {item}</li>)}
        </ul>
      </div>
    </div>
  );
}

export default function DeveloperWorkspace({ course }) {
  const rootRef = useRef(null);
  const tiltRef = useRef(null);
  const [stage, setStage] = useState(0);
  const [paused, setPaused] = useState(false);
  const [log, setLog] = useState(() => [{ id: 0, stage: 'learn', time: '09:41' }]);

  useEffect(() => {
    if (paused || reduceMotion()) return undefined;
    const timer = setTimeout(() => selectStage((stage + 1) % STAGES.length), stage === 1 ? 6200 : 4600);
    return () => clearTimeout(timer);
  });

  function selectStage(next) {
    setStage(next);
    setLog((entries) => {
      const last = entries[entries.length - 1];
      const minutes = 41 + last.id + 1;
      return [...entries, { id: last.id + 1, stage: STAGES[next].key, time: `09:${String(minutes % 60).padStart(2, '0')}` }].slice(-3);
    });
  }

  useEffect(() => {
    const root = rootRef.current;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches || reduceMotion()) return undefined;
    const tilt = tiltRef.current;
    const rotateX = gsap.quickTo(tilt, 'rotationX', { duration: 0.9, ease: 'power3.out' });
    const rotateY = gsap.quickTo(tilt, 'rotationY', { duration: 0.9, ease: 'power3.out' });
    function onMove(event) {
      const box = root.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width;
      const y = (event.clientY - box.top) / box.height;
      rotateY((x - 0.5) * 7);
      rotateX((0.5 - y) * 5);
      tilt.style.setProperty('--px', `${x * 100}%`);
      tilt.style.setProperty('--py', `${y * 100}%`);
    }
    function onLeave() { rotateX(0); rotateY(0); }
    root.addEventListener('pointermove', onMove);
    root.addEventListener('pointerleave', onLeave);
    return () => {
      root.removeEventListener('pointermove', onMove);
      root.removeEventListener('pointerleave', onLeave);
      gsap.killTweensOf(tilt);
    };
  }, []);

  const active = STAGES[stage].key;

  return (
    <div
      ref={rootRef}
      className="lh-ws-wrap"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div ref={tiltRef} className="lh-ws-tilt">
        <div className="lh-ws lh-ws-panel" role="region" aria-label="LanceHub workspace preview (illustrative)">
          <div className="lh-ws-chrome">
            <span className="lh-ws-dots"><i /><i /><i /></span>
            <span className="lh-mono lh-ws-path">lancehub / workspace</span>
            <span className="lh-ws-tag lh-mono">Illustrative preview</span>
          </div>

          <div className="lh-ws-rail" role="tablist" aria-label="Learning stages">
            {STAGES.map((s, i) => (
              <button
                key={s.key}
                type="button"
                role="tab"
                aria-selected={stage === i}
                className={`lh-ws-stage ${stage === i ? 'is-active' : ''} ${i < stage ? 'is-done' : ''}`}
                onClick={() => selectStage(i)}
              >
                <span className="lh-ws-stage-dot"><s.icon size={14} /></span>
                {s.label}
              </button>
            ))}
            <span className="lh-ws-rail-line" aria-hidden="true"><span style={{ transform: `scaleX(${stage / (STAGES.length - 1)})` }} /></span>
          </div>

          <div className="lh-ws-body" role="tabpanel" aria-live="polite">
            <div key={active} className="lh-ws-swap">
              {active === 'learn' && <LearnPanel course={course} />}
              {active === 'build' && <BuildPanel />}
              {active === 'freelance' && <FreelancePanel />}
            </div>
          </div>

          <ul className="lh-ws-log lh-mono" aria-label="Recent activity (illustrative)">
            {log.map((entry) => (
              <li key={entry.id}>
                <span className="lh-ws-log-dot" />
                <span className="lh-ws-log-time">{entry.time}</span>
                <span className="lh-ws-log-event">{LOG[entry.stage][0]}</span>
                <span className="lh-ws-log-text">{LOG[entry.stage][1]}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="lh-ws-float lh-ws-float--a lh-ws-panel" aria-hidden="true">
          <MessageSquareText size={15} />
          <div><strong>Instructor feedback</strong><span>2 new comments</span></div>
        </div>
        <div className="lh-ws-float lh-ws-float--b lh-ws-panel" aria-hidden="true">
          <span className="lh-ws-ring" style={{ '--p': stage === 2 ? 100 : stage === 1 ? 78 : 62 }}><span>{stage === 2 ? 100 : stage === 1 ? 78 : 62}%</span></span>
          <div><strong>Path progress</strong><span>Learn → Build → Freelance</span></div>
        </div>
      </div>
    </div>
  );
}
