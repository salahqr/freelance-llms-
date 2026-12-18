import { ArrowRight, Globe2, Wallet, Sparkles, BarChart3, Users, ShieldCheck, Wand2, ClipboardCheck, Clock } from 'lucide-react';
import { useDocumentTitle } from '../../hooks';
import { Button } from '../../components/common';
import Reveal from '../../components/public/Reveal';

const BENEFITS = [
  { icon: Globe2, title: 'Reach aspiring freelancers', text: 'Share your experience with learners building independent careers worldwide.' },
  { icon: Wallet, title: 'Earn from your expertise', text: 'Set a price for your courses and share your expertise through structured lessons.' },
  { icon: BarChart3, title: 'Clear insights', text: 'Follow student progress and assessment performance.' },
  { icon: Users, title: 'Engaged students', text: 'Review submissions, give feedback and build your reputation through reviews.' },
];
const REQUIREMENTS = ['Proven freelancing or client-service experience', 'Clear expertise in a freelancing skill (pricing, communication, branding…)', 'Ability to create structured lessons with practical examples', 'Commitment to timely, constructive student feedback'];
const PROCESS = [
  { title: 'Create your account', text: 'Register as an instructor and describe your specialization.' },
  { title: 'Application review', text: 'Our team reviews your profile and experience.' },
  { title: 'Get approved', text: 'Once approved, your instructor workspace unlocks.' },
  { title: 'Publish your course', text: 'Build lessons, generate assessments and go live.' },
];

export default function BecomeInstructor() {
  useDocumentTitle('Become an Instructor');
  return (
    <>
      <section className="ai-hero" style={{ textAlign: 'left' }}>
        <div className="ai-hero-glow" aria-hidden="true" />
        <div className="container grid grid-2" style={{ alignItems: 'center' }}>
          <Reveal>
            <span className="eyebrow">Teach on LanceHub</span>
            <h1 style={{ margin: '8px 0 16px' }}>Share what freelancing taught you.</h1>
            <p className="lead">Turn your real-world experience into structured courses that help the next generation of freelancers succeed.</p>
            <div className="row wrap mt-6"><Button to="/register?role=teacher" size="lg" iconRight={ArrowRight}>Apply as an instructor</Button><Button to="/login" size="lg" variant="secondary">Instructor login</Button></div>
          </Reveal>
          <Reveal delay={0.1} className="card stack" >
            <div className="row"><span className="ai-orb sm"><Wand2 size={15} /></span><strong>AI assessment generation</strong></div>
            <p className="small muted mb-0">Select a lesson to draft quiz questions, assignment instructions, rubrics and model answers.</p>
            {[[ClipboardCheck, 'You review and edit every question'], [ShieldCheck, 'Nothing is published without your approval'], [Clock, 'Draft assessments from existing lesson content']].map(([Icon, t]) => (
              <div key={t} className="row small"><Icon size={17} color="var(--color-primary-text)" />{t}</div>
            ))}
          </Reveal>
        </div>
      </section>
      <section className="section section-tint">
        <div className="container">
          <Reveal className="section-head center"><span className="eyebrow">Benefits</span><h2>Why teach on LanceHub</h2></Reveal>
          <div className="grid grid-4">{BENEFITS.map((b, i) => <Reveal key={b.title} delay={i * 0.05} className="card card-hover"><div className="bento-icon"><b.icon size={22} /></div><h3 className="mt-4" style={{ fontSize: '1.05rem' }}>{b.title}</h3><p className="small muted mb-0">{b.text}</p></Reveal>)}</div>
        </div>
      </section>
      <section className="section">
        <div className="container grid grid-2" style={{ gap: 48 }}>
          <Reveal>
            <span className="eyebrow">Requirements</span>
            <h2>Who we are looking for</h2>
            <ul className="check-list mt-4">{REQUIREMENTS.map((r) => <li key={r}>{r}</li>)}</ul>
          </Reveal>
          <Reveal delay={0.1}>
            <span className="eyebrow">Application process</span>
            <h2>How to apply</h2>
            <div className="stack mt-4">{PROCESS.map((p, i) => <div key={p.title} className="row top"><span className="number-badge">{i + 1}</span><div><h4 className="mb-0">{p.title}</h4><p className="small muted mb-0">{p.text}</p></div></div>)}</div>
          </Reveal>
        </div>
      </section>
      <section className="section-sm"><div className="container"><div className="cta-band"><div><h2><Sparkles size={26} style={{ verticalAlign: -3 }} /> Start teaching today</h2><p className="mb-0">Applications are reviewed before your instructor workspace is activated.</p></div><Button to="/register?role=teacher" size="lg" variant="secondary" iconRight={ArrowRight}>Apply now</Button></div></div></section>
    </>
  );
}
