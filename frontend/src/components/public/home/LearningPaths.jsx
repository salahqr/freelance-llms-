import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import InView from './InView';

const STAGES = [
  { level: 'beginner', name: 'Beginner', title: 'Build your foundations', text: 'Start from zero with the core tools and habits every project depends on.' },
  { level: 'intermediate', name: 'Intermediate', title: 'Ship real projects', text: 'Apply what you know to complete, practical builds with real requirements.' },
  { level: 'advanced', name: 'Advanced', title: 'Master the craft', text: 'Take on specialised tools and harder problems that set professionals apart.' },
];

export default function LearningPaths({ courses, loading }) {
  const stages = STAGES.map((stage) => ({ ...stage, courses: courses.filter((c) => c.level === stage.level) })).filter((s) => loading || s.courses.length > 0);

  return (
    <section className="hm-section hm-paths" aria-labelledby="hm-paths-title">
      <div className="hm-wrap">
        <InView className="hm-section-head">
          <div>
            <p className="hm-eyebrow">Learning paths</p>
            <h2 id="hm-paths-title" className="hm-display">From first lesson<br /><span className="hm-accent-text">to client-ready.</span></h2>
          </div>
          <p className="hm-lead hm-paths-intro">Every course on LanceHub belongs to a level. Move through them in order and each stage builds on the last.</p>
        </InView>

        <ol className="hm-path-track">
          {stages.map((stage, i) => (
            <InView as="li" key={stage.level} className="hm-path" delay={i * 120}>
              <span className="hm-path-index" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
              <span className="hm-path-level">{stage.name}</span>
              <h3 className="hm-path-title">{stage.title}</h3>
              <p className="hm-path-text">{stage.text}</p>
              <ul className="hm-path-courses">
                {loading && <li className="hm-path-loading">Loading courses…</li>}
                {stage.courses.map((course) => (
                  <li key={course.id}>
                    <Link to={`/courses/${course.id}`}>{course.title}<ArrowRight size={16} aria-hidden="true" /></Link>
                  </li>
                ))}
              </ul>
            </InView>
          ))}
        </ol>
      </div>
    </section>
  );
}
