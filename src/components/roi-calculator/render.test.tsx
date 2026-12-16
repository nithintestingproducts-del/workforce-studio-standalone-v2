import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { RoiCalculator } from './RoiCalculator';

const html = (props: Parameters<typeof RoiCalculator>[0]) =>
  renderToString(<MemoryRouter><RoiCalculator {...props} /></MemoryRouter>).split('<!-- -->').join('');

const NO_INPUTS = [
  'Your numbers', 'Employees you support', 'Requests per employee', 'People on your service desk', 'How much the crew handles',
  'Third-party benchmark', 'Minutes spent on an average request', 'Hours in a working month',
  'Last month, from Freshservice', 'Conservative', 'Optimistic', 'Kind of request', '<table', '<input',
];

describe('RoiCalculator render', () => {
  it('estimate mode: results and the note with the placeholder crew cost, no inputs card, no scenario cards', () => {
    const out = html({ mode: 'estimate', layout: 'page', onUseOwnData: () => {} });
    for (const t of ['What your crew could save', 'Your team&#x27;s time saved', 'What the crew costs', 'Saved', 'return on investment', 'Cost per request', 'An estimate', 'The crew cost is a placeholder until your plan is set', 'Use my own data']) {
      expect(out).toContain(t);
    }
    for (const t of NO_INPUTS) expect(out).not.toContain(t);
  });
  it('data mode: real-requests note, expected 122 hrs, 0.8 people, $67,151 a year, no inputs', () => {
    const out = html({ mode: 'data', layout: 'compact', allowModeSwitch: true });
    expect(out).toContain('This uses your real requests');
    expect(out).toContain('122 hrs');
    expect(out).toContain("Your team&#x27;s time saved");
    expect(out).toContain('$5,596');
    expect(out).toContain('$67,151 a year');
    expect(out).toContain('The crew cost is a placeholder until your plan is set');
    expect(out).toContain('See it after launch');
    expect(out).toContain('Calculator mode');
    for (const t of NO_INPUTS) expect(out).not.toContain(t);
  });
  it('hideAfterLaunchCta removes the after-launch button', () => {
    expect(html({ mode: 'data', layout: 'compact', hideAfterLaunchCta: true })).not.toContain('See it after launch');
  });
});
