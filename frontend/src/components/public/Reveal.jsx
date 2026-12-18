import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export default function Reveal({ children, delay = 0, y = 24, className, as: Tag = 'div' }) {
  const ref = useRef(null);

  useLayoutEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const tween = gsap.from(ref.current, {
      opacity: 0,
      y,
      duration: 0.6,
      delay,
      ease: 'expo.out',
      scrollTrigger: { trigger: ref.current, start: 'top bottom-=60', once: true },
    });
    return () => { tween.scrollTrigger?.kill(); tween.revert(); };
  }, [delay, y]);

  return <Tag ref={ref} className={className}>{children}</Tag>;
}
