import { useEffect, useRef, useState } from 'react';

export function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Ease-out quart count-up, same curve as onboarding. */
export function useCountUp(target: number, requested = 400, active = true) {
  // Nothing in the product animates longer than 400ms (see styles/motion.css).
  const duration = Math.min(requested, 400);
  const reduce = prefersReducedMotion();
  const [value, setValue] = useState(reduce || !active ? target : 0);
  const valueRef = useRef(reduce || !active ? target : 0);

  useEffect(() => {
    if (!active || prefersReducedMotion()) {
      valueRef.current = target;
      setValue(target);
      return;
    }
    const from = 0;
    valueRef.current = from;
    setValue(from);
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - t) ** 4;
      const next = from + (target - from) * eased;
      valueRef.current = next;
      setValue(next);
      if (t < 1) frame = requestAnimationFrame(tick);
      else {
        valueRef.current = target;
        setValue(target);
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration, active]);

  return value;
}

export function formatMetricDisplay(template: string, animated: number) {
  if (Number.isNaN(animated)) return template;
  if (template.includes('%')) {
    const decimals = (template.match(/\.(\d+)/)?.[1] ?? '').length;
    const n = decimals > 0 ? animated.toFixed(decimals) : String(Math.round(animated));
    return `${n}%`;
  }
  if (template.includes('m ')) {
    const totalSec = Math.round(animated);
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${m}m ${String(s).padStart(2, '0')}s`;
  }
  if (/^\d+s$/.test(template.trim())) return `${Math.round(animated)}s`;
  if (template.includes('hrs')) return `${Math.round(animated).toLocaleString()} hrs`;
  return Math.round(animated).toLocaleString();
}

export function metricTarget(value: string): number {
  if (value.includes('%')) return Number(value.replace(/[^\d.]/g, ''));
  if (value.includes('m ')) {
    const match = value.match(/(\d+)m\s*(\d+)s/);
    if (!match) return 0;
    return Number(match[1]) * 60 + Number(match[2]);
  }
  if (/^\d+s$/.test(value.trim())) return Number(value.replace(/[^\d]/g, ''));
  if (value.includes('hrs')) return Number(value.replace(/[^\d]/g, ''));
  return Number(value.replace(/,/g, ''));
}
