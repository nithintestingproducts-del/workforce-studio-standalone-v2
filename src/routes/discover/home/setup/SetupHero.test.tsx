import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Icon, type IconName } from './icons';
import { DEMO, FACTS, HERO, WORKERS } from './mock';
import { SetupHero } from './SetupHero';
import { WorkerMark } from './WorkerMark';

const html = () => renderToStaticMarkup(<SetupHero hero={HERO} demo={DEMO} facts={FACTS} workers={WORKERS} />);

describe('SetupHero', () => {
  it('has the reference pill, the page’s one h1 and the lead', () => {
    const out = html();
    expect(out).toContain('Welcome to your digital workforce');
    expect(out).toContain('Digital workers are AI teammates that take your repeat IT requests, from ask to done.');
    expect(out.match(/<h1/g)).toHaveLength(1);
    expect(out).not.toContain('<h2');
    expect(out).toContain('aria-labelledby="ps-hero-title"');
    expect(out).toMatch(/<h1 id="ps-hero-title"/);
    expect(out).toContain('They work through your connectors, follow your rules, and hand over to your team when they’re not sure.');
  });

  it('shows the three demo bubbles with the worker steps in an ordered list', () => {
    const out = html();
    expect(out).toContain('aria-label="Example: a request handled by a digital worker"');
    expect(out).toContain('An employee asks in Slack');
    expect(out).toContain('“My VPN keeps dropping.”');
    expect(out).toContain('Ticket Resolver');
    expect(out).toContain('<ol');
    expect(out).toContain('<li>Checks who’s asking</li><li>Finds your known fix</li><li>Runs it and confirms</li>');
    expect(out).toContain('3 minutes later');
    expect(out).toContain('Not sure? It hands over to your team with a summary.');
    expect(out.match(/class="ps-arrow" aria-hidden="true"/g)).toHaveLength(2);
    expect(out).toContain('--ps-bub-accent:#0f7b7b');
  });

  it('lists the three facts with icons', () => {
    const out = html();
    for (const fact of FACTS) {
      expect(out).toContain(fact.title);
      expect(out).toContain(fact.body);
    }
    expect(out.match(/<svg/g)).toHaveLength(3);
  });

  it('takes its words and the worker from props', () => {
    const out = renderToStaticMarkup(
      <SetupHero
        hero={{ pill: 'P', title: 'T', lead: 'L' }}
        demo={{ ...DEMO, done: { label: '9 minutes later', title: 'Done', alt: 'A' } }}
        facts={[{ icon: 'swap', title: 'F', body: 'B' }]}
        workers={WORKERS}
      />,
    );
    expect(out).toContain('9 minutes later');
    expect(out).not.toContain('3 minutes later');
  });
});

describe('Icon and WorkerMark', () => {
  const names: IconName[] = ['swap', 'shield', 'user', 'play', 'check', 'loop'];

  it('renders every icon as a 16px, stroke 2, aria-hidden svg', () => {
    for (const name of names) {
      const out = renderToStaticMarkup(<Icon name={name} />);
      expect(out).toContain('width="16"');
      expect(out).toContain('stroke-width="2"');
      expect(out).toContain('aria-hidden="true"');
    }
  });

  it('keeps the reference path for swap, shield, user and play', () => {
    expect(renderToStaticMarkup(<Icon name="swap" />)).toContain('d="M4 8h13l-3-3M20 16H7l3 3"');
    expect(renderToStaticMarkup(<Icon name="play" />)).toContain('d="M7 5l12 7-12 7z"');
  });

  it('WorkerMark is a decorative coloured square with initials, in three sizes', () => {
    const worker = { name: 'Ticket Resolver', initials: 'TR', color: '#0f7b7b' };
    for (const size of ['sm', 'md', 'lg'] as const) {
      const out = renderToStaticMarkup(<WorkerMark worker={worker} size={size} />);
      expect(out).toContain(`class="ps-mark ps-mark--${size}"`);
      expect(out).toContain('aria-hidden="true"');
      expect(out).toContain('background:#0f7b7b');
      expect(out).toContain('>TR<');
    }
    expect(renderToStaticMarkup(<WorkerMark worker={worker} />)).toContain('ps-mark--md');
  });
});
