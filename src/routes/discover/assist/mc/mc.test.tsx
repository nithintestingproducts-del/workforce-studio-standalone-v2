import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { McAppActions } from './McAppActions';
import { McJobs } from './McJobs';
import { MC_JOBS } from './mcJobsData';
import { PAGE_LABEL, PAGE_SUB, workerNav } from '../../../../lib/studio';

const html = (el: JSX.Element) => renderToStaticMarkup(<MemoryRouter>{el}</MemoryRouter>);
const text = (h: string) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

describe('Freshworker Jobs and App actions, from the my-digit prototype', () => {
  it('has the designer\'s three jobs and fourteen skills, not in sequence', () => {
    expect(MC_JOBS.map((j) => j.n)).toEqual(['Context briefing', 'Resolution guidance', 'Offload busywork']);
    expect(MC_JOBS.flatMap((j) => j.s)).toHaveLength(14);
    const t = text(html(<McJobs />));
    for (const job of MC_JOBS) expect(t).toContain(job.n);
    expect(t).toContain('Summary Generator');
    // The same frame as every Jobs page, with only a start (it helps inside a ticket, so nothing is handed over).
    expect(t).toContain('Starts when');
    expect(t).toContain('Whenever a ticket is handled by a human');
    expect(t).not.toContain('If it can’t finish');
    expect(t).toContain('4 skills');
    expect(html(<McJobs />)).not.toContain('jb-chip');
  });

  it('a job lists its skills with a switch each, and Configure where the designer put one', () => {
    const h = html(<McJobs jobNumber="1" />);
    const t = text(h);
    expect(t).not.toContain('Job 1 of 3');
    expect(t).toContain('4 skills');
    for (const skill of ['Summary Generator', 'Requester Profile', 'Translator', 'Sentiment Analysis']) expect(t).toContain(skill);
    expect(h.match(/Configure (Summary Generator|Sentiment Analysis)/g)).toHaveLength(2);
    expect(text(html(<McJobs jobNumber="2" />))).toContain('Ask AI');
    expect(text(html(<McJobs jobNumber="9" />))).toContain('That job does not exist');
  });

  it('App actions opens on Jira with read-only and write actions, and says the other apps are not set up', () => {
    const t = text(html(<McAppActions />));
    for (const phrase of ['Jira', 'Stripe', 'Salesforce', 'Connect more apps', 'Default groups', 'Read-only actions', 'Write actions', 'Get issue details', 'Always allowed', 'Approval required']) expect(t).toContain(phrase);
    expect(t).toContain('Freshworker');
    expect(t).not.toContain('My Digit');
  });

  it('App actions is a page of Freshworker only, after Jobs', () => {
    expect(workerNav('mc', true)[0]!.pages).toEqual(['knowledge', 'jobs', 'app-actions']);
    expect(workerNav('tr', true).flatMap((s) => s.pages)).not.toContain('app-actions');
    expect(PAGE_LABEL['app-actions']).toBe('App actions');
    expect(PAGE_SUB['app-actions']('Freshworker')).toBe('Freshworker can recommend internal and third-party actions to your agents while they work on a conversation.');
  });
});
