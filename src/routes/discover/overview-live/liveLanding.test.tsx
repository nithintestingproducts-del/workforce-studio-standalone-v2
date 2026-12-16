import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { DEMO_NOT_LIVE } from '../nav/useNavLive';
import { nudgesFor } from '../worker/live/overview9/data9';
import { MetricLanding, RegularLanding } from './LiveLanding';
import { setStudioVariant, STUDIO_VARIANT_LABEL } from './studioVariant';

const html = (el: JSX.Element) => renderToStaticMarkup(<MemoryRouter initialEntries={['/discover/overview']}>{el}</MemoryRouter>);
const text = (h: string) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const clean = (t: string) => { for (const bad of ['NaN', 'undefined', 'Infinity', '[object', '—']) expect(t).not.toContain(bad); };

afterEach(() => setStudioVariant('regular'));

describe('the Studio landing page once live', () => {
  it('has two versions: Regular and Metric', () => {
    expect(Object.values(STUDIO_VARIANT_LABEL)).toEqual(['Regular', 'Metric']);
  });

  it('Regular says two things: which workers are live and working, and which are set up and still need to go live', () => {
    const t = text(html(<RegularLanding />));
    clean(t);
    expect(DEMO_NOT_LIVE.regular).toEqual(['tr', 'sh', 'hh']);
    expect(t).toContain('5 of 8 in place');
    expect(t).toContain('3 spots left');
    expect(t).toContain('Your digital workforce');
    expect(t).toContain('Bring Ticket Resolver live');
    expect(t).toContain('Each digit you bring live takes a kind of request off your team.');
    expect(t).toMatch(/Ticket Resolver(&#x27;|')s spot/);
    expect(t).not.toContain('In the last 7 days');
    expect(t).toContain('Live and working');
    for (const name of ['Employee Concierge', 'Knowledge Curator', 'Freshworker']) expect(t).toContain(name);
    expect(t).toContain('Ready to go live');
    for (const name of ['Ticket Resolver', 'Software Handler', 'Hardware Handler']) expect(t).toContain(name);
    expect(t).toContain('Figma, Adobe');
    expect(t).toContain('Set up and go live');
    for (const need of ['fixes to review', 'articles waiting to publish', 'Monitor performance']) expect(t).toContain(need);
    // No forecasts in the go-live section, and the reviewers' lines read their own numbers, not an FTE.
    for (const gone of ['FTE today', 'FTE possible', 'with these three', 'Ready to turn on', 'Working now', '+3.3']) expect(t).not.toContain(gone);
    // Live cards just say they are live and what they do: no hours, counts or weekly numbers.
    expect(t).toContain('Keeping your knowledge base current.');
    expect(t).toContain('Helping agents inside their tickets.');
    for (const gone of ['recommendations,', 'acted on', 'hrs']) expect(t).not.toContain(gone);
  });

  it('Metric is the workforce as a result: live and working, the live board, then what completes it, each with today and once live', () => {
    setStudioVariant('metric');
    const t = text(html(<MetricLanding />));
    clean(t);
    for (const title of ['Your digital workforce', 'Live now', 'Your digital workforce is live and working.', 'given back this week', 'requests handled this week', 'workers live', 'Live and working', 'Complete your workforce']) expect(t).toContain(title);
    expect(t).toContain('5 workers are taking requests for your team. 3 more are ready when you are.');
    for (const name of ['Employee Concierge', 'Freshworker', 'Ticket Resolver', 'Software Handler', 'Hardware Handler']) expect(t).toContain(name);
    expect(t).toContain('Today: Password, VPN and email incidents wait for a person');
    expect(t).toContain('Live: Fixed without one');
    expect(t).toContain('Set up and go live');
    for (const gone of ['FTE today', 'FTE possible', 'Time given back', 'Who did the work']) expect(t).not.toContain(gone);
  });

  it('the nudge lists exactly the workers that are not live, and nothing when all are', () => {
    expect(nudgesFor(['sh', 'tr']).map((n) => n.worker)).toEqual(['tr', 'sh']);
    expect(nudgesFor([])).toEqual([]);
  });

  it('its stylesheet uses Dew tokens, not hex colours', () => {
    const css = readFileSync(new URL('./live-landing.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });
});
