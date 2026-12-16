import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { ChapterProblem, ChapterProblemSkeleton } from './ChapterProblem';
import { AskBar } from './AskBar';
import { COPY, PROBLEM, REPLAY_SUMMARY, REPLAY_TICKETS } from './mock';
import type { LoadState, OverviewSetup, ReplayRun } from './types';
import { useOverviewSetup } from './useOverviewSetup';

interface Patch {
  status?: LoadState;
  run?: ReplayRun;
  ticketIndex?: number;
}

function Probe({ status = 'ready', run = 'idle', ticketIndex = 0 }: Patch) {
  const setup = useOverviewSetup();
  const next: OverviewSetup = {
    ...setup,
    status,
    state: { ...setup.state, replayRun: run, ticketIndex },
    derived: { ...setup.derived, selectedTicket: REPLAY_TICKETS[ticketIndex], replaySummary: run === 'done' ? REPLAY_SUMMARY : null },
  };
  return <ChapterProblem setup={next} />;
}

const html = (patch: Patch = {}) => renderToStaticMarkup(<Probe {...patch} />);
const levels = (out: string) => [...out.matchAll(/<h([1-6])[\s>]/g)].map((match) => Number(match[1]));

describe('ChapterProblem (ready)', () => {
  const out = html();

  it('reads in order: chip, eyebrow, h2, lead, card, h3 replay, trial, note, ask', () => {
    const order = [
      '>1</span>', COPY.chapter1.eyebrow, PROBLEM.title, PROBLEM.lead, COPY.chapter1.cardEyebrow,
      COPY.replay.title, COPY.replay.trialTitle, COPY.replay.trialBody, COPY.replay.trialNote, COPY.ask.title,
    ];
    const at = order.map((text) => out.indexOf(text));
    expect(at.every((i) => i >= 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });

  it('shows the whole-month replay trial card under an h4, then the note', () => {
    expect(out).toContain('ps-rp__trial');
    expect(out).toMatch(/<h4 class="ps-rp__trial-title">Try it on the whole month<\/h4>/);
    expect(out).toContain('Replay on example tickets. Nothing was sent.');
  });

  it('has one h2, then the h3 replay heading, and never skips a level', () => {
    const seq = levels(out);
    expect(seq[0]).toBe(2);
    expect(seq.filter((n) => n === 2)).toHaveLength(1);
    expect(seq.filter((n) => n === 3)).toHaveLength(1);
    seq.slice(1).forEach((n, i) => expect(n - seq[i]).toBeLessThanOrEqual(1));
    expect(out).toContain('aria-labelledby="ps-problem-title"');
    expect(out).toContain('id="ps-problem-title"');
  });

  it('shows the three rows with data-derived numbers, as a list with decorative bars', () => {
    expect(out).toContain('aria-labelledby="ps-prob-label"');
    expect(out.match(/class="ps-prob__row"/g)).toHaveLength(PROBLEM.rows.length);
    for (const row of PROBLEM.rows) {
      expect(out).toContain(row.label);
      expect(out).toContain(row.example);
      expect(out).toContain(`<b class="ps-num">${row.tickets}</b>`);
      expect(out).toContain(`<b class="ps-num">${row.wait}</b>`);
      expect(out).toContain(`--ps-bar:${row.barPct / 100}`);
    }
    expect(out.match(/class="ps-prob__bar" aria-hidden="true"/g)).toHaveLength(PROBLEM.rows.length);
    expect(out).toContain('tickets</span>');
    expect(out).toContain('Wait <b');
  });

  it('shows who takes it with a Start setup button', () => {
    for (const text of ['Who takes it', 'Ticket Resolver', 'Fixes what’s broken', PROBLEM.whoTakes.body, 'Start setup']) {
      expect(out).toContain(text);
    }
  });

  it('has the ticket tabs, the tabpanel and the ask bar word for word', () => {
    expect(out).toContain('role="tablist"');
    expect(out.match(/role="tab"/g)).toHaveLength(REPLAY_TICKETS.length);
    expect(out).toContain('role="tabpanel"');
    expect(out).toContain('Want this for your team?');
    expect(out).toContain('Setting up Ticket Resolver takes about 11 minutes.');
    expect(out).toContain('Set up Ticket Resolver');
  });

  it('keeps the stale strings out', () => {
    for (const stale of ['See it handle your tickets', 'Before go-live', 'ps-rp__prov', 'Your biggest problem?', ' · estimate']) {
      expect(out).not.toContain(stale);
    }
    expect(out).not.toContain('—');
  });
});

describe('ChapterProblem trial states', () => {
  it('idle: Run the replay, no result', () => {
    const out = html({ run: 'idle' });
    expect(out).toContain('Run the replay');
    expect(out).not.toContain('Review the tickets');
    expect(out).not.toContain('ps-rp__results is-open');
  });

  it('running: the calm status line in place of the button', () => {
    const out = html({ run: 'running' });
    expect(out).toContain('Replaying 521 tickets…');
    expect(out).not.toContain('Run the replay');
  });

  it('done: Review the tickets and the 386 / 109 / 26 result', () => {
    const out = html({ run: 'done' });
    expect(out).toContain('Review the tickets');
    expect(out).toContain('ps-rp__results is-open');
    for (const n of ['386', '109', '26']) expect(out).toContain(n);
  });
});

describe('ChapterProblem (loading) and the skeleton', () => {
  it('loading renders the skeleton with the static words', () => {
    expect(html({ status: 'loading' })).toBe(renderToStaticMarkup(<ChapterProblemSkeleton copy={COPY} />));
  });

  it('with copy: real headings, busy, and only grey blocks for the data (no tabs, rows or buttons)', () => {
    const out = renderToStaticMarkup(<ChapterProblemSkeleton copy={COPY} />);
    expect(out).toContain('aria-busy="true"');
    expect(out).toContain(COPY.chapter1.title);
    expect(out).toContain(COPY.replay.title);
    expect(out).toContain('ps-prob--sk');
    expect(out.match(/ps-rp__sk-tab/g)).toHaveLength(3);
    for (const absent of ['role="tab"', '<button', 'ps-prob__row', 'Run the replay']) expect(out).not.toContain(absent);
  });

  it('without copy: grey blocks everywhere, no headings', () => {
    const out = renderToStaticMarkup(<ChapterProblemSkeleton />);
    for (const text of [COPY.chapter1.eyebrow, COPY.replay.title, '<h2', '<h3']) expect(out).not.toContain(text);
    expect(out).toContain('ps-prob__sk-title');
    expect(out).toContain('ps-rp__sk-sub');
  });
});

describe('AskBar', () => {
  it('renders the copy and one button that starts set-up', () => {
    const out = renderToStaticMarkup(<AskBar copy={COPY.ask} onStart={vi.fn()} />);
    expect(out).toContain('ps-btn ps-btn--primary ps-btn--lg');
    expect(out.match(/<button/g)).toHaveLength(1);
    expect(out).toContain(COPY.ask.action);
  });
});
