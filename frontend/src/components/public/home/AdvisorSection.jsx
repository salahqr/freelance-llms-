import { Link } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import InView from './InView';
import AnimatedChatPreview from './AnimatedChatPreview';

const FEATURES = [
  'Pricing, quotes and proposal guidance',
  'Client communication and project scope',
  'Portfolio and personal branding advice',
  'Help applying your LanceHub lessons',
];

export default function AdvisorSection() {
  return (
    <section className="hm-section hm-advisor-section" aria-labelledby="hm-advisor-title">
      <div className="hm-wrap">
        <InView className="hm-advisor">
          <div className="hm-advisor-copy">
            <p className="hm-eyebrow">AI Freelance Advisor</p>
            <h2 id="hm-advisor-title" className="hm-display">
              <span>Your AI advisor.</span>
              <span className="hm-advisor-accent">Your next move.</span>
            </h2>
            <p className="hm-advisor-lead">Get personalized guidance to develop the right skills, build practical experience, and prepare for your freelancing career.</p>
            <ul className="hm-advisor-features">
              {FEATURES.map((feature) => <li key={feature}><Check size={18} aria-hidden="true" />{feature}</li>)}
            </ul>
            <Link to="/ai-assistant" className="btn btn-primary btn-lg">Chat with AI Advisor <ArrowRight size={18} /></Link>
          </div>
          <AnimatedChatPreview />
        </InView>
      </div>
    </section>
  );
}
