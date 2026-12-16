import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { allSkills, dispatchStudio, getStudioState, jobKnowledgeApps, knowledgeSourcesFor, workerById, workers, type WorkerId } from '../../../lib/studio';
import { SkillDock } from './SkillDock';

const render = (worker: 'tr' | 'sh', skillId: string, job = 0) =>
  renderToStaticMarkup(<MemoryRouter><SkillDock target={{ worker, job, skillId }} onClose={() => {}} /></MemoryRouter>);
const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
beforeEach(() => dispatchStudio({ type: 'reset' }));

describe('the skill panel', () => {
  it('has no on/off card for the skill: a skill cannot be switched off from here', () => {
    // tr2 is the first skill of Incident Deflection now: Match known resolution.
    const html = render('tr', 'tr2');
    const out = text(html);
    for (const gone of ['Turn off to send this step to a person', 'A person does this step now', 'Turn it off and a person does this step instead', 'It is off, so a person does this step']) expect(out).not.toContain(gone);
    expect(html).not.toContain('jb-dock-b-switch');
    expect(html).not.toContain('aria-label="Incident Deflection on"');
  });

  it('has no breadcrumb line or divider on top: the chip and the close button share the first row', () => {
    // tr2 (Match known resolution) is the first skill of Incident Deflection now.
    const html = render('tr', 'tr2');
    expect(html).not.toContain('jb-dock-head');
    expect(text(html)).not.toContain('Ticket Resolver › Job 1');
    expect(html).not.toContain('›');
    const row = html.slice(html.indexOf('class="jb-dock-tags"'), html.indexOf('</div>', html.indexOf('class="jb-dock-tags"')));
    expect(text(row)).toMatch(/Skill 1 of \d+/);
    expect(row).toContain('aria-label="Close skill details"');
    // It is the first thing in the panel, so the content moves up.
    expect(html.indexOf('class="jb-dock-scroll"')).toBeLessThan(html.indexOf('class="jb-dock-tags"'));
  });
});

describe('a knowledge skill inherits every source the worker has, and edits none of them', () => {
  it('shows the starting sources: Software Handler reads SharePoint and the Freshservice knowledge base', () => {
    const out = text(render('sh', 'sh6'));
    expect(out).toContain('SharePoint');
    expect(out).toContain('Freshservice knowledge base');
    expect(out).toContain('Inherited from Knowledge');
    expect(out).toContain('Edit on Knowledge');
  });

  it('a source added on Knowledge reaches the skill without any per-skill step, and nothing can be switched or edited here', () => {
    dispatchStudio({ type: 'srcAdd', worker: 'tr', app: 'Confluence' });
    const html = render('tr', 'tr2');
    expect(text(html)).toContain('Confluence');
    expect(knowledgeSourcesFor(getStudioState(), 'tr', 'tr2').map((entry) => entry.source.app)).toEqual(['Freshservice', 'Confluence']);
    // No switch per source, no Edit, no way to add one: Knowledge is the one place.
    expect(html).not.toContain('role="switch"');
    expect(text(html)).not.toContain('Add a source');
    expect(text(html)).not.toContain('Add another source');
    expect(html).not.toMatch(/<button[^>]*>Edit<\/button>/);
    expect(html).toContain('href="/discover/agents/resolver/knowledge"');
  });

  it('every skill that reads knowledge reads every source the worker has; the others are unaffected', () => {
    dispatchStudio({ type: 'srcAdd', worker: 'tr', app: 'Confluence' });
    for (const id of ['tr2', 'tr10', 'tr9']) expect(knowledgeSourcesFor(getStudioState(), 'tr', id).map((entry) => entry.source.app)).toEqual(['Freshservice', 'Confluence']);
    expect(knowledgeSourcesFor(getStudioState(), 'tr', 'tr1')).toEqual([]);
  });
});

