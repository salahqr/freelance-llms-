import { useCountUp } from './motion';

export default function CourseCounter({ value, loading }) {
  const shown = useCountUp(value, { start: value != null, duration: 1700, delay: 150 });
  const unavailable = !loading && value == null;
  const status = unavailable ? 'Course count unavailable' : value == null ? 'Loading course count' : `${value} published courses`;

  return (
    <div className="hm-counter">
      <span className="hm-counter-num" aria-hidden="true">{unavailable || value == null ? '--' : String(shown).padStart(2, '0')}</span>
      <span className="hm-counter-label" aria-hidden="true">Published<br />courses</span>
      <span className="sr-only" role="status">{status}</span>
    </div>
  );
}
