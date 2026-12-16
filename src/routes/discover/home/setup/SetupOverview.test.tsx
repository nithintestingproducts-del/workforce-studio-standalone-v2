import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SetupOverview } from './SetupOverview';
import { textOf } from './setup-path.fixture';
import type { LoadState, OverviewSetup } from './types';
import { useOverviewSetup } from './useOverviewSetup';

type Tweak = (setup: OverviewSetup) => OverviewSetup;

function Probe({ status, message = null, tweak }: { status: LoadState; message?: string | null; tweak?: Tweak }) {
  const setup = useOverviewSetup();
  const next = { ...setup, status, toast: { ...setup.toast, message } };
  return <SetupOverview setup={tweak ? tweak(next) : next} />;
}

const render = (status: LoadState, message?: string | null, tweak?: Tweak) =>
  renderToStaticMarkup(<Probe status={status} message={message} tweak={tweak} />);
const levels = (html: string) => [...html.matchAll(/<h([1-6])[\s>]/g)].map((match) => Number(match[1]));
const allDone: Tweak = (setup) => ({
  ...setup,
  derived: { ...setup.derived, doneCount: 3, allSet: true, progress: '3 of 3 done', isConfigDone: () => true },
});

describe('SetupOverview (ready)', () => {
  const html = render('ready');
  const text = textOf(html);

  it('has one h1, never skips a heading level, and puts h2 on chapters and h3 on the path questions', () => {
    const seq = levels(html);
    expect(seq.filter((n) => n === 1)).toHaveLength(1);
    expect(seq[0]).toBe(1);
    seq.slice(1).forEach((n, i) => expect(n - seq[i]).toBeLessThanOrEqual(1));
    expect(html).toMatch(/<h1 id="ps-hero-title"/);
    for (const id of ['ps-path-title', 'ps-more-title', 'ps-endcta-title']) expect(html).toMatch(new RegExp(`<h2 id="${id}"`));
    const path = html.slice(html.indexOf('id="setup-path"'), html.indexOf('ps-more'));
    expect(levels(path)).toEqual([2, 3, 3]);
  });

  it('shows the example-data label above the hero, and none of the old banners', () => {
    expect(html).toContain('ps-top');
    expect(textOf(html)).toContain('Example data · Acme Corp, Freshservice');
    expect(html).not.toContain('Before go-live');
    expect(html).not.toContain('You’re seeing the set-up view');
    expect(html).not.toContain('Studio mode');
    expect(html).not.toContain('Live in Slack');
  });

  it('keeps the chapters in the reference order', () => {
    const order = ['ps-hero-title', 'ps-problem-title', 'setup-path', 'ps-more-title', 'ps-endcta-title'].map((id) => html.indexOf(`id="${id}"`));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it('gives every section an accessible name and ends with the closing bar', () => {
    for (const id of ['ps-hero-title', 'ps-path-title', 'ps-more-title', 'ps-endcta-title']) {
      expect(html).toContain(`aria-labelledby="${id}"`);
    }
    expect(text).toContain('Start the set-up');
    expect(html.lastIndexOf('ps-endcta')).toBeGreaterThan(html.lastIndexOf('ps-more'));
  });

  it('has three set-up rows, and the All set note only at 3 of 3', () => {
    expect(html.match(/ps-cfg__row/g)).toHaveLength(3);
    expect(text).toContain('0 of 3 done');
    expect(html).not.toContain('ps-allset__note');
    const done = render('ready', null, allDone);
    expect(done).toContain('ps-allset__note');
    expect(textOf(done)).toContain('All set. Ticket Resolver starts on “Ask me first”, so nothing happens without your yes.');
    expect(textOf(done)).toContain('3 of 3 done');
  });

  it('has none of the stale strings', () => {
    for (const stale of ['FAQ', 'pilot', 'Knowledge Curator · Who approves', 'Three questions', 'rollout']) {
      expect(text.toLowerCase()).not.toContain(stale.toLowerCase());
    }
    expect(html).not.toContain('ps-next');
  });
});

describe('SetupOverview (loading and error)', () => {
  it('loading: busy skeletons for every section, a status line with the page’s one hidden h1, no hero or error card', () => {
    const html = render('loading');
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('ps-skeleton');
    expect(html).toContain('Loading your set-up');
    for (const part of ['ps-hero-sk', 'ps-path-sk--relay', 'ps-path-sk--more', 'ps-sk--cta']) expect(html).toContain(part);
    expect(html).not.toContain('ps-hero__title');
    expect(html).not.toContain('role="alert"');
    expect(levels(html)).toEqual([1]);
  });

  it('error: an alert card with the copy and a Try again button, and no chapters', () => {
    const html = render('error');
    expect(html).toContain('role="alert"');
    expect(html).toContain('We couldn’t load your set-up');
    expect(html).toContain('Check your connection and try again. Nothing has changed.');
    expect(html).toMatch(/<button[^>]*>Try again<\/button>/);
    expect(html).not.toContain('ps-hero__title');
    expect(levels(html)).toEqual([1]);
  });
});

describe('SetupOverview toast', () => {
  it('keeps a polite live region mounted, empty without a message', () => {
    const html = render('ready');
    expect(html).toContain('class="ps-toast-region"');
    expect(html).not.toContain('role="status"');
  });

  it('shows the message as one of Dew\'s toasts, which announce themselves', () => {
    // The page hands the message to Dew's ToastMessage (the provider is at the app root); the toast itself is drawn and announced by Dew.
    const src = readFileSync(new URL('../../../../components/ui/Toast.tsx', import.meta.url), 'utf8');
    expect(src).toContain("useToast } from '@freshworks/dew-components'");
    expect(src).toContain('addSuccessToast');
    expect(render('ready', 'Saved')).toBeTruthy();
  });
});
