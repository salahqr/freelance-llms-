import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export default function ScrollReveal({ as: Tag = 'div', className = '', stagger = 0.08, y = 28, start = 'top 82%', children, ...props }) {
  const ref = useRef(null);

  useLayoutEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const root = ref.current;
    const context = gsap.context(() => {
      const marked = root.querySelectorAll('[data-reveal]');
      const targets = marked.length ? marked : [root];
      gsap.from(targets, {
        opacity: 0,
        y,
        duration: 0.9,
        ease: 'power3.out',
        stagger,
        scrollTrigger: { trigger: root, start, once: true },
      });
    }, root);
    return () => context.revert();
  }, [stagger, y, start]);

  return <Tag ref={ref} className={className} {...props}>{children}</Tag>;
}
