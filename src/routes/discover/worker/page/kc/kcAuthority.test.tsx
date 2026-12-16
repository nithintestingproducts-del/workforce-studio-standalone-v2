import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { WorkerPageProvider } from '../context';
import { curatorProfile } from '../mocks/curator';
import { createSnapshot, type WorkerSnapshot } from '../state';
import { BulkPublishList } from './BulkPublishDialog';
import { useKc } from './useKc';

const FORBIDDEN = [/conversation/i, /channel/i, /answers only/i, /Assists to Acts/i, /Concierge/i, /\bsolved\b/i, /—/];

function render(node: () => JSX.Element) {
  const state: WorkerSnapshot = createSnapshot(curatorProfile, 'live', false);
  const value = { profile: curatorProfile, state, dispatch: () => undefined, goto: () => undefined, show: () => undefined, withUndo: () => undefined };
  const Page = node;
  return renderToStaticMarkup(<WorkerPageProvider value={value}><Page /></WorkerPageProvider>);
}

function BulkList() {
  const { kc } = useKc();
  return <BulkPublishList bulk={kc.bulkPublish} />;
}

const count = (html: string, pattern: RegExp) => (html.match(pattern) ?? []).length;
const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

describe('Bulk publish dialog list', () => {
  const html = render(BulkList);

  it('lists the five accepted articles with job, approver, evidence and edit', () => {
    const body = html.slice(html.indexOf('<tbody>'));
    expect(count(body, /<tr>/g)).toBe(5);
    for (const heading of ['Article', 'Job', 'Approved by', 'Evidence', 'Edit']) expect(html).toContain(`>${heading}</th>`);
    expect(text(html)).toMatch(/\d+ tickets?/);
  });

  it('says none of the forbidden words', () => {
    for (const pattern of FORBIDDEN) expect(text(html)).not.toMatch(pattern);
  });
});
