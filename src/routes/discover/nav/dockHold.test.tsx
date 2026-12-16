import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DockHold } from './DockHold';

describe('the dock wrapper', () => {
  it('renders nothing when there is no panel, and the panel inside .dsc-dock when there is one', () => {
    expect(renderToStaticMarkup(<DockHold>{null}</DockHold>)).toBe('');
    expect(renderToStaticMarkup(<DockHold><aside>panel</aside></DockHold>)).toBe('<div class="dsc-dock"><aside>panel</aside></div>');
  });
});

describe('how the shell moves', () => {
  const css = readFileSync(new URL('../shell-motion.css', import.meta.url), 'utf8');

  it('floating panels slide on a critically damped spring: smooth, no overshoot at all', () => {
    const points = css.match(/--dsc-sheet: linear\(([^)]*)\)/)![1]!.split(',').map(Number);
    expect(points[0]).toBe(0);
    expect(points[points.length - 1]).toBe(1);
    expect(Math.max(...points)).toBeLessThanOrEqual(1);
    for (let i = 1; i < points.length; i += 1) expect(points[i]!).toBeGreaterThanOrEqual(points[i - 1]!);
    expect(css).toContain('animation: dsc-sheet-in var(--dsc-sheet-time) var(--dsc-sheet)');
  });

  it('pushes the page only on wide windows, with an expo curve and no bounce', () => {
    const wide = css.slice(css.indexOf('@media (min-width: 1416px)'), css.indexOf('@keyframes dsc-dock-in'));
    expect(wide).toContain('transition: grid-template-columns var(--dsc-push-time) var(--dsc-expo)');
    expect(css).toContain('--dsc-expo: cubic-bezier(0.16, 1, 0.3, 1)');
    expect(css).not.toMatch(/transition:[^;]*\b(width|left|top|height)\b[^;]*var\(--dsc-(sheet|expo)/);
  });

  it('floats the panel, leaving the navigation and the page alone, from 641px to 1415px', () => {
    const float = css.slice(css.indexOf('@media (min-width: 641px) and (max-width: 1415px)'), css.indexOf('@keyframes dsc-sheet-in'));
    expect(float).toContain('position: fixed');
    expect(float).toContain('grid-template-columns: var(--dsc-sidebar) minmax(0, 1fr)');
    expect(css).toContain('--dsc-assistant: 360px');
  });

  it('keeps the full navigation down to 1100px, and fades labels instead of popping them', () => {
    expect(css).toContain('@media (max-width: 1099px)');
    expect(css).toContain('display var(--dsc-fade) allow-discrete');
    expect(css).toContain('@starting-style');
  });

  it('ends all of it under reduced motion', () => {
    expect(css).toMatch(/prefers-reduced-motion: reduce[\s\S]*transition: none/);
  });
});
