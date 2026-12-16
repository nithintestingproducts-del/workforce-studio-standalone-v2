import { MC_JOBS } from '../assist/mc/mcJobsData';
import { insightById } from '../improve/logic';
import { workerById, workerIdFromSlug, workerPath, type WorkerId } from '../../../lib/studio';
import { procedureById } from '../procedures/store';

const STUDIO: Record<string, string> = {
  overview: 'Overview', monitor: 'Monitor', improve: 'Improve', value: 'Value', roster: 'Digits', knowledge: 'Knowledge', tools: 'Connectors',
  conversations: 'Conversation', 'studio-settings': 'Settings',
};
const WORKER_PAGE: Record<string, string> = {
  overview: 'Overview', 'app-actions': 'App actions', knowledge: 'Knowledge', connectors: 'Connectors', tools: 'Connectors', jobs: 'Jobs', procedures: 'Skills', settings: 'Settings',
  performance: 'Performance', recommendations: 'Recommendations', logs: 'Logs', deploy: 'Deploy', channels: 'Deploy', 'go-live': 'Deploy',
};
const cap = (text: string) => (text ? text[0].toUpperCase() + text.slice(1).replace(/-/g, ' ') : text);

/** `to` is where the crumb goes. The last crumb is the page you are on, so it is the current page and not a link. */
export type Crumb = { label: string; to: string };
export type Crumbs = { items: Crumb[]; worker: WorkerId | null };

/** What the first crumb is called, and where it goes. */
const ROOT: Crumb = { label: 'Workforce Studio', to: '/discover/overview' };

/**
 * The Freshservice top bar's breadcrumb, from the page you are on: Workforce Studio, then the worker (if any), then the page, then the job
 * or skill you are inside. Every level above the page links back to it. The design system's Breadcrumb folds the middle levels into a
 * menu once there are more than three, and shows them in full up to three.
 */
export function crumbsFor(pathname: string, search = ''): Crumbs {
  // Workflow Automator is a Freshservice admin page that sits beside the Studio: it is only its own name.
  if (pathname.startsWith('/workflow-automator')) {
    const home = { label: 'Workflow Automator', to: '/workflow-automator' };
    return { items: pathname.replace(/\/$/, '') === '/workflow-automator' ? [home] : [home, { label: 'Workflow', to: pathname }], worker: null };
  }
  const parts = pathname.replace(/^\/discover\/?/, '').split('/').filter(Boolean);
  // The Studio's own home is just its name: there is nowhere above it, and nothing under it to name.
  if (!parts.length || parts[0] === 'overview') return { items: [ROOT], worker: null };
  if (parts[0] === 'analyse') return { items: [{ label: 'Reports and Insights', to: '/discover/analyse' }], worker: null };
  const items: Crumb[] = [ROOT];
  if (parts[0] === 'agents' && parts[1]) {
    const worker = workerIdFromSlug(parts[1]);
    const base = `/discover/agents/${parts[1]}`;
    items.push({ label: worker ? workerById(worker).name : cap(parts[1]), to: worker ? workerPath(worker) : base });
    const page = parts[2] ?? 'overview';
    items.push({ label: WORKER_PAGE[page] ?? cap(page), to: `${base}/${page}` });
    // Inside a job: its name, a level below Jobs, so Jobs is always one step back.
    if (page === 'jobs' && parts[3] && worker) {
      // Freshworker's jobs are the designer's three, not the one the Studio model keeps.
      const job = worker === 'mc' ? { name: MC_JOBS[Number(parts[3]) - 1]?.n } : workerById(worker).jobs[Number(parts[3]) - 1];
      items.push({ label: job?.name ?? `Job ${parts[3]}`, to: `${base}/jobs/${parts[3]}` });
      // Inside one of its skills: the skill's own page.
      if (parts[4] === 'skills' && parts[5]) items.push({ label: cap(parts[5]), to: pathname });
    }
    // Inside Procedures: a new one, or the one being edited, a level below Procedures so Procedures is one step back.
    if (page === 'procedures' && parts[3] && worker) {
      items.push({ label: parts[3] === 'new' ? 'New skill' : procedureById(parts[3])?.name ?? 'Skill', to: pathname });
      return { items, worker };
    }
    // Inside one conversation: its number, a level below Logs, so Logs is one step back.
    if (page === 'logs' && parts[3]) items.push({ label: `#${parts[3]}`, to: `${base}/logs/${parts[3]}` });
    // A fix opened on a worker's Overview: the Overview is one step back, and the last crumb names the fix.
    const fix = page === 'overview' ? insightById(new URLSearchParams(search).get('insight') ?? '') : undefined;
    if (fix) {
      const period = new URLSearchParams(search).get('period');
      items[items.length - 1] = { ...items[items.length - 1], to: `${base}/overview${period ? `?period=${period}` : ''}` };
      items.push({ label: fix.row.fix, to: `${pathname}${search}` });
      return { items, worker };
    }
    // The last level is the page you are on.
    items[items.length - 1] = { ...items[items.length - 1], to: pathname };
    return { items, worker };
  }
  // Settings' activity log: a level below Settings, so Settings is one step back.
  if (parts[0] === 'studio-settings' && parts[1] === 'activity-log') {
    items.push({ label: 'Settings', to: '/discover/studio-settings' }, { label: 'Activity log', to: pathname });
    return { items, worker: null };
  }
  items.push({ label: STUDIO[parts[0]] ?? cap(parts[0]), to: pathname });
  return { items, worker: null };
}
