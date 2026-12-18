import { useEffect, useRef } from 'react';

const INDIGO = [79, 70, 229];
const VIOLET = [139, 92, 246];
const LAVENDER = [196, 181, 253];

const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

const BUNDLES = [
  { lines: 40, y: 0.56, slope: 0.6, curve: 2.4, amp: 0.05, freq: 1.3, pinch: 0.5, spreadL: 0.45, spreadR: 1.05, speed: 0.22, alpha: 1, width: 1 },
  { lines: 22, y: 0.64, slope: -0.18, curve: 0, amp: 0.12, freq: 0.9, pinch: 0.86, spreadL: 0.9, spreadR: 0.6, speed: 0.12, alpha: 0.45, width: 0.9 },
];

function lineColours(dark, lineScale) {
  return BUNDLES.map((bundle) => {
    const count = Math.max(10, Math.round(bundle.lines * lineScale));
    return Array.from({ length: count }, (_, k) => {
      const n = (k / (count - 1)) * 2 - 1;
      const edge = Math.abs(n);
      return {
        n,
        edge,
        colour: `rgb(${mix(mix(INDIGO, VIOLET, (n + 1) / 2), LAVENDER, dark ? 0.35 * (1 - edge) : 0)})`,
        alpha: (0.08 + 0.72 * (1 - edge) ** 2.5) * bundle.alpha * (dark ? 1.15 : 1),
      };
    });
  });
}

export default function LightRibbons({ stateRef, className = '' }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const state = stateRef.current;
    const ctx = canvas.getContext('2d');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const small = window.matchMedia('(max-width: 768px)').matches;

    const lineScale = small ? 0.55 : 1;
    const segments = small ? 36 : 60;
    const frameGap = small ? 1000 / 30 : 1000 / 60;
    const scale = small ? 0.6 : 0.75;

    let width = 0;
    let height = 0;
    let frame = 0;
    let lastDraw = 0;
    let dark = null;
    let colours = [];
    const smooth = { mx: 0, my: 0, scroll: 0 };

    function resize() {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.lineCap = 'round';
    }

    function drawBundle(bundle, index, time) {
      const reveal = state.reveal ?? 1;
      const pinch = bundle.pinch + smooth.mx * 0.05 * (index ? -1 : 1);
      const scrollPhase = smooth.scroll * (index ? -0.5 : 0.7);
      const lift = smooth.my * 0.04 + Math.sin(smooth.scroll * 0.9 + index) * 0.12 + (small ? 0.14 : 0);
      const breathe = 1 + Math.sin(time * 0.3 + index) * 0.12;
      const end = Math.round(segments * reveal);

      const centres = new Float32Array(end + 1);
      const fans = new Float32Array(end + 1);
      for (let s = 0; s <= end; s += 1) {
        const u = s / segments;
        centres[s] = bundle.y + lift
          + Math.sin(u * Math.PI * bundle.freq + time * bundle.speed + scrollPhase) * bundle.amp
          - (u - pinch) * bundle.slope
          + (u < pinch ? bundle.curve * (u - pinch) ** 2 : 0);
        fans[s] = (u < pinch ? bundle.spreadL : bundle.spreadR) * (0.015 + 1.8 * (u - pinch) ** 2) * breathe;
      }

      for (const line of colours[index]) {
        ctx.beginPath();
        for (let s = 0; s <= end; s += 1) {
          const u = s / segments;
          const wave = Math.sin(u * 7 + time * 0.5 + line.n * 2.4 + index) * 0.012 * (1 + line.edge * 1.5);
          const x = (u * 1.2 - 0.1) * width;
          const y = (centres[s] + line.n * fans[s] + wave) * height;
          if (s === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = line.colour;
        ctx.globalAlpha = Math.min(1, line.alpha * state.intensity);
        ctx.lineWidth = bundle.width * (line.edge < 0.15 ? 1.6 : 1);
        ctx.stroke();
        if (index === 0 && line.edge < 0.12) {
          ctx.globalAlpha *= 0.18;
          ctx.lineWidth = 7;
          ctx.stroke();
        }
      }
    }

    function draw(now) {
      const time = reduceMotion ? 12 : now / 1000;
      const isDark = document.documentElement.dataset.theme === 'dark';
      if (isDark !== dark) { dark = isDark; colours = lineColours(dark, lineScale); }

      smooth.mx += ((state.mx ?? 0) - smooth.mx) * 0.05;
      smooth.my += ((state.my ?? 0) - smooth.my) * 0.05;
      smooth.scroll += ((state.scroll ?? 0) - smooth.scroll) * 0.08;

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = dark ? 'lighter' : 'source-over';
      BUNDLES.forEach((bundle, i) => drawBundle(bundle, i, time));

      const knot = Math.min(0.9, Math.max(0.1, BUNDLES[0].pinch + smooth.mx * 0.05));
      const fade = ctx.createLinearGradient(0, 0, width, 0);
      fade.addColorStop(0, 'rgba(0,0,0,0)');
      fade.addColorStop(knot * 0.35, 'rgba(0,0,0,0.5)');
      fade.addColorStop(knot, 'rgba(0,0,0,1)');
      fade.addColorStop(0.92, 'rgba(0,0,0,0.75)');
      fade.addColorStop(1, 'rgba(0,0,0,0.1)');
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'destination-in';
      ctx.fillStyle = fade;
      ctx.fillRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'source-over';
    }

    function loop(now) {
      frame = requestAnimationFrame(loop);
      if (now - lastDraw < frameGap - 2) return;
      lastDraw = now;
      draw(now);
    }

    resize();
    const observer = new ResizeObserver(() => { resize(); if (reduceMotion) draw(0); });
    observer.observe(canvas);

    if (reduceMotion) draw(0);
    else frame = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [stateRef]);

  return <canvas ref={canvasRef} className={`lh-ribbons ${className}`} aria-hidden="true" />;
}
