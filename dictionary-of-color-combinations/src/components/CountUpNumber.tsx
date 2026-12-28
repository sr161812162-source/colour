import { useEffect, useRef, useState } from 'react';

interface CountUpNumberProps {
  value: number;
  durationMs?: number;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function CountUpNumber({ value, durationMs = 700 }: CountUpNumberProps) {
  const spanRef = useRef<HTMLSpanElement | null>(null);
  const [displayValue, setDisplayValue] = useState<number>(() =>
    prefersReducedMotion() ? value : 0,
  );
  const hasAnimatedRef = useRef(prefersReducedMotion());

  useEffect(() => {
    if (hasAnimatedRef.current) {
      setDisplayValue(value);
      return;
    }

    const node = spanRef.current;
    if (!node) return;

    let rafId: number | null = null;

    const runAnimation = () => {
      if (hasAnimatedRef.current) return;
      hasAnimatedRef.current = true;
      let start: number | null = null;

      const step = (now: number) => {
        if (start === null) start = now;
        const elapsed = Math.max(0, now - start);
        const t = Math.min(1, elapsed / durationMs);
        const eased = 1 - Math.pow(1 - t, 3);
        setDisplayValue(Math.round(eased * value));
        if (t < 1) {
          rafId = window.requestAnimationFrame(step);
        }
      };

      rafId = window.requestAnimationFrame(step);
    };

    if (typeof IntersectionObserver === 'undefined') {
      runAnimation();
      return;
    }

    const rect = node.getBoundingClientRect();
    if (rect.top <= (window.innerHeight || document.documentElement.clientHeight)) {
      runAnimation();
      return () => {
        if (rafId !== null) window.cancelAnimationFrame(rafId);
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          runAnimation();
          observer.disconnect();
        }
      },
      { threshold: 0.2 },
    );

    observer.observe(node);

    return () => {
      observer.disconnect();
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [value, durationMs]);

  return (
    <span ref={spanRef} className="tabular-nums">
      {displayValue}
    </span>
  );
}