/** What the skills sheet says a person may change, per skill. A skill that is not in the sheet is not locked. */
describe('read-only and editable skills follow the skills sheet', () => {
  const find = (worker: WorkerId, name: string) => {
    const entry = allSkills.find((item) => item.worker === worker && item.skill.name === name);
    if (!entry) throw new Error(`No skill ${name} on ${worker}`);
    return entry;
  };
  const open = (worker: WorkerId, name: string) => {
    const { job, skill } = find(worker, name);
    return renderToStaticMarkup(<MemoryRouter><SkillDock target={{ worker: worker as 'tr', job, skillId: skill.id }} onClose={() => {}} /></MemoryRouter>);
  };

  it('a read-only skill shows its tool as fixed, with no way to change it', () => {
    const html = open('tr', 'Update resolution notes');
    expect(find('tr', 'Update resolution notes').skill.edit).toBe('none');
    expect(text(html)).toContain('Fixed');
    expect(text(html)).toContain('Set by Freshservice. It can’t be changed here.');
    expect(html).not.toMatch(/<button[^>]*>Change<\/button>/);
    expect(text(html)).not.toContain('Changing a connector here changes it for this skill only');
  });

  it('a read-only skill with no tool offers none and says nothing about it', () => {
    const out = text(open('wc', 'Plan the work'));
    expect(out).not.toContain('No tool');
    expect(out).not.toContain('Compare apps on Connectors');
  });

  it('every skill the sheet marks "Add Tools" keeps its Freshservice tool fixed and offers Add a connector, never Change', () => {
    // Two run through workflows, one through ITAM. They behave the same.
    for (const [worker, name, tool] of [['hh', 'Reserve asset', 'Freshservice ITAM'], ['tr', 'Select resolution path', 'Freshservice workflows'], ['tr', 'Execute resolution path', 'Freshservice workflows']] as const) {
      expect(find(worker, name).skill.edit, name).toBe('tools');
      const html = open(worker, name);
      expect(text(html), name).toContain(tool);
      expect(text(html), name).toContain('Fixed');
      expect(html, name).not.toMatch(/<button[^>]*>Change<\/button>/);
      // "Add a connector" leaves the panel for the Connectors page, so it is a link button with the slanted arrow, not a plain button.
      expect(text(html), name).toContain('Add a connector');
      expect(html, name).toMatch(/data-variant="link"[^>]*data-size="mini"[\s\S]*?Add a connector/);
      expect(text(html), name).not.toContain('Add a connector on Connectors');
    }
  });

  it('a skill that reads knowledge shows its sources read-only, with a link to Knowledge, and has no Change on a tool', () => {
    expect(find('sh', 'Check entitlement, policy and licences').skill.edit).toBe('knowledge');
    const html = open('sh', 'Check entitlement, policy and licences');
    expect(html).not.toContain('role="switch"');
    expect(html).toContain('class="jb-srow');
    expect(text(html)).toContain('Inherited from Knowledge');
    expect(text(html)).not.toContain('Add another source');
    expect(html).not.toMatch(/<button[^>]*>Change<\/button>/);
  });

  it('the list of sources to add is one card per source, each with its own Connect button, and nothing is added until you connect', async () => {
    const { AddSource } = await import('../knowledge/AddSource');
    const before = getStudioState().sources.sh.map((source) => source.app);
    const html = renderToStaticMarkup(<MemoryRouter><AddSource worker="sh" skillId="sh3" variant="cards" onAdded={() => {}} /></MemoryRouter>);
    const rest = ['Confluence', 'Google Drive', 'SharePoint', 'Public website'].filter((app) => !before.includes(app));
    expect(rest.length).toBeGreaterThan(0);
    for (const app of rest) expect(html).toContain(`aria-label="Connect ${app}"`);
    expect(html.match(/class="jb-srccard"/g)).toHaveLength(rest.length);
    expect(text(html)).toContain('Connect with a sign-in');
    expect(getStudioState().sources.sh.map((source) => source.app)).toEqual(before);
  });

  it('connecting a source adds it and turns it on for this skill, and a source the worker has is no longer offered', () => {
    const { skill } = find('sh', 'Check entitlement, policy and licences');
    const index = getStudioState().sources.sh.length;
    dispatchStudio({ type: 'srcAdd', worker: 'sh', app: 'Google Drive' });
    dispatchStudio({ type: 'srcSkill', worker: 'sh', index, skill: skill.id });
    expect(getStudioState().sources.sh[index]!.app).toBe('Google Drive');
    expect(getStudioState().sources.sh[index]!.readBy).toContain(skill.id);
    expect(text(open('sh', 'Check entitlement, policy and licences'))).toContain('Google Drive');
  });

  it('a skill the sheet marks read only has no Change button', () => {
    for (const name of ['Retrieve similar tickets', 'Update resolution notes']) {
      const { skill } = find('tr', name);
      expect(skill.edit, name).toBe('none');
      expect(open('tr', name)).not.toMatch(/<button[^>]*>Change<\/button>/);
    }
  });

  it('every Freshservice AI skill is fixed, wherever it appears', () => {
    const copilot = allSkills.filter((item) => item.skill.tool?.app === 'Freshservice AI');
    expect(copilot.length).toBeGreaterThan(30);
    // Select resolution path used to be the one exception; the sheet runs it through workflows now, so there is none.
    for (const item of copilot) {
      expect(item.skill.edit, `${item.worker}:${item.skill.name}`).toBe('none');
    }
  });

  it('is set on every skill, and exactly the five in the sheet can be changed', () => {
    // No skill is left unset, because an unset skill reads as "nothing is locked".
    expect(allSkills.filter((item) => item.skill.edit === undefined)).toHaveLength(0);
    const open5 = allSkills.filter((item) => item.skill.edit !== 'none').map((item) => `${item.worker}:${item.skill.name}:${item.skill.edit}`).sort();
    expect(open5).toEqual([
      'hh:Reserve asset:tools',
      'sh:Check entitlement, policy and licences:knowledge',
      'tr:Execute resolution path:tools',
      'tr:Match known resolution:knowledge',
      'tr:Select resolution path:tools',
    ]);
    expect(find('kc', 'Remove personal data').skill.edit).toBe('none');
    // Concierge has no editable tool at all.
    expect(allSkills.filter((item) => item.worker === 'wc').every((item) => item.skill.edit === 'none')).toBe(true);
    // Five workers from the content file, plus Freshworker, whose one job holds the 14 Work assist skills (read only).
    expect(workers).toHaveLength(8);
    expect(workerById('mc').jobs.flatMap((job) => job.skills)).toHaveLength(14);
  });

});

