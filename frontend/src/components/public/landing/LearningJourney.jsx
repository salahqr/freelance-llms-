import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, Check, FolderKanban, Send, BookOpen, ClipboardCheck, Rocket } from 'lucide-react';
import AnimatedConnections from './AnimatedConnections';
import ScrollReveal from './ScrollReveal';

function MiniLesson() {
  return (
    <div className="lh-mini lh-mini-lesson">
      <div className="lh-mini-player"><Play size={14} /><span className="lh-mini-scrub"><span /></span><span className="lh-mono">12:40</span></div>
      <span className="lh-mono lh-mini-cap">Video · Reading · Notes</span>
    </div>
  );
}

function MiniPractice() {
  return (
    <div className="lh-mini lh-mini-practice">
      <div className="lh-mini-row"><span className="lh-mini-check"><Check size={11} /></span>Quiz · 9 / 10</div>
      <div className="lh-mini-row"><span className="lh-mini-check"><Check size={11} /></span>Assignment submitted</div>
      <div className="lh-mini-row is-soft"><span className="lh-mini-check" />Instructor review</div>
    </div>
  );
}

function MiniPortfolio() {
  return (
    <div className="lh-mini lh-mini-portfolio">
      <span className="lh-mini-sheet" /><span className="lh-mini-sheet" />
      <div className="lh-mini-sheet is-front"><FolderKanban size={14} /><strong>Case study</strong><span>Problem → process → result</span></div>
    </div>
  );
}

function MiniFreelance() {
  return (
    <div className="lh-mini lh-mini-freelance">
      <div className="lh-mini-msg is-me"><Send size={11} /> Proposal sent</div>
      <div className="lh-mini-msg">“Looks great — let’s start Monday.”</div>
    </div>
  );
}

const STAGES = [
  { icon: BookOpen, title: 'Learn the skills', text: 'Short video lessons and readings from working freelancers, one practical skill at a time.', Mini: MiniLesson },
  { icon: ClipboardCheck, title: 'Practise and build', text: 'Quizzes check what stuck; assignments turn it into real deliverables an instructor reviews.', Mini: MiniPractice },
  { icon: FolderKanban, title: 'Shape your portfolio', text: 'Turn finished work into case studies that show clients how you think, not just what you made.', Mini: MiniPortfolio },
  { icon: Rocket, title: 'Start freelancing', text: 'Price with confidence, write proposals that win, and handle clients with the AI Advisor beside you.', Mini: MiniFreelance },
];

function useIsNarrow() {
  const [narrow, setNarrow] = useState(() => window.matchMedia('(max-width: 900px)').matches);
  useEffect(() => {
    const query = window.matchMedia('(max-width: 900px)');
    const onChange = () => setNarrow(query.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);
  return narrow;
}

export default function LearningJourney() {
  const trackRef = useRef(null);
  const narrow = useIsNarrow();
  const [reached, setReached] = useState(0);

  const onProgress = useCallback((p) => {
    const count = Math.min(STAGES.length, Math.floor(p * STAGES.length + 0.35));
    setReached((current) => (current === count ? current : count));
  }, []);

  return (
    <section className="lh-section" id="journey" aria-labelledby="lh-journey-title">
      <div className="lh-container">
        <ScrollReveal className="lh-head">
          <span className="lh-eyebrow lh-mono" data-reveal>Learning journey</span>
          <h2 id="lh-journey-title" data-reveal>From first lesson to <em className="lh-serif">first client.</em></h2>
          <p data-reveal>Four stages, one continuous path. Every course on LanceHub moves you a step further along it.</p>
        </ScrollReveal>

        <div ref={trackRef} className={`lh-journey ${narrow ? 'is-vertical' : ''}`}>
          <AnimatedConnections trigger={trackRef} vertical={narrow} onProgress={onProgress} />
          <ol className="lh-journey-list">
            {STAGES.map((s, i) => (
              <li key={s.title} className={`lh-journey-stage ${i < reached ? 'is-lit' : ''}`}>
                <span className="lh-journey-node"><s.icon size={18} /></span>
                <div className="lh-journey-card">
                  <span className="lh-mono lh-journey-step">0{i + 1}</span>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                  <s.Mini />
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
