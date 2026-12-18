import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Pause, Play } from 'lucide-react';
import { useAuth } from '../../../hooks';
import { homePathFor } from '../../../utils/format';
import CourseOrbit from './CourseOrbit';
import CourseCounter from './CourseCounter';
import StudentCharacter from './StudentCharacter';
import { orbitSlots } from './coursePhotos';
import { useReducedMotion } from './motion';

export default function HeroSection({ courses, courseCount, loading }) {
  const { user } = useAuth();
  const reduced = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const slots = useMemo(() => orbitSlots(courses), [courses]);

  return (
    <section className="hm-hero" aria-labelledby="hm-hero-title">
      <div className="hm-hero-backdrop" aria-hidden="true" />
      <CourseOrbit slots={slots} paused={paused} reduced={reduced}>
        <StudentCharacter />
      </CourseOrbit>
      <CourseCounter value={courseCount} loading={loading} />
      <div className="hm-wrap hm-hero-copy">
        <h1 id="hm-hero-title" className="hm-hero-title">
          <span className="hm-line" style={{ '--i': 0 }}><span>Learn.</span></span>
          <span className="hm-line" style={{ '--i': 1 }}><span>Build.</span></span>
          <span className="hm-line" style={{ '--i': 2 }}><span className="hm-accent-text">Freelance.</span></span>
        </h1>
        <div className="hm-hero-side">
          <p>Develop real-world skills, build practical projects, and turn your knowledge into freelancing opportunities.</p>
          <div className="hm-hero-actions">
            <Link to={user ? homePathFor(user) : '/register'} className="btn btn-primary btn-lg">Get Started <ArrowRight size={18} /></Link>
            <Link to="/courses" className="btn btn-secondary btn-lg">Explore Courses</Link>
          </div>
        </div>
      </div>
      {!reduced && (
        <button type="button" className="hm-motion-toggle" onClick={() => setPaused((p) => !p)} aria-pressed={paused}>
          {paused ? <Play size={14} /> : <Pause size={14} />}
          <span>{paused ? 'Play gallery' : 'Pause gallery'}</span>
        </button>
      )}
    </section>
  );
}
