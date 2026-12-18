import { ArrowRight, MessageSquareText, BadgeDollarSign, Handshake, CalendarClock, ShieldAlert, FolderKanban, Lightbulb, BookOpen, History } from 'lucide-react';
import { useDocumentTitle, useAuth } from '../../hooks';
import { Button } from '../../components/common';
import AdvisorPreview from '../../components/public/AdvisorPreview';
import Reveal from '../../components/public/Reveal';

const CAPABILITIES = [
  { icon: ShieldAlert, title: 'Difficult clients', text: 'Calm, professional responses to tense situations and unreasonable requests.' },
  { icon: BadgeDollarSign, title: 'Pricing guidance', text: 'Work out rates, packages and how to present them confidently.' },
  { icon: Handshake, title: 'Negotiation', text: 'Prepare positions, handle budget objections and trade scope, not value.' },
  { icon: MessageSquareText, title: 'Proposals & messages', text: 'Structure proposals and client messages that are clear and persuasive.' },
  { icon: CalendarClock, title: 'Deadlines & scope', text: 'Communicate delays early and manage scope changes with change requests.' },
  { icon: FolderKanban, title: 'Portfolio advice', text: 'Choose the right work and turn it into persuasive case studies.' },
];

function Mascot() {
  return (
    <svg className="ai-mascot" viewBox="0 0 96 96" aria-hidden="true">
      <defs><radialGradient id="m-g" cx="35%" cy="30%"><stop offset="0" stopColor="#7FE3EA" /><stop offset="1" stopColor="#0097A7" /></radialGradient></defs>
      <circle cx="48" cy="48" r="44" fill="#E6F9FA" />
      <rect x="18" y="24" width="60" height="50" rx="22" fill="url(#m-g)" />
      <rect x="27" y="36" width="42" height="24" rx="12" fill="#081A31" />
      <circle cx="39" cy="48" r="4.5" fill="#A5F3FC"><animate attributeName="r" values="4.5;1;4.5" dur="4s" repeatCount="indefinite" begin="2s" /></circle>
      <circle cx="57" cy="48" r="4.5" fill="#A5F3FC"><animate attributeName="r" values="4.5;1;4.5" dur="4s" repeatCount="indefinite" begin="2s" /></circle>
      <line x1="48" y1="24" x2="48" y2="14" stroke="#0097A7" strokeWidth="3" strokeLinecap="round" />
      <circle cx="48" cy="12" r="4" fill="#00C2D1" />
    </svg>
  );
}

export default function AiAssistant() {
  useDocumentTitle('AI Freelance Assistant');
  const { user } = useAuth();
  const startTo = user?.role === 'student' ? '/student/ai-assistant' : user ? '/unauthorized' : '/register';
  return (
    <>
      <section className="ai-hero">
        <div className="ai-hero-glow" aria-hidden="true" />
        <div className="container">
          <Mascot />
          <h1>Never Freelance <span className="text-gradient">Alone.</span></h1>
          <p className="lead">Your AI Freelance Advisor gives practical, professional guidance on clients, pricing, proposals, negotiation and the everyday challenges of independent work.</p>
          <div className="row wrap" style={{ justifyContent: 'center' }}>
            <Button to={startTo} size="lg" icon={Lightbulb}>Start Chatting</Button>
            <Button to="/courses" size="lg" variant="secondary">Explore courses</Button>
          </div>
        </div>
      </section>
      <section className="section-sm">
        <div className="container ai-chat-wrap"><Reveal><AdvisorPreview /></Reveal></div>
      </section>
      <section className="section">
        <div className="container">
          <Reveal className="section-head center"><span className="eyebrow">Capabilities</span><h2>An advisor for real freelancing challenges</h2><p className="lead">Not a client roleplay simulator — practical guidance to help you act with confidence.</p></Reveal>
          <div className="grid grid-3">
            {CAPABILITIES.map((c, i) => (
              <Reveal key={c.title} delay={i * 0.05} className="card card-hover">
                <div className="bento-icon"><c.icon size={22} /></div>
                <h3 className="mt-4">{c.title}</h3>
                <p className="small muted mb-0">{c.text}</p>
              </Reveal>
            ))}
          </div>
          <div className="grid grid-2 mt-8">
            <div className="card row top"><BookOpen color="var(--color-primary-text)" style={{ flexShrink: 0 }} /><div><h4>Lesson-aware conversations</h4><p className="small muted mb-0">Students can start a conversation from any lesson to get advice tied to what they are learning.</p></div></div>
            <div className="card row top"><History color="var(--color-primary-text)" style={{ flexShrink: 0 }} /><div><h4>Saved conversation history</h4><p className="small muted mb-0">Rename, revisit and organise past conversations from the student dashboard.</p></div></div>
          </div>
          <div className="cta-band mt-8">
            <div><h2>Ready to ask your own questions?</h2><p className="mb-0">Create a free student account to start chatting with the advisor.</p></div>
            <Button to={startTo} size="lg" variant="secondary" iconRight={ArrowRight}>Start Chatting</Button>
          </div>
        </div>
      </section>
    </>
  );
}
