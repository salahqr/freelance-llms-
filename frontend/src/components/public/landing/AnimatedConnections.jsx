import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const SHAPES = {
  horizontal: { box: [1000, 120], d: 'M 0 60 C 90 10, 160 110, 250 60 S 410 10, 500 60 S 660 110, 750 60 S 910 10, 1000 60' },
  vertical: { box: [40, 1000], d: 'M 20 0 C 36 80, 4 160, 20 250 S 36 420, 20 500 S 4 660, 20 760 S 36 900, 20 1000' },
};

export default function AnimatedConnections({ trigger, vertical = false, onProgress }) {
  const pathRef = useRef(null);
  const sparkRef = useRef(null);
  const shape = vertical ? SHAPES.vertical : SHAPES.horizontal;

  useLayoutEffect(() => {
    const path = pathRef.current;
    const spark = sparkRef.current;
    const length = path.getTotalLength();
    const [w, h] = shape.box;
    path.style.strokeDasharray = `${length}`;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      path.style.strokeDashoffset = '0';
      onProgress?.(1);
      return undefined;
    }

    path.style.strokeDashoffset = `${length}`;
    const st = ScrollTrigger.create({
      trigger: trigger.current,
      start: 'top 72%',
      end: 'bottom 62%',
      scrub: 0.6,
      onUpdate: (self) => {
        const p = self.progress;
        path.style.strokeDashoffset = `${length * (1 - p)}`;
        const point = path.getPointAtLength(length * p);
        spark.style.left = `${(point.x / w) * 100}%`;
        spark.style.top = `${(point.y / h) * 100}%`;
        spark.style.opacity = p > 0.01 && p < 0.99 ? '1' : '0';
        onProgress?.(p);
      },
    });
    return () => st.kill();
  }, [trigger, shape, onProgress]);

  return (
    <div className={`lh-connect ${vertical ? 'is-vertical' : ''}`} aria-hidden="true">
      <svg viewBox={`0 0 ${shape.box[0]} ${shape.box[1]}`} preserveAspectRatio="none">
        <defs>
          <linearGradient id={`lh-connect-${vertical ? 'v' : 'h'}`} x1="0" y1="0" x2={vertical ? '0' : '1'} y2={vertical ? '1' : '0'}>
            <stop offset="0" stopColor="#4F46E5" />
            <stop offset="0.6" stopColor="#8B5CF6" />
            <stop offset="1" stopColor="#C4B5FD" />
          </linearGradient>
        </defs>
        <path d={shape.d} className="lh-connect-track" />
        <path ref={pathRef} d={shape.d} className="lh-connect-line" stroke={`url(#lh-connect-${vertical ? 'v' : 'h'})`} />
      </svg>
      <span ref={sparkRef} className="lh-connect-spark" />
    </div>
  );
}
