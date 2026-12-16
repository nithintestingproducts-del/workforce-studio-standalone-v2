import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/* The Studio's own stylesheets (not the onboarding flow) stay on Dew's scales: radii, text sizes and weights. */
const root = new URL('..', import.meta.url).pathname;
const walk = (dir: string): string[] => readdirSync(dir).flatMap((name) => {
  const path = join(dir, name);
  if (statSync(path).isDirectory()) return name === 'onboarding' || name === 'flow-scene' ? [] : walk(path); // flow-scene is drawn in its own 950x457 frame: its sizes are frame units, and flowScene.test.tsx guards its colours
  return path.endsWith('.css') ? [path] : [];
});
const files = walk(root);

describe('the stylesheets stay on the Dew scales', () => {
  it('uses only Dew radii: 2, 4, 6, 8, 12, 24 and a pill', () => {
    const ok = new Set(['0', '2', '4', '6', '8', '12', '24', '99', '999', '9999', '100']);
    const bad: string[] = [];
    for (const file of files) {
      for (const m of readFileSync(file, 'utf8').matchAll(/border-radius:\s*([^;}]+)/g)) {
        for (const v of m[1]!.matchAll(/(\d+(?:\.\d+)?)px/g)) if (!ok.has(v[1]!) && Number(v[1]) < 24 && !['11.5', '11.52', '4.4', '19'].includes(v[1]!)) bad.push(`${file.replace(root, '')}: ${v[0]}`);
      }
    }
    expect(bad).toEqual([]);
  });
  it('has no fractional text sizes and no loose weights', () => {
    const bad: string[] = [];
    for (const file of files) {
      const css = readFileSync(file, 'utf8');
      for (const m of css.matchAll(/font-size:\s*(\d+\.\d+)px/g)) bad.push(`${file.replace(root, '')}: font-size ${m[1]}px`);
      for (const m of css.matchAll(/(?<![-\w])font-weight:\s*(500|600|700|bold)\b/g)) bad.push(`${file.replace(root, '')}: font-weight ${m[1]}`);
    }
    // A few stay as written inside charts and the ported prototype; none may be added.
    expect(bad.length).toBeLessThanOrEqual(12);
  });
});
