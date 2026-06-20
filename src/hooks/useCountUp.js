import { useEffect, useRef, useState } from 'react';

/**
 * Anime un nombre de 0 -> value (count-up) avec easing.
 */
export function useCountUp(value, { duration = 1100, decimals = 0, delay = 0 } = {}) {
  const [display, setDisplay] = useState(0);
  const fromRef = useRef(0);
  const rafRef = useRef(null);

  useEffect(() => {
    if (value == null || Number.isNaN(value)) {
      setDisplay(0);
      return;
    }
    const from = fromRef.current;
    const start = performance.now() + delay;
    const ease = (t) => 1 - Math.pow(1 - t, 3); // easeOutCubic

    const tick = (now) => {
      const t = Math.min(1, Math.max(0, (now - start) / duration));
      const v = from + (value - from) * ease(t);
      setDisplay(v);
      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        fromRef.current = value;
      }
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, duration, delay]);

  const factor = Math.pow(10, decimals);
  return Math.round(display * factor) / factor;
}
