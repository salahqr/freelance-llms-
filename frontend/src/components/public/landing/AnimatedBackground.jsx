import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import LightRibbons from './LightRibbons';

export default function AnimatedBackground() {
  const glowRef = useRef(null);
  const stateRef = useRef({ mx: 0, my: 0, scroll: 0, intensity: 0, reveal: 0, intro: 0 });

  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hasMouse = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const glow = glowRef.current;
    const state = stateRef.current;

    function applyIntensity() {
      const heroFade = Math.min(state.scroll, 1);
      state.intensity = state.intro * (1 - heroFade * 0.42);
    }

    function onScroll() {
      state.scroll = window.scrollY / window.innerHeight;
      applyIntensity();
    }

    let intro;
    if (reduceMotion) {
      state.intro = 1;
      state.reveal = 1;
    } else {
      intro = gsap.timeline({ onUpdate: applyIntensity })
        .to(state, { reveal: 1, duration: 2.2, ease: 'power2.inOut' }, 0)
        .to(state, { intro: 1, duration: 2.6, ease: 'power1.out' }, 0.15);
    }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    let moveGlowX;
    let moveGlowY;
    function onPointerMove(event) {
      state.mx = event.clientX / window.innerWidth - 0.5;
      state.my = event.clientY / window.innerHeight - 0.5;
      moveGlowX(event.clientX);
      moveGlowY(event.clientY);
    }
    if (hasMouse && !reduceMotion) {
      moveGlowX = gsap.quickTo(glow, 'x', { duration: 1.1, ease: 'power3.out' });
      moveGlowY = gsap.quickTo(glow, 'y', { duration: 1.1, ease: 'power3.out' });
      window.addEventListener('pointermove', onPointerMove, { passive: true });
    }

    return () => {
      intro?.kill();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pointermove', onPointerMove);
      gsap.killTweensOf(glow);
    };
  }, []);

  return (
    <div className="lh-bg" aria-hidden="true">
      <div className="lh-bg-sticky">
        <div className="lh-bg-aura lh-bg-aura--a" />
        <div className="lh-bg-aura lh-bg-aura--b" />
        <LightRibbons stateRef={stateRef} />
        <div ref={glowRef} className="lh-bg-pointer" />
        <div className="lh-bg-grain" />
      </div>
    </div>
  );
}
