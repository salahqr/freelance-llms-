import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Target, Eye, GraduationCap, Plus, ArrowRight } from 'lucide-react';
import { useDocumentTitle } from '../../hooks';
import { Button } from '../../components/common';
import Reveal from '../../components/public/Reveal';

const FAQ = [
  ['Is LanceHub a freelance marketplace?', 'No. LanceHub is an education platform. We teach the professional skills behind freelancing — we do not connect clients with freelancers or host jobs.'],
  ['Do I need technical skills?', 'No. Our courses focus on freelancing itself: clients, pricing, proposals, negotiation, branding, portfolios and time management — useful for any service.'],
  ['How does the AI Freelance Advisor work?', 'Students can ask questions about real freelancing situations and receive structured guidance. Answers come from Google Gemini through the LanceHub server, using your conversation history.'],
  ['Are assessments graded by AI?', 'AI can suggest grades and feedback, but instructors always review, edit and approve the final grade.'],
  ['Can I get a refund?', 'Contact the LanceHub team with your course name and purchase reference to ask about a refund.'],
  ['How do I become an instructor?', 'Register with the Instructor role. Your application is reviewed, and your workspace unlocks once approved.'],
];

export default function About() {
  useDocumentTitle('About Us');
  const [open, setOpen] = useState(null);
  const { hash } = useLocation();

  useEffect(() => {
    if (hash !== '#faq') return undefined;
    const frame = window.requestAnimationFrame(() => {
      document.getElementById('faq')?.scrollIntoView();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [hash]);
  return (
    <>
      <section className="page-hero">
        <div className="container section-head" style={{ marginBottom: 0 }}>
          <span className="eyebrow">About LanceHub</span>
          <h1 style={{ fontSize: 'clamp(2rem,4vw,3rem)' }}>We help people build <span className="text-gradient">independent careers.</span></h1>
          <p className="lead mb-0">LanceHub combines expert-led courses, practical assessments and AI-powered guidance to teach the professional side of freelancing.</p>
        </div>
      </section>
      <section className="section-sm">
        <div className="container grid grid-3">
          {[[Target, 'Our mission', 'Make professional freelancing skills accessible to everyone and give learners a fair chance to build independent careers.'],
            [Eye, 'Our vision', 'A world where every freelancer works with confidence: fairly paid, clearly communicating and in control of their career.'],
            [GraduationCap, 'Educational goals', 'Teach practical, transferable skills through short lessons, realistic assignments and constructive feedback.']].map(([Icon, t, d], i) => (
            <Reveal key={t} delay={i * 0.06} className="card"><div className="bento-icon"><Icon size={22} /></div><h3 className="mt-4">{t}</h3><p className="muted mb-0">{d}</p></Reveal>
          ))}
        </div>
      </section>
      <section className="section section-tint">
        <div className="container grid grid-2" style={{ gap: 48, alignItems: 'center' }}>
          <Reveal>
            <span className="eyebrow">Platform benefits</span>
            <h2>Designed around how freelancers actually learn</h2>
            <ul className="check-list mt-4">
              <li>Short, focused lessons you can apply the same week</li>
              <li>Quizzes and assignments with instructor feedback</li>
              <li>Progress tracking across every course</li>
              <li>An AI Freelance Advisor for real situations</li>
              <li>Instructors with genuine freelancing experience</li>
            </ul>
          </Reveal>
          <Reveal delay={0.1} className="grid grid-2">
            {[['12', 'Freelancing topics'], ['4', 'Skill levels & stages'], ['24/7', 'AI guidance'], ['100%', 'Instructor-approved grades']].map(([v, l]) => (
              <div key={l} className="card" style={{ textAlign: 'center' }}><div className="stat-value text-gradient">{v}</div><div className="small muted">{l}</div></div>
            ))}
          </Reveal>
        </div>
      </section>
      <section className="section" id="faq" style={{ scrollMarginTop: 88 }}>
        <div className="container" style={{ maxWidth: 820 }}>
          <div className="section-head center"><span className="eyebrow">FAQ</span><h2>Frequently asked questions</h2></div>
          {FAQ.map(([q, a], i) => (
            <div key={q} className={`faq-item ${open === i ? 'open' : ''}`}>
              <button type="button" onClick={() => setOpen((current) => current === i ? null : i)} aria-expanded={open === i}>{q}<Plus size={20} aria-hidden="true" /></button>
              {open === i && <p>{a}</p>}
            </div>
          ))}
          <div className="row wrap mt-8" style={{ justifyContent: 'center' }}>
            <Button to="/register" iconRight={ArrowRight}>Get Started</Button>
            <Button to="/become-instructor" variant="secondary">Become an Instructor</Button>
          </div>
        </div>
      </section>
    </>
  );
}