describe('A skill that uses Freshservice workflows shows the MCP tool, not the workflow', () => {
  it('names Freshservice workflows in the description and the card, says MCP, and never names the workflow that runs', () => {
    const entry = allSkills.find((item) => item.worker === 'tr' && item.skill.name === 'Execute resolution path')!;
    const html = renderToStaticMarkup(<MemoryRouter><SkillDock target={{ worker: 'tr', job: entry.job, skillId: entry.skill.id }} onClose={() => {}} /></MemoryRouter>);
    const out = text(html);
    expect(out).toContain('It works through Freshservice workflows.');
    expect(out).not.toContain('Reset password');
    expect(out).toContain('Freshservice workflows MCP');
    expect(out).not.toContain('MCP powered by Freshworks');
    // The "This is the MCP workflow" note is gone: the card already says MCP, and the line only added noise.
    expect(out).not.toContain('This is the MCP workflow');
    // Another tool can still be added from here.
    expect(out).toContain('Add a connector');
    expect(out).not.toContain('Add a connector on Connectors');
    expect(out).not.toContain('Based on the intent');
  });
});

describe('Every Freshservice workflows skill reads the same, whether or not its tool could be changed before', () => {
  it('Execute resolution path matches Select resolution path: a fixed card, no Working or Change, no note about changing a tool', () => {
    const pane = (name: string) => {
      const entry = allSkills.find((item) => item.worker === 'tr' && item.skill.name === name)!;
      return renderToStaticMarkup(<MemoryRouter><SkillDock target={{ worker: 'tr', job: entry.job, skillId: entry.skill.id }} onClose={() => {}} /></MemoryRouter>);
    };
    for (const name of ['Execute resolution path', 'Select resolution path']) {
      const html = pane(name);
      const out = text(html);
      expect(out, name).toContain('Fixed');
      expect(out, name).toContain('Included with Freshservice.');
      expect(out, name).toContain('Add a connector');
      expect(out, name).not.toContain('Working');
      expect(out, name).not.toContain('Changing a connector here changes it for this skill only');
      expect(html, name).not.toMatch(/<button[^>]*>Change<\/button>/);
    }
  });
});

describe('Connect once on Tools: every skill that can use the connector has it', () => {
  const dock = (worker: WorkerId, name: string) => {
    const entry = allSkills.find((item) => item.worker === worker && item.skill.name === name)!;
    return text(renderToStaticMarkup(<MemoryRouter><SkillDock target={{ worker: worker as 'tr', job: entry.job, skillId: entry.skill.id }} onClose={() => {}} /></MemoryRouter>));
  };
  afterEach(() => dispatchStudio({ type: 'reset' }));

  it('a knowledge connector joins every skill that reads knowledge, beside the Freshservice KB, and leaves when disconnected', () => {
    dispatchStudio({ type: 'chat', app: 'Google Drive', on: true });
    for (const [worker, name] of [['tr', 'Match known resolution'], ['sh', 'Check entitlement, policy and licences'], ['hh', 'Check entitlement and policy']] as const) {
      const out = dock(worker, name);
      expect(out, name).toContain('Google Drive');
      expect(out, name).toContain('Freshservice knowledge base');
    }
    dispatchStudio({ type: 'chat', app: 'Google Drive', on: false });
    expect(dock('tr', 'Match known resolution')).not.toContain('Google Drive');
  });

  it('Atlassian reads as Confluence', () => {
    dispatchStudio({ type: 'chat', app: 'Atlassian', on: true });
    expect(dock('tr', 'Match known resolution')).toContain('Confluence');
  });

  it('any other connected connector gets its own card beside Freshservice workflows, on every workflows skill', () => {
    expect(dock('tr', 'Select resolution path')).not.toContain('Jira MCP');
    dispatchStudio({ type: 'chat', app: 'Jira', on: true });
    for (const [worker, name] of [['tr', 'Select resolution path'], ['tr', 'Execute resolution path'], ['hh', 'Run workflow and track']] as const) {
      expect(dock(worker, name), name).toContain('Jira MCP');
    }
    // A knowledge connector is not a workflow app.
    dispatchStudio({ type: 'chat', app: 'Box', on: true });
    expect(dock('tr', 'Select resolution path')).toContain('Jira MCP');
  });
});

