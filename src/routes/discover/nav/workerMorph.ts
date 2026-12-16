import type { MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { animate, stagger } from 'motion';

/**
 * Opening a worker from the Crew list. The worker's icon and name travel from the row you tap up to the top of the worker's sidebar and
 * settle into place while the card's white face fades in behind them, the status line and the worker's own pages follow them in, and the page on
 * the right stacks up block by block. Back plays the same thing in reverse: the icon and name fly back down into their row.
 *
 * It is a FLIP: the row is measured as it is tapped, the new page renders as usual, then each piece starts where the row was and plays
 * back to where it now is. So the swap never shows a cut, the sidebar you left is copied as it was and its contents fade out underneath
 * the new one while the icon moves (Apple's rule: one thing travels, everything else crossfades). Springs are critically damped, almost
 * no bounce, and exits are quicker than entrances. Only transform and opacity move. With reduced motion, everything simply appears.
 */
export const WORKER_MORPH = 'wk-card';

type Box = { left: number; top: number; width: number; height: number };
const box = (el: Element | null): Box | null => {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { left: r.left, top: r.top, width: r.width, height: r.height };
};

/**
 * Where a worker's icon is actually drawn inside its box. The icons differ in shape (a ticket is wider than it is tall) and are fitted
 * into square boxes in the list, so the box alone would make the icon jump in size when it travels to the 24px-high one at the top.
 */
const glyphBox = (el: Element | null): Box | null => {
  const outer = box(el);
  const img = el?.querySelector('img');
  if (!outer || !img || !img.naturalWidth || !img.naturalHeight) return outer;
  const r = img.getBoundingClientRect();
  const k = Math.min(r.width / img.naturalWidth, r.height / img.naturalHeight);
  const width = img.naturalWidth * k;
  const height = img.naturalHeight * k;
  return { left: r.left + (r.width - width) / 2, top: r.top + (r.height - height) / 2, width, height };
};

/** A morph waits this long for the new page to pick it up; after that it is dropped (the page was opened some other way). */
const FRESH_MS = 1200;
const SPRING = { type: 'spring', visualDuration: 0.5, bounce: 0.1 } as const;
/** How long the old sidebar's contents take to fade out, and how long the copy waits before it is removed regardless. */
const OUT_S = 0.18;
const SWAP_MAX_MS = 1500;
const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

let opening: { worker: string; avatar: Box | null; label: Box | null; at: number } | null = null;
let returning: { worker: string; avatar: Box | null; label: Box | null; at: number } | null = null;
let last: string | null = null;
/** A copy of the sidebar you are leaving, fixed under the new one, so its contents can fade instead of vanishing. */
let swap: HTMLElement | null = null;

/** Copy the sidebar as it is now, hide the piece that travels (`hide`), and keep it under the new sidebar. */
function keepOldSidebar(aside: HTMLElement | null, hide: string) {
  dropSwap();
  if (!aside) return;
  const r = aside.getBoundingClientRect();
  const copy = aside.cloneNode(true) as HTMLElement;
  copy.removeAttribute('aria-label');
  copy.setAttribute('aria-hidden', 'true');
  copy.inert = true;
  copy.classList.add('dsc-sidebar-swap');
  Object.assign(copy.style, { position: 'fixed', left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, margin: '0', zIndex: '0', pointerEvents: 'none' });
  copy.querySelectorAll<HTMLElement>(hide).forEach((node) => { node.style.visibility = 'hidden'; });
  document.body.appendChild(copy);
  // The Crew list may have been scrolled; the copy keeps the same place.
  const from = aside.querySelector('.dsc-sidebar-scroll');
  const to = copy.querySelector('.dsc-sidebar-scroll');
  if (from && to) to.scrollTop = from.scrollTop;
  swap = copy;
  window.setTimeout(() => { if (swap === copy) dropSwap(); }, SWAP_MAX_MS);
}
function dropSwap() { swap?.remove(); swap = null; }

/** The new sidebar sits over the copy while the copy's contents fade out; then the copy goes. */
function fadeOldSidebar(aside: HTMLElement, dir: 1 | -1) {
  const copy = swap;
  if (!copy) return;
  aside.classList.add('is-swapping');
  const parts = [...copy.children] as HTMLElement[];
  animate(parts, { opacity: [1, 0], transform: ['translateX(0px)', `translateX(${-6 * dir}px)`] }, { duration: OUT_S, ease: EASE })
    .then(() => { if (swap === copy) dropSwap(); aside.classList.remove('is-swapping'); });
}

/** The worker whose Crew row you last opened, so the list can mark it when you come back. */
export const lastOpenedWorker = () => last;

const reduced = () => typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
const fresh = (at: number) => performance.now() - at < FRESH_MS;

/** Taps on a Crew row and on the worker's Back link. Modified clicks and reduced motion leave the link as a plain link. */
export function useMorphNavigate() {
  const navigate = useNavigate();
  return (event: MouseEvent<HTMLElement>, to: string, worker?: string, from?: string) => {
    if (worker) last = worker;
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || reduced()) return;
    event.preventDefault();
    const el = event.currentTarget;
    const aside = el.closest('aside');
    if (worker) {
      opening = { worker, avatar: glyphBox(el.querySelector('.wa')), label: box(el.querySelector('.dsc-nav-link-label')), at: performance.now() };
      keepOldSidebar(aside, `[data-morph="${worker}"]`);
    } else if (from) {
      // Only the icon and the name travel; the rest of the card (its white face, status line, identity) fades with the old sidebar.
      keepOldSidebar(aside, '.dsc-wnav-card .wa, .dsc-wnav-name');
      returning = { worker: from, avatar: glyphBox(aside?.querySelector('.dsc-wnav-card .wa') ?? null), label: box(aside?.querySelector('.dsc-wnav-name') ?? null), at: performance.now() };
    }
    navigate(to);
  };
}

