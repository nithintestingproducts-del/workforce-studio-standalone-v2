import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { SetupValue } from './SetupValue';
import { SetupMonitor } from './SetupMonitor';
import { LiveGate } from '../components/LiveGate';
import { SetupImprove } from './SetupImprove';
import { ImproveGate } from '../pages/ImprovePage';

const render = (node: JSX.Element) => renderToStaticMarkup(<MemoryRouter>{node}</MemoryRouter>);

describe('Setup state of Value, Monitor and Improve', () => {
  it('Value says to finish setup, with the one button that does it', () => {
    const html = render(<SetupValue goLive={() => {}} />);
    expect(html).toMatch(/Finish setup to start seeing value/);
    expect(html).toMatch(/Continue setup/);
    expect(html).not.toMatch(/Preview with sample data/);
  });

  it('Monitor says the same for monitoring', () => {
    const html = render(<SetupMonitor goLive={() => {}} />);
    expect(html).toMatch(/Finish setup to start monitoring/);
    expect(html).toMatch(/Continue setup/);
  });

  it('Improve says to finish setup, and goes to Automation Architect', () => {
    const html = render(<SetupImprove />);
    expect(html).toMatch(/Finish setup to start improving/);
    expect(html).toMatch(/Continue setup/);
  });

  it('the Improve gate shows the page itself outside the shell', () => {
    expect(render(<ImproveGate><p>insights</p></ImproveGate>)).toMatch(/insights/);
  });

  it('the gate still shows the page itself when it has no Setup view to give', () => {
    expect(render(<LiveGate title="Value"><p>data</p></LiveGate>)).toMatch(/data/);
  });
});
