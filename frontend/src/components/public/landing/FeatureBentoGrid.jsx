import { Link } from 'react-router-dom';
import { ArrowUpRight, Play, Lightbulb, FileCheck2, Check, ShieldCheck } from 'lucide-react';
import { Avatar } from '../../common';
import { formatPrice } from '../../../utils/format';
import ScrollReveal from './ScrollReveal';

function LessonsPreview() {
  const chapters = ['Intro', 'Find your niche', 'Set your rate', 'Practice'];
  return (
    <div className="lh-bento-ui lh-bento-player">
      <div className="lh-bento-screen">
        <span className="lh-bento-play"><Play size={18} /></span>
        <div className="lh-bento-wave" aria-hidden="true">{Array.from({ length: 28 }, (_, i) => <i key={i} style={{ '--h': `${20 + ((i * 37) % 70)}%`, '--d': `${(i % 7) * 0.12}s` }} />)}</div>
      </div>
      <div className="lh-bento-chapters">
        {chapters.map((c, i) => <span key={c} className={i === 2 ? 'is-active' : i < 2 ? 'is-done' : ''}>{c}</span>)}
      </div>
    </div>
  );
}

function QuizPreview() {
  const options = ['Lower your rate', 'Offer a smaller scope', 'Ignore the request'];
  return (
    <div className="lh-bento-ui lh-bento-quiz">
      <p>A client says your price is too high. Best first move?</p>
      {options.map((o, i) => <span key={o} className={`lh-bento-opt ${i === 1 ? 'is-right' : ''}`}>{i === 1 && <Check size={12} />}{o}</span>)}
    </div>
  );
}

function FeedbackPreview() {
  return (
    <div className="lh-bento-ui lh-bento-feedback">
      <div className="lh-bento-file"><FileCheck2 size={16} /><span>client-proposal.pdf</span><b className="lh-mono">92/100</b></div>
      <p>“Strong structure. Lead with the client’s goal before your process.”</p>
    </div>
  );
}

function AdvisorPreview() {
  return (
    <div className="lh-bento-ui lh-bento-advisor">
      <span className="lh-bento-bubble is-me">How do I follow up on a late invoice?</span>
      <span className="lh-bento-bubble">Stay friendly and specific: restate the amount, the due date and one clear next step.</span>
      <span className="lh-bento-typing" aria-hidden="true"><i /><i /><i /></span>
    </div>
  );
}

function ProgressPreview() {
  const bars = [38, 56, 44, 72, 64, 90];
  return (
    <div className="lh-bento-ui lh-bento-progress">
      <span className="lh-ws-ring lh-bento-ring" style={{ '--p': 82 }}><span>82%</span></span>
      <div className="lh-bento-bars">{bars.map((h, i) => <i key={i} style={{ '--h': `${h}%`, '--d': `${i * 0.08}s` }} />)}</div>
    </div>
  );
}

export default function FeatureBentoGrid({ instructors = [], courses = [] }) {
  const prices = [...new Set(courses.map((c) => formatPrice(c.price)))].slice(0, 4);

  return (
    <section className="lh-section" id="features" aria-labelledby="lh-features-title">
      <div className="lh-container">
        <ScrollReveal className="lh-head">
          <span className="lh-eyebrow lh-mono" data-reveal>Platform</span>
          <h2 id="lh-features-title" data-reveal>Everything between a lesson and <em className="lh-serif">a paid project.</em></h2>
          <p data-reveal>Each part of LanceHub covers one step of becoming a confident independent professional.</p>
        </ScrollReveal>

        <ScrollReveal className="lh-bento" stagger={0.07}>
          <article className="lh-tile lh-tile--lessons" data-reveal>
            <LessonsPreview />
            <div className="lh-tile-text"><h3>Video lessons &amp; readings</h3><p>Short, practical lessons you can pause, replay and pick up where you left off.</p></div>
          </article>

          <article className="lh-tile lh-tile--quiz" data-reveal>
            <div className="lh-tile-text"><h3>Quizzes that teach</h3><p>Instant results show what you know and what to revisit.</p></div>
            <QuizPreview />
          </article>

          <article className="lh-tile lh-tile--advisor" data-reveal>
            <div className="lh-tile-text"><span className="lh-mono lh-tile-kicker"><Lightbulb size={12} /> AI Freelance Advisor</span><h3>Advice the moment you need it</h3></div>
            <AdvisorPreview />
            <Link to="/ai-assistant" className="lh-tile-link">See the advisor <ArrowUpRight size={15} /></Link>
          </article>

          <article className="lh-tile lh-tile--feedback" data-reveal>
            <FeedbackPreview />
            <div className="lh-tile-text"><h3>Assignments with real feedback</h3><p>Submit work and get a grade and comments from your instructor.</p></div>
          </article>

          <article className="lh-tile lh-tile--progress" data-reveal>
            <ProgressPreview />
            <div className="lh-tile-text"><h3>Progress you can see</h3><p>Lessons, scores and results in one student dashboard.</p></div>
          </article>

          <article className="lh-tile lh-tile--people" data-reveal>
            <div className="lh-tile-text"><h3>Taught by working freelancers</h3><p>Instructors who work with real clients share what actually works.</p></div>
            <div className="lh-tile-avatars">
              {instructors.slice(0, 5).map((ins) => (
                <Link key={ins.id} to={`/instructors/${ins.id}`} className="lh-tile-person" title={ins.name}>
                  <Avatar src={ins.avatar} name={ins.name} size={44} />
                  <span>{ins.name.split(' ')[0]}</span>
                </Link>
              ))}
            </div>
            <Link to="/instructors" className="lh-tile-link">Meet the instructors <ArrowUpRight size={15} /></Link>
          </article>

          <article className="lh-tile lh-tile--access" data-reveal>
            <div className="lh-tile-text"><h3>Free and paid courses</h3><p>Start free, then enrol in paid courses with secure checkout.</p></div>
            <div className="lh-tile-prices">
              {prices.map((p) => <span key={p} className="lh-mono">{p}</span>)}
              <span className="lh-tile-secure"><ShieldCheck size={14} /> Secure checkout</span>
            </div>
          </article>
        </ScrollReveal>
      </div>
    </section>
  );
}
