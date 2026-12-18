import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

const SPIN_SPEED = 6;
const TILT = 14;
const DEPTH = 120;
const LAUNCH_DELAY = 0.2;
const LAUNCH_DURATION = 1.75;

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const smooth = (t) => t * t * (3 - 2 * t);
const easeInOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const wrap = (deg) => ((((deg + 180) % 360) + 360) % 360) - 180;
const visibility = (deg, limit) => clamp((limit - Math.abs(wrap(deg))) / 20);

function measure(stage, count) {
  const w = stage.clientWidth;
  const h = stage.clientHeight;
  const compact = w < 900;
  const r = compact ? Math.min(w * 0.4, h * 0.62) : Math.min(w * 0.36, h * 0.64);
  const k = compact ? 0.82 : 0.8;
  const perimeter = 2 * Math.PI * Math.sqrt((r * r + (r * k) ** 2) / 2);
  const pw = (perimeter / count) * (compact ? 1.6 : 1.25);
  const ph = pw * 0.72;
  const cy = h * (compact ? 0.04 : 0.12) + ph / 2 + r * k;
  return { r, k, cx: w / 2, cy, pw, ph, limit: !compact && w < 1200 ? 88 : 96 };
}

export default function CourseOrbit({ slots, paused, reduced, children }) {
  const stageRef = useRef(null);
  const ringRef = useRef(null);
  const panelRefs = useRef([]);
  const pausedRef = useRef(paused);
  const holdRef = useRef(false);
  const count = slots.length;

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    const stage = stageRef.current;
    const ring = ringRef.current;
    const host = stage.parentElement;
    const gap = 360 / count;
    const base = Array.from({ length: count }, (_, i) => gap * i);
    const sweep = base.map((deg) => wrap(deg) + 180 || 360);
    const finalAngle = sweep.map((s) => s - 180);
    const rank = sweep.map((s) => Math.round((360 - s) / gap));

    let geo = measure(stage, count);
    const applyGeometry = () => {
      geo = measure(stage, count);
      stage.style.setProperty('--orbit-cx', `${geo.cx}px`);
      stage.style.setProperty('--orbit-cy', `${geo.cy}px`);
      stage.style.setProperty('--orbit-ry', `${geo.r * geo.k}px`);
      ring.style.setProperty('--panel-w', `${geo.pw}px`);
      ring.style.setProperty('--panel-h', `${geo.ph}px`);
      stage.style.perspectiveOrigin = `${geo.cx}px ${geo.cy}px`;
    };
    applyGeometry();
    const resizeObserver = new ResizeObserver(applyGeometry);
    resizeObserver.observe(stage);

    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const onPointerMove = (event) => {
      const box = host.getBoundingClientRect();
      pointer.tx = clamp(((event.clientX - box.left) / box.width) * 2 - 1, -1, 1);
      pointer.ty = clamp(((event.clientY - box.top) / box.height) * 2 - 1, -1, 1);
    };
    const onPointerLeave = () => { pointer.tx = 0; pointer.ty = 0; };
    if (finePointer && !reduced) {
      host.addEventListener('pointermove', onPointerMove);
      host.addEventListener('pointerleave', onPointerLeave);
    }

    let onScreen = true;
    const visibilityObserver = new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; });
    visibilityObserver.observe(stage);

    const hidden = [];
    let spin = 0;
    let speed = 0;
    let first;
    let last;
    let frame;

    const place = (el, angle, radius, scale, tilt, opacity) => {
      const rad = (angle * Math.PI) / 180;
      const x = geo.cx + radius * Math.sin(rad) - geo.pw / 2;
      const y = geo.cy - radius * geo.k * Math.cos(rad) - geo.ph / 2;
      const z = -Math.cos(rad) * DEPTH * (radius / geo.r);
      const rotation = (Math.atan2(geo.k * Math.sin(rad), Math.cos(rad)) * 180) / Math.PI;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) rotate(${rotation.toFixed(2)}deg) rotateX(${tilt.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
      el.style.opacity = opacity.toFixed(3);
    };

    const render = (now) => {
      frame = requestAnimationFrame(render);
      if (first === undefined) { first = now; last = now; }
      const t = reduced ? Infinity : (now - first) / 1000;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const launching = t < LAUNCH_DELAY + LAUNCH_DURATION;
      if (!onScreen && !launching) return;

      const target = launching || pausedRef.current || holdRef.current ? 0 : 1;
      speed += (target - speed) * Math.min(1, dt * (target ? 2.5 : 4));
      if (!target && speed < 0.02) speed = 0;
      if (!reduced) spin += SPIN_SPEED * speed * dt;
      pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 4);
      pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * 4);
      ring.style.transform = `translate3d(${(pointer.x * 14).toFixed(2)}px, ${(pointer.y * 8).toFixed(2)}px, 0)`;
      stage.style.setProperty('--orbit-px', pointer.x.toFixed(3));
      stage.style.setProperty('--orbit-py', pointer.y.toFixed(3));

      const head = 360 * easeInOut(clamp((t - LAUNCH_DELAY) / LAUNCH_DURATION));

      for (let i = 0; i < count; i += 1) {
        const el = panelRefs.current[i];
        if (!el) continue;
        let opacity;

        if (launching) {
          const travelled = clamp(head - rank[i] * gap, 0, sweep[i]);
          const progress = travelled / sweep[i];
          const grow = smooth(clamp(travelled / Math.min(150, sweep[i])));
          const angle = finalAngle[i] - sweep[i] + travelled;
          const side = angle > 0 ? visibility(angle, geo.limit) : finalAngle[i] < 0 ? 1 + (visibility(finalAngle[i], geo.limit) - 1) * progress ** 2 : 1;
          opacity = clamp(travelled / 10) * side;
          place(el, angle, geo.r * (0.08 + 0.92 * grow), 0.35 + 0.65 * grow, TILT + (1 - grow) * 60, opacity);
        } else {
          const angle = base[i] + spin;
          opacity = visibility(angle, geo.limit);
          place(el, angle, geo.r, 1, TILT, opacity);
        }

        const isHidden = opacity < 0.35;
        if (hidden[i] !== isHidden) {
          hidden[i] = isHidden;
          el.tabIndex = isHidden ? -1 : 0;
          el.setAttribute('aria-hidden', String(isHidden));
          el.style.pointerEvents = isHidden ? 'none' : '';
        }
      }
    };
    frame = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      host.removeEventListener('pointermove', onPointerMove);
      host.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [count, reduced]);

  const hold = () => { holdRef.current = true; };
  const release = () => { holdRef.current = false; };

  return (
    <div className="hm-stage" ref={stageRef}>
      <div className="hm-orbit" ref={ringRef}>
        {slots.map((slot, i) => (
          <Link
            key={slot.key}
            ref={(el) => { panelRefs.current[i] = el; }}
            to={slot.course ? `/courses/${slot.course.id}` : '/courses'}
            className="hm-panel"
            aria-label={slot.course ? `View course: ${slot.course.title}` : 'Browse all courses'}
            onMouseEnter={hold}
            onMouseLeave={release}
            onFocus={hold}
            onBlur={release}
          >
            <span className="hm-panel-card">
              <img src={slot.photo.small} alt="" width="480" height="360" decoding="async" draggable="false" />
              <span className="hm-panel-label">{slot.course ? slot.course.title : 'Explore courses'}</span>
            </span>
          </Link>
        ))}
      </div>
      {children}
    </div>
  );
}
