import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { stage } from '../story.config';

/*
  The explainer is composed on a fixed 1280x720 stage and scaled to fit, like
  a video. Text stays real, selectable text; only the canvas scales.
*/
export function Stage({ children }: { children: ReactNode }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ scale: 1, left: 0, top: 0 });

  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const measure = () => {
      const { width, height } = el.getBoundingClientRect();
      const scale = Math.min(width / stage.width, height / stage.height);
      setFit({
        scale,
        left: (width - stage.width * scale) / 2,
        top: (height - stage.height * scale) / 2,
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={wrap} className="stage-wrap">
      <div
        className="stage"
        style={{
          width: stage.width,
          height: stage.height,
          transform: `translate(${fit.left}px, ${fit.top}px) scale(${fit.scale})`,
        }}
      >
        {children}
      </div>
    </div>
  );
}
