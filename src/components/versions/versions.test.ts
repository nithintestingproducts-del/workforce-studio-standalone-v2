import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const src = readFileSync(new URL('./WorkerVersions.tsx', import.meta.url), 'utf8');

describe('Undeployed changes, in a live worker', () => {
  it('has one button on the card, Update deployment, and no way to view the changes in a slider', () => {
    expect(src).toContain('>Update deployment</TextButton>');
    expect(src).toContain('title="Updates waiting"');
    expect(src).not.toContain('>Publish</TextButton>');
    expect(src).not.toContain('Unpublished');
    expect(src).not.toContain('Undeployed');
    for (const gone of ['View changes', 'View all changes', 'SliderPanel', 'VersionSlider', 'Timeline', 'vs-link', 'vs-card-open']) expect(src, gone).not.toContain(gone);
  });

  it('lists what goes live in the Update deployment dialog, and the version chip opens nothing', () => {
    // Each worker updates itself: Concierge uses its own deployment; every other worker publishes only itself.
    expect(src).toContain("type: 'updateDeployment'");
    expect(src).toContain("type: 'publish', worker");
    expect(src).toContain('workerPending(state, worker)');
    expect(src).toContain('items={changes.map(');
    expect(src).toContain('<ChangeSummary changes={items}');
    expect(src).toContain('<span className={`vs-live-btn');
    expect(src).not.toContain('Open versions');
  });
});

describe('the card in the navigation steps aside on the Deploy page', () => {
  const side = readFileSync(new URL('../../routes/discover/nav/WorkerSidebar.tsx', import.meta.url), 'utf8');
  it('hides the Undeployed changes card where the bar at the foot of the page already has Update deployment', () => {
    expect(side).toContain('{onDeploy ? null : versions.card}');
    expect(side).toMatch(/onDeploy = \/\^\\\/discover\\\/\(deploy\|agents\\\/\[\^\/\]\+\\\/\(deploy\|channels\|go-live\)\)/);
  });
});
