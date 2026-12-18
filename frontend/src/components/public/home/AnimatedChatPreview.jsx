import { useEffect, useRef, useState } from 'react';
import { Send, Sparkles } from 'lucide-react';
import { useInView, useReducedMotion } from './motion';

const SCRIPT = [
  { from: 'student', text: 'I want to become a freelance web developer. Where should I start?' },
  { from: 'advisor', text: 'Start with HTML, CSS, and JavaScript, then build practical projects and develop your freelance portfolio.' },
  { from: 'student', text: 'How should I price my first client project?' },
  { from: 'advisor', text: 'Estimate your hours, check typical market rates, and quote a fixed price with a clear scope and one round of revisions.' },
];

const TIMELINE = [
  { at: 400, shown: 1, typing: false },
  { at: 1100, shown: 1, typing: true },
  { at: 2600, shown: 2, typing: false },
  { at: 4000, shown: 3, typing: false },
  { at: 4700, shown: 3, typing: true },
  { at: 6200, shown: 4, typing: false },
];

export default function AnimatedChatPreview() {
  const ref = useRef(null);
  const inView = useInView(ref, { threshold: 0.4 });
  const reduced = useReducedMotion();
  const [step, setStep] = useState({ shown: 0, typing: false });

  useEffect(() => {
    if (!inView || reduced) return undefined;
    const timers = TIMELINE.map((s) => setTimeout(() => setStep({ shown: s.shown, typing: s.typing }), s.at));
    return () => timers.forEach(clearTimeout);
  }, [inView, reduced]);

  const shown = reduced ? SCRIPT.length : step.shown;
  const typing = !reduced && step.typing;

  return (
    <div className="hm-chat" ref={ref} aria-label="Example conversation with the AI Advisor">
      <div className="hm-chat-head">
        <span className="hm-chat-avatar" aria-hidden="true"><Sparkles size={16} /></span>
        <span>
          <strong>LanceHub AI Advisor</strong>
          <small>Illustrative preview</small>
        </span>
      </div>
      <ol className="hm-chat-log">
        {SCRIPT.map((message, i) => (
          <li key={message.text} className={`hm-bubble is-${message.from} ${i < shown ? 'is-shown' : ''}`} aria-hidden={i >= shown}>
            <span className="sr-only">{message.from === 'student' ? 'Student: ' : 'Advisor: '}</span>
            {message.text}
          </li>
        ))}
        <li className={`hm-bubble is-advisor hm-typing ${typing ? 'is-shown' : ''}`} aria-hidden="true"><i /><i /><i /></li>
      </ol>
      <div className="hm-chat-input" aria-hidden="true">
        <span>Ask about pricing, clients or your portfolio…</span>
        <span className="hm-chat-send"><Send size={16} /></span>
      </div>
    </div>
  );
}
