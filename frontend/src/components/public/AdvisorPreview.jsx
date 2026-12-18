import { useNavigate } from 'react-router-dom';
import { Lightbulb, SendHorizontal } from 'lucide-react';
import { useAuth } from '../../hooks';
import './AdvisorPreview.css';

const QUESTIONS = [
  'A client keeps asking for revisions beyond what we agreed. How should I respond?',
  'How should I price my first logo design package?',
  'How do I write a proposal that stands out on a freelance platform?',
  'A client is 30 days late on an invoice. What should I say?',
  'How can I say no to a project without losing the client?',
];

export default function AdvisorPreview({ compact }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isStudent = user?.role === 'student';

  const open = (question) => {
    const target = `/student/ai-assistant${question ? `?ask=${encodeURIComponent(question)}` : ''}`;
    navigate(isStudent ? target : '/login', { state: isStudent ? undefined : { from: target } });
  };

  return (
    <div className={`advisor-chat ${compact ? 'compact' : ''}`}>
      <div className="advisor-chat-head">
        <div className="row"><span className="ai-orb sm"><Lightbulb size={15} /></span><div className="strong small">LanceHub Freelance Advisor</div></div>
      </div>
      <div className="advisor-chat-body">
        <div className="advisor-chat-empty"><Lightbulb size={22} /><p className="small muted mb-0">Pick a question to start, or write your own. Your conversations are saved in your student dashboard.</p></div>
      </div>
      <div className="advisor-chat-prompts">
        {QUESTIONS.slice(0, compact ? 3 : 5).map((q) => (
          <button key={q} type="button" className="prompt-chip" onClick={() => open(q)}>{q}</button>
        ))}
      </div>
      <button type="button" className="advisor-chat-input" onClick={() => open()}>
        <span className="muted small">{isStudent ? 'Ask the advisor anything about freelancing…' : 'Log in as a student to ask your own questions…'}</span><SendHorizontal size={18} />
      </button>
    </div>
  );
}
