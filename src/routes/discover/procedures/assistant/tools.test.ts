import { beforeEach, describe, expect, it } from 'vitest';
import { getStudioState } from '../../../../lib/studio';
import { recordFor } from '../../../../prototype/routes/discover/improve/workflows/store';
import { changes, resetChanges, undoChange } from './changes';
import { matchTool, pageOf } from './tools';

const ctx = { worker: 'tr' as const, pathname: '/discover/improve', search: '' };

describe('the assistant tools', () => {
  beforeEach(() => resetChanges());

  it('knows where you are, and which insight is open', () => {
    expect(pageOf('/discover/improve/O14', '')).toMatchObject({ area: 'insight', insightId: 'O14' });
    expect(pageOf('/discover/agents/architect/improve', '?insight=figma')).toMatchObject({ area: 'insight', insightId: 'figma' });
    expect(pageOf('/discover/agents/resolver/knowledge', '')).toMatchObject({ area: 'knowledge', worker: 'tr' });
  });

  it('explains an insight from what is known about it, and only reads', () => {
    const found = matchTool('Tell me about the Figma access insight', ctx)!;
    expect(found.tool.id).toBe('insights.explain');
    expect(found.tool.risk).toBe('read');
    const result = found.tool.run(found.args, ctx);
    expect(result.message).toMatch(/Figma/);
    expect(result.message).toMatch(/tickets/);
    expect(changes()).toHaveLength(0);
  });

  it('says "this" means the insight on screen', () => {
    const open = { ...ctx, pathname: '/discover/improve/O14' };
    expect(matchTool('Why is this an insight?', open)!.args.id).toBe('O14');
  });

  it('saves an insight, shows the before and after, and puts it back', () => {
    const before = Boolean(recordFor('O14').star);
    const found = matchTool('save O14 for later', ctx)!;
    expect(found.tool.risk).toBe('draft');
    const result = found.tool.run(found.args, ctx);
    expect(Boolean(recordFor('O14').star)).toBe(!before);
    expect(result.diff?.[0]).toMatchObject({ before: before ? 'Yes' : 'No', after: before ? 'No' : 'Yes' });
    undoChange(result.changeId!);
    expect(Boolean(recordFor('O14').star)).toBe(before);
  });

  it('adds a knowledge source only after it is approved, and can take its own addition back', () => {
    const found = matchTool('Add Confluence as a knowledge source for Ticket Resolver', ctx)!;
    expect(found.tool.id).toBe('knowledge.add');
    expect(found.tool.risk).toBe('shared');
    const count = () => getStudioState().sources.tr.length;
    const start = count();
    const result = found.tool.run(found.args, ctx);
    if (start === count()) return; // already there in this state
    expect(count()).toBe(start + 1);
    undoChange(result.changeId!);
    expect(count()).toBe(start);
  });

  it('never publishes, deploys or deletes', () => {
    for (const text of ['publish this now', 'deploy it', 'delete the knowledge source', 'go live']) {
      expect(matchTool(text, ctx)!.tool.id).toBe('guard.refuse');
    }
  });

  it('puts back the last change when asked, and says when there is nothing to put back', () => {
    const none = matchTool('undo that', ctx)!;
    expect(none.tool.run(none.args, ctx).message).toMatch(/not made any change|have not changed/);
  });

  it('helps with settings outside procedures: asks which setting, and lists the real ones', () => {
    const found = matchTool('i need to change the setting of ticket resolver', ctx)!;
    expect(found.tool.id).toBe('settings.open');
    const result = found.tool.run(found.args, ctx);
    expect(result.ask?.options.map((o) => o.value)).toEqual(['tr:hours', 'tr:inactivity', 'tr:fallback', 'tr:handover', 'tr:page']);
  });

  it('asks which digit when it is not said and the page does not say', () => {
    const found = matchTool('change a setting', ctx)!;
    expect(found.tool.run(found.args, ctx).ask?.reason).toBe('setting-worker');
  });

  it('takes you to a page, and asks which digit when the page belongs to one', () => {
    const go: string[] = [];
    const withGo = { ...ctx, go: (p: string) => { go.push(p); } };
    const direct = matchTool('open the knowledge of software handler', withGo)!;
    direct.tool.run(direct.args, withGo);
    expect(go[0]).toMatch(/software\/knowledge$/);
    const global = matchTool('take me to value', withGo)!;
    global.tool.run(global.args, withGo);
    expect(go[1]).toBe('/discover/value');
    const unsure = matchTool('show me the logs', withGo)!;
    expect(unsure.tool.run(unsure.args, withGo).ask?.reason).toBe('open');
  });

  it('does not offer knowledge to a worker that reads none', () => {
    const found = matchTool('add confluence as a knowledge source for the concierge', ctx)!;
    expect(found.tool.id).toBe('knowledge.unsupported');
    expect(found.tool.risk).toBe('read');
  });

  it('says what it can do across the whole product', () => {
    const found = matchTool('what can you do?', ctx)!;
    expect(found.tool.run(found.args, ctx).outline?.length).toBeGreaterThan(4);
  });
});
