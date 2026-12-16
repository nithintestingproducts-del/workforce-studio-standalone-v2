import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { COPY, RELAY, WORKERS } from './mock';
import { RelayDiagram } from './RelayDiagram';
import { textOf } from './setup-path.fixture';

const html = renderToStaticMarkup(<RelayDiagram steps={RELAY} workers={WORKERS} loop={COPY.chapter2.relay.loop} youLabel={COPY.chapter2.relay.youLabel} />);

describe('RelayDiagram', () => {
  it('is a list of four items with numbered badges', () => {
    expect(html).toContain('role="list"');
    expect(html.match(/role="listitem"/g)).toHaveLength(4);
    for (const n of [1, 2, 3, 4]) expect(html).toContain(`>${n}</span>`);
  });

  it('draws three connectors, hidden from assistive tech, none after the last node', () => {
    expect(html.match(/ps-relay__link/g)).toHaveLength(3);
    expect(html.match(/class="ps-relay__link" aria-hidden="true"/g)).toHaveLength(3);
  });

  it('shows the node copy and the loop line word for word', () => {
    const text = textOf(html);
    for (const step of RELAY) {
      expect(text).toContain(step.title);
      expect(text).toContain(step.body);
    }
    expect(text).toContain('Each fix makes the next one faster. That loop is what makes the crew better every week.');
    expect(text).toContain('You');
  });

  it('has not drawn yet before it has been seen', () => {
    expect(html).not.toContain('is-in');
  });
});
