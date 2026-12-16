import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

describe('every page title is Dew Title-24px Bold, and its description is 14px', () => {
  it('sets the page title token to 24px / 32px with no tracking, in the app', () => {
    for (const file of ['./system.css']) {
      const source = css(file);
      expect(source, file).toMatch(/--fs-title: 24px/);
      expect(source, file).toMatch(/--lh-title: 32px/);
      expect(source, file).toMatch(/--ls-title: 0;/);
    }
  });
  it('the page header, the detail screens and the hero headlines use that token, not a size of their own', () => {
    expect(css('../components/ui/ui.css')).not.toMatch(/\.ui-page-head\.is-compact \.ui-page-title/);
    expect(css('../routes/discover/jobs/jobs.css')).toMatch(/\.jb-dtitle h1 \{[^}]*font-size: var\(--fs-title\)/);
    expect(css('../routes/discover/logs/logs.css')).toMatch(/\.lg-head h1 \{[^}]*font-size: var\(--fs-title\)/);
    expect(css('../routes/discover/rollout/launch/launch.css')).toMatch(/\.lc-h1 \{[^}]*font-size: var\(--fs-title\)/);
    expect(css('../routes/discover/rollout/deploy/deploy-celebration.css')).toMatch(/\.dc h1 \{[^}]*font-size: var\(--fs-title\)/);
  });
  it('the description under a page title is 14px', () => {
    expect(css('../components/ui/ui.css')).toMatch(/\.ui-page-lede \{[^}]*font-size: var\(--fs-body\)/);
    expect(css('../routes/discover/rollout/launch/launch.css')).toMatch(/\.lc-sub \{ font-size: var\(--fs-body\)/);
    expect(css('../routes/discover/logs/logs.css')).toMatch(/\.lg-head-meta \{[^}]*font-size: var\(--fs-body\)/);
  });
});
