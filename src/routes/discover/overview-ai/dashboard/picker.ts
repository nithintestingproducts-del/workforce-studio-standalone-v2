import { useCallback, useEffect, useRef, useState } from 'react';

/** What the person picked on the page: a short name for the chip, and the text inside it for context. */
export type Picked = { label: string; text: string };

const squash = (t: string) => t.replace(/\s+/g, ' ').trim();
const find = (target: EventTarget | null) => (target instanceof Element ? target.closest<HTMLElement>('[data-pick]') : null);

/**
 * Element picker. While it is on, moving over the page outlines the nearest element marked `data-pick`, one click picks it
 * (the click is swallowed, so a card does not also navigate), and Escape cancels. Anything inside `[data-pick-ui]`,
 * the Concierge panel, keeps working. The pick stays outlined until it is cleared.
 */
export function useElementPicker() {
  const [picking, setPicking] = useState(false);
  const [picked, setPicked] = useState<Picked | null>(null);
  const chosen = useRef<HTMLElement | null>(null);

  const clear = useCallback(() => {
    chosen.current?.removeAttribute('data-picked');
    chosen.current = null;
    setPicked(null);
  }, []);
  const start = useCallback(() => setPicking(true), []);
  const stop = useCallback(() => setPicking(false), []);

  useEffect(() => {
    if (!picking) return;
    let hover: HTMLElement | null = null;
    const setHover = (el: HTMLElement | null) => {
      if (el === hover) return;
      hover?.removeAttribute('data-pick-hover');
      el?.setAttribute('data-pick-hover', '');
      hover = el;
    };
    const move = (e: MouseEvent) => setHover((e.target as Element).closest('[data-pick-ui]') ? null : find(e.target));
    const click = (e: MouseEvent) => {
      if ((e.target as Element).closest('[data-pick-ui]')) return;
      e.preventDefault();
      e.stopPropagation();
      const el = find(e.target);
      if (!el) return;
      chosen.current?.removeAttribute('data-picked');
      el.setAttribute('data-picked', '');
      chosen.current = el;
      setPicked({ label: el.dataset.pick ?? 'Selection', text: squash(el.innerText).slice(0, 160) });
      setPicking(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      setPicking(false);
    };
    document.addEventListener('mousemove', move, true);
    document.addEventListener('click', click, true);
    document.addEventListener('keydown', key, true);
    document.documentElement.classList.add('is-picking');
    return () => {
      document.removeEventListener('mousemove', move, true);
      document.removeEventListener('click', click, true);
      document.removeEventListener('keydown', key, true);
      document.documentElement.classList.remove('is-picking');
      setHover(null);
    };
  }, [picking]);

  useEffect(() => () => { chosen.current?.removeAttribute('data-picked'); }, []);

  return { picking, picked, start, stop, clear };
}