describe('Knowledge Curator: a knowledge app joins the jobs that read the Freshservice knowledge base', () => {
  it('Confluence, Google Drive and SharePoint connected beside it appear on every job that reads the knowledge base', () => {
    const kcJobs = workerById('kc').jobs;
    const reads = kcJobs.map((job) => job.skills.map((skill) => skill.id)).filter((ids) => ids.some((id) => knowledgeSourcesFor(getStudioState(), 'kc', id).length));
    expect(reads.length).toBeGreaterThan(0);
    for (const ids of reads) expect(jobKnowledgeApps(getStudioState(), 'kc', ids)).not.toContain('Confluence');
    // Confluence is connected on Tools through Atlassian, Google Drive through its own connector.
    dispatchStudio({ type: 'chat', app: 'Atlassian', on: true });
    dispatchStudio({ type: 'chat', app: 'Google Drive', on: true });
    for (const ids of reads) {
      const apps = jobKnowledgeApps(getStudioState(), 'kc', ids);
      expect(apps).toContain('Freshservice');
      expect(apps).toEqual(expect.arrayContaining(['Confluence', 'Google Drive']));
    }
  });
});

describe('Knowledge Curator: the skill panel counts the knowledge connectors, like the card does', () => {
  it('"Find overlapping articles" says "3 connectors it uses" with a card for each, once Confluence and Google Drive are added', () => {
    dispatchStudio({ type: 'reset' });
    const job = workerById('kc').jobs[1]!;
    const skill = job.skills[0]!;
    const panel = () => renderToStaticMarkup(<MemoryRouter><SkillDock target={{ worker: 'kc', job: 1, skillId: skill.id }} onClose={() => {}} /></MemoryRouter>);
    expect(text(panel())).toContain('Connector it uses');
    dispatchStudio({ type: 'srcAdd', worker: 'kc', app: 'Confluence' });
    dispatchStudio({ type: 'srcAdd', worker: 'kc', app: 'Google Drive' });
    const out = text(panel());
    expect(out).toContain('3 connectors it uses');
    for (const app of ['Confluence', 'Google Drive']) expect(out).toContain(app);
    // A skill that does not read the knowledge base is unchanged.
    const other = renderToStaticMarkup(<MemoryRouter><SkillDock target={{ worker: 'kc', job: 1, skillId: job.skills[1]!.id }} onClose={() => {}} /></MemoryRouter>);
    expect(text(other)).not.toContain('connectors it uses');
  });
});

describe('the skill panel shows every connector the skill goes through', () => {
  it('Freshservice workflows plus a connected Asana read "2 connectors" at the top, in the sentence and in the cards', () => {
    dispatchStudio({ type: 'reset' });
    const e = allSkills.find((s) => s.worker === 'tr' && s.skill.tool?.app === 'Freshservice workflows')!;
    const panel = () => renderToStaticMarkup(<MemoryRouter><SkillDock target={{ worker: 'tr', job: e.job, skillId: e.skill.id }} onClose={() => {}} /></MemoryRouter>);
    expect(text(panel())).not.toContain('2 connectors');
    dispatchStudio({ type: 'chat', app: 'Asana', on: true });
    const html = panel();
    const out = text(html);
    expect(out).toContain('2 connectors');
    expect(out).toContain('It works through Freshservice workflows and Asana');
    expect(out).toContain('2 connectors it uses');
    // The diagram at the top counts them too (it is hidden from screen readers; the sentence says it in words).
    expect((html.match(/class="jb-diagram"[\s\S]*?2 connectors/g) ?? []).length).toBe(1);
  });
});
