import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { CREW, NUDGES, TILES, attentionFor, crewFor, greeting, summaryFor, tilesFor } from './data';
import OverviewLive from './OverviewLive';
import { reply } from './replies';

const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

describe('Overview (Live)', () => {
  it('greets by time of day', () => {
    expect(greeting(new Date(2026, 0, 1, 9))).toBe('Good morning');
    expect(greeting(new Date(2026, 0, 1, 14))).toBe('Good afternoon');
    expect(greeting(new Date(2026, 0, 1, 20))).toBe('Good evening');
  });

  it('has four tiles and the build\'s four crew members', () => {
    expect(TILES).toHaveLength(4);
    expect(CREW.map((c) => c.name)).toEqual(['Employee Concierge', 'Ticket Resolver', 'Software Handler', 'Knowledge Curator']);
  });

  it('shows the whole page with no NaN', () => {
    const out = text(renderToStaticMarkup(<MemoryRouter><OverviewLive /></MemoryRouter>));
    for (const phrase of ['Health 72', 'Watch', '2 things need you', '10 waiting on Humans', '42% solved by digital workers', 'Needs attention', 'View all', '10 tickets handed to a Human are past SLA', '3 intents ready to move from Suggest to Auto', 'This week', 'Open Monitor', '76', '13.2 pts', 'target 35%', '24 responses', '10 open now', 'Your crew', '1 hour', '1 day', 'Employee Concierge', 'Running', 'Idle', 'handled', 'Example data']) expect(out).toContain(phrase);
    expect(out).not.toContain('NaN');
    expect(out).not.toContain('undefined');
  });

  it('answers every canned question without NaN', () => {
    for (const q of ['Why is health 72?', 'Which tickets are past SLA?', 'Why did the solved rate drop?', 'Which intents can run on their own?', 'How is CSAT trending?', 'How many conversations did we get this week?', 'What should I improve first?', 'How many hours did the crew give back?', 'Tell me about Knowledge Curator', 'blah']) {
      const r = reply(q, NUDGES);
      const out = text(renderToStaticMarkup(<div>{r.lead}{r.body}{r.note}</div>));
      expect(out).not.toContain('NaN');
      expect(out).not.toContain('undefined');
    }
    expect(reply('Which tickets are past SLA?', NUDGES).choice?.options).toHaveLength(3);
    expect(reply('Tell me about Knowledge Curator', NUDGES).lead).toContain('Knowledge Curator is idle');
  });

  it('tells the Issue story with different numbers than Live', () => {
    expect(summaryFor('live').health).toBe(72);
    expect(summaryFor('issue')).toMatchObject({ health: 54, healthLabel: 'At risk', needYou: 4, solvedPct: 31 });
    expect(attentionFor('issue')).toHaveLength(4);
    expect(attentionFor('issue')[0]!.title).toContain('23 tickets');
    expect(attentionFor('issue')[0]!.detail).toContain('12 have no owner');
    const values = (sc: 'live' | 'issue') => tilesFor(sc).map((t) => t.value);
    expect(values('live')).toEqual(['76', '42%', '83%', '46%']);
    expect(values('issue')).toEqual(['76', '31%', '71%', '58%']);
    expect(crewFor('issue').find((w) => w.id === 'tr')!.status).toBe('slipping');
    expect(crewFor('live').find((w) => w.id === 'tr')!.status).toBe('running');
  });

  it('answers consistently with the Issue numbers, with no NaN', () => {
    const say = (q: string) => {
      const r = reply(q, NUDGES, 'issue');
      return text(renderToStaticMarkup(<div>{r.lead}{r.body}{r.note}</div>));
    };
    expect(say('Why is health 54?')).toContain('Health is 54, which is At risk');
    expect(say('Which tickets are past SLA?')).toContain('23 tickets');
    expect(say('Which tickets are past SLA?')).toContain('12 have no owner');
    expect(say('Why did the solved rate drop?')).toContain('31%');
    expect(say('How is CSAT trending?')).toContain('CSAT is 71%');
    expect(say('Tell me about Ticket Resolver')).toContain('slipping');
    expect(say('Which intents can run on their own?')).toContain('No intents are ready');
    for (const q of ['Why is health 54?', 'Which tickets are past SLA?', 'Why did the solved rate drop?', 'How is CSAT trending?', 'How many hours did the crew give back?', 'Tell me about Ticket Resolver', 'What should I improve first?']) {
      const out = say(q);
      expect(out).not.toContain('NaN');
      expect(out).not.toContain('undefined');
    }
    expect(reply('Which tickets are past SLA?', NUDGES, 'live').lead).toContain('10 tickets');
  });
});