/**
 * Fade and slide a set of elements in. Their first pose is set right away, before the browser paints the new page, so nothing shows in
 * its final place for a frame first. Inline styles are cleared when it ends.
 */
function rise(els: HTMLElement[], start: string, end: string, options: Parameters<typeof animate>[2]) {
  if (!els.length) return;
  for (const el of els) { el.style.opacity = '0'; el.style.transform = start; }
  animate(els, { opacity: [0, 1], transform: [start, end] }, options as never).then(() => { for (const el of els) { el.style.opacity = ''; el.style.transform = ''; } });
}

/**
 * FLIP one element from where it was (`from`) to where it is, with a uniform scale so text and icons never stretch. For an icon the
 * measure is where the icon is drawn (not its box), and the element scales about that point. Resolves when it has landed.
 */
function flip(el: HTMLElement, from: Box | null, delay = 0): Promise<void> {
  const to = el.querySelector('img') ? glyphBox(el) : box(el);
  if (!from || !to || !to.width || !to.height) return Promise.resolve();
  const own = el.getBoundingClientRect();
  const s = from.height / to.height;
  const start = `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${s})`;
  el.style.transformOrigin = `${to.left - own.left}px ${to.top - own.top}px`;
  el.style.transform = start;
  return animate(el, { transform: [start, 'translate(0px, 0px) scale(1)'] }, { ...SPRING, delay }).then(() => { el.style.transform = ''; el.style.transformOrigin = ''; });
}

/** The page on the right stacks up: its header, then each block (and each item of a list), one after another. */
export function stackPage(delay = 0.08) {
  const root = document.querySelector<HTMLElement>('#discover-main .m-enter');
  if (!root) return;
  root.style.animation = 'none';
  let el: Element = root;
  while (el.children.length === 1) el = el.children[0]!;
  const items: HTMLElement[] = [];
  const take = (node: Element, depth: number) => {
    for (const child of Array.from(node.children)) {
      if (items.length >= 12) return;
      const html = child as HTMLElement;
      if (depth < 3 && (/(^|\s)(ui-page-body|ui-page-main|m-panel)(\s|$)/.test(html.className) || ((child.tagName === 'OL' || child.tagName === 'UL') && child.children.length > 1))) take(child, depth + 1);
      else items.push(html);
    }
  };
  take(el, 0);
  for (const item of items) item.style.animation = 'none';
  rise(items, 'translateY(14px)', 'translateY(0px)', { duration: 0.42, ease: EASE, delay: stagger(0.045, { startDelay: delay }) });
}

/** The worker sidebar, just rendered: fly the icon and name up from the row that was tapped, and fade the card's face in. Returns false when there is nothing to play. */
export function playOpen(worker: string, aside: HTMLElement | null): boolean {
  const p = opening;
  opening = null;
  // React runs effects twice in development; the second run finds nothing pending and leaves the first run's work alone.
  if (!p) return false;
  if (!aside || p.worker !== worker || !fresh(p.at) || reduced()) { dropSwap(); return false; }
  const card = aside.querySelector<HTMLElement>('.dsc-wnav-card');
  const avatar = aside.querySelector<HTMLElement>('.dsc-wnav-card .wa');
  const name = aside.querySelector<HTMLElement>('.dsc-wnav-name');
  if (!card || !avatar || !name) { dropSwap(); return false; }
  // Going in: what you leave drifts left, what arrives comes from the right.
  fadeOldSidebar(aside, 1);

  // Nothing on the card is clipped while the icon and name fly in from the row below.
  card.classList.add('is-morph');
  Promise.all([flip(avatar, p.avatar), flip(name, p.label)]).then(() => card.classList.remove('is-morph'));
  // The card's white face does not grow out of the row: it fades in behind the icon and name, so only the icon seems to travel.
  const face = aside.querySelector<HTMLElement>('.dsc-wnav-card-bg');
  if (face) {
    face.style.opacity = '0';
    animate(face, { opacity: [0, 1] }, { duration: 0.3, ease: EASE, delay: 0.1 }).then(() => { face.style.opacity = ''; });
  }
  // Then what the row never had: the status line, the identity button, Back, and the worker's own pages.
  const follow = [
    ...aside.querySelectorAll<HTMLElement>('.dsc-wnav-status, .dsc-wnav-id'),
  ];
  rise(follow, 'translateY(6px)', 'translateY(0px)', { duration: 0.3, ease: EASE, delay: stagger(0.04, { startDelay: 0.22 }) });
  const rest = [
    ...aside.querySelectorAll<HTMLElement>('.dsc-wnav-back, .dsc-sidebar-scroll .dsc-nav-overline, .dsc-sidebar-scroll li'),
  ];
  rise(rest, 'translateX(8px)', 'translateX(0px)', { duration: 0.34, ease: EASE, delay: stagger(0.025, { startDelay: 0.14 }) });
  stackPage(0.18);
  return true;
}

/**
 * The Studio sidebar, just rendered after Back: the same morph in reverse. The worker's icon and name, where they were, fly on the
 * spring back down into their Crew row; the rest of the list and the page settle in around them.
 */
export function playReturn(aside: HTMLElement | null): boolean {
  const p = returning;
  returning = null;
  if (!p) return false;
  if (!aside || !fresh(p.at) || reduced()) { dropSwap(); return false; }
  // Coming back: the other way round.
  fadeOldSidebar(aside, -1);
  const home = aside.querySelector<HTMLElement>(`[data-morph="${p.worker}"]`);
  const rows = [...aside.querySelectorAll<HTMLElement>('.dsc-sidebar-scroll li')].filter((li) => !home || !li.contains(home));
  rise(rows, 'translateX(-8px)', 'translateX(0px)', { duration: 0.32, ease: EASE, delay: stagger(0.02, { startDelay: 0.14 }) });
  stackPage(0.14);
  if (!home) return true;

  // The icon and name start at the top and settle into the row; the list does not clip them on the way.
  aside.classList.add('is-morphing');
  const done = () => aside.classList.remove('is-morphing');
  Promise.all([flip(home.querySelector<HTMLElement>('.wa')!, p.avatar), flip(home.querySelector<HTMLElement>('.dsc-nav-link-label')!, p.label)]).then(done, done);
  // What the card never had, the row's count or badge, comes in once they have landed.
  rise([...home.children].filter((child) => !child.classList.contains('wa') && !child.classList.contains('dsc-nav-link-label')) as HTMLElement[], 'translateX(4px)', 'translateX(0px)', { duration: 0.28, ease: EASE, delay: 0.3 });
  return true;
}
