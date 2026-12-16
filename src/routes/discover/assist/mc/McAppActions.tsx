import { useState } from 'react';
import { Icon, IconButton, TextButton, Toggle } from '@freshworks/dew-components';
import { appIconUrl } from './mcAssets';
import './mc.css';

/**
 * Freshworker's App actions, brought in as the designer built them (my-digit prototype): the apps on the left, and for the one
 * picked, whether Freshworker may use it, which agent groups can, and when each read-only and write action is allowed or
 * waits for approval. Only Jira is filled in; the other apps say so. Layout, words and data are theirs; the switch, the buttons and the
 * approval picker are Dew's.
 */
type Action = { name: string; groups: { kind: 'default' | 'custom'; count: number } };
type App = { id: string; name: string; logo: string; large?: string; glow?: string; read?: Action[]; write?: Action[] };

const action = (name: string): Action => ({ name, groups: { kind: 'default', count: 0 } });
const logo = (id: string) => appIconUrl(id);

const APPS: App[] = [
  {
    id: 'jira', name: 'Jira', logo: logo('jira'), large: logo('jira-28'), glow: logo('jira-glow'),
    read: ['Get issue details', 'Get project metadata', 'List recent issues', 'Read issue comments', 'Search issues'].map(action),
    write: [action('Get issue details'), action('Get project metadata'), { name: 'List recent issues', groups: { kind: 'custom', count: 24 } }, action('Read issue comments'), action('Search issues')],
  },
  { id: 'stripe', name: 'Stripe', logo: logo('stripe') },
  { id: 'workday', name: 'Workday', logo: logo('workday') },
  { id: 'teams', name: 'Microsoft Teams', logo: logo('teams') },
  { id: 'slack', name: 'Slack', logo: logo('slack') },
  { id: 'github', name: 'GitHub', logo: logo('github') },
  { id: 'pagerduty', name: 'PagerDuty', logo: logo('pagerduty') },
  { id: 'okta', name: 'Okta', logo: logo('okta') },
  { id: 'intune', name: 'Microsoft Intune', logo: logo('intune') },
  { id: 'salesforce', name: 'Salesforce', logo: logo('salesforce') },
];

const WHEN = [{ value: 'always', label: 'Always allowed' }, { value: 'approval', label: 'Approval required' }];

function Approval({ value, onChange, boxed, locked, label }: { value: string; onChange?: (v: string) => void; boxed?: boolean; locked?: boolean; label: string }) {
  // Their compact inline picker: a native select drawn as text with a check or the approval mark, and a chevron. Dew's Select is a
  // full-width field and would change the table, so this one control keeps the designer's own.
  return (
    <label className={`mca-sel${boxed ? ' is-boxed' : ''}${locked ? ' is-locked' : ''}`}>
      {value === 'always'
        ? <span className="mca-ok" aria-hidden="true"><Icon name="CircleCheck" size="sm" /></span>
        : <img src={appIconUrl('approval-required')} alt="" width={14} height={14} />}
      <select aria-label={label} value={value} disabled={locked} onChange={(event) => onChange?.(event.target.value)}>
        {WHEN.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <span className="mca-chev" aria-hidden="true"><Icon name="ChevronDown" size="sm" /></span>
    </label>
  );
}

function ActionsTable({ app, kind, actions, initial }: { app: App; kind: string; actions: Action[]; initial: string }) {
  const [all, setAll] = useState(initial);
  const [rows, setRows] = useState<Record<string, string>>({});
  const locked = all === 'approval';
  const lower = kind.toLowerCase();
  return (
    <section className="mca-sec" aria-label={`${kind} actions`}>
      <div className="mca-sec-h">
        <div className="mca-sec-row">
          <h3>{`${kind} actions`}</h3>
          <span className="mca-count">12</span>
          <span className="mca-info" aria-hidden="true"><Icon name="CircleInfo" size="sm" /></span>
        </div>
        <p>{`Choose when Freshworker can perform these ${lower} actions via ${app.name}.`}</p>
      </div>
      <div className="mca-table" role="table" aria-label={`${kind} actions`}>
        <div className="mca-tr is-head" role="row">
          <span role="columnheader">Action</span>
          <span role="columnheader" className="mca-g"><span className="mca-info" aria-hidden="true"><Icon name="CircleInfo" size="sm" /></span>Groups</span>
          <span role="columnheader" className="mca-a">
            <span className="mca-info" aria-hidden="true"><Icon name="CircleInfo" size="sm" /></span>
            Approval:
            <Approval boxed value={all} onChange={(next) => { setAll(next); setRows({}); }} label={`Approval for all ${lower} actions`} />
          </span>
        </div>
        {actions.map((x) => (
          <div key={x.name} className="mca-tr" role="row">
            <span role="cell">{x.name}</span>
            <span role="cell" className="mca-g">
              <span className="mca-gtag">
                <Icon name={x.groups.kind === 'custom' ? 'Admin/RequesterGroup' : 'Link'} size="sm" />
                {x.groups.kind === 'custom' ? 'Custom' : 'Default'}
                <span className="mca-count is-sm">{x.groups.count}</span>
              </span>
              <IconButton iconName="Edit" size="mini" type="button" aria-label={`Edit groups for ${x.name}`} />
            </span>
            <span role="cell" className="mca-a">
              <Approval value={locked ? 'approval' : rows[x.name] ?? all} locked={locked} onChange={(next) => setRows({ ...rows, [x.name]: next })} label={`Approval for ${x.name}`} />
            </span>
          </div>
        ))}
        <TextButton variant="link" size="mini" type="button" className="mca-view">View all</TextButton>
      </div>
    </section>
  );
}

export function McAppActions() {
  const [id, setId] = useState('jira');
  const [q, setQ] = useState('');
  const [on, setOn] = useState<Record<string, boolean>>({});
  const app = APPS.find((x) => x.id === id) ?? APPS[0]!;
  const shown = APPS.filter((x) => x.name.toLowerCase().includes(q.trim().toLowerCase()));
  const enabled = !!on[app.id];
  return (
    <div className="mca">
      <nav className="mca-side" aria-label="Apps">
        <h2>App actions</h2>
        <label className="mca-search">
          <img src={appIconUrl('search')} alt="" width={16} height={16} />
          <input type="search" aria-label="Search apps" placeholder="Search apps" value={q} onChange={(event) => setQ(event.target.value)} />
        </label>
        <ul className="mca-apps">
          {shown.map((x) => (
            <li key={x.id}>
              <button type="button" className={`mca-app${x.id === id ? ' is-on' : ''}`} aria-current={x.id === id} onClick={() => setId(x.id)}>
                <img src={x.logo} alt="" />{x.name}
              </button>
            </li>
          ))}
          <li>
            <button type="button" className="mca-app mca-more"><Icon name="Apps" size="sm" />Connect more apps</button>
          </li>
        </ul>
      </nav>
      <div className="mca-main" key={app.id}>
        <header className="mca-head">
          <div className="mca-id">
            <span className="mca-logo" aria-hidden="true">
              <img className="glow" src={app.glow ?? app.logo} alt="" />
              <img className="main" src={app.large ?? app.logo} alt="" />
            </span>
            <div className="mca-title">
              <h1>{app.name}</h1>
              <p>{`Configure how Freshworker invokes ${app.name} actions. `}<a href="#" onClick={(event) => event.preventDefault()}>Learn more</a></p>
            </div>
          </div>
          <div className="mca-state">
            {enabled ? null : <span className="mca-tag">Disabled in Freshworker<Icon name="CircleInfo" size="sm" /></span>}
            <Toggle checked={enabled} aria-label={`${app.name} actions in Freshworker`} onChange={(next: boolean) => setOn({ ...on, [app.id]: next })} />
          </div>
        </header>
        <section className="mca-groups is-warn" aria-label="Default groups">
          <div className="mca-groups-head">
            <h3>Default groups</h3>
            <p>{`Select which agent groups should access ${app.name} actions via Freshworker.`}</p>
            <TextButton variant="secondary" size="mini" type="button" prefixIcon="Admin/RequesterGroup" className="mca-btn">
              Manage groups<span className="mca-count">0</span>
            </TextButton>
          </div>
          <p className="mca-warn" role="status">
            <Icon name="Warning" size="sm" />
            <span>{`Currently, no agent groups can access ${app.name} actions. Start by adding groups.`}</span>
          </p>
        </section>
        {app.read && app.write ? (
          <>
            <ActionsTable app={app} kind="Read-only" actions={app.read} initial="always" />
            <ActionsTable app={app} kind="Write" actions={app.write} initial="approval" />
          </>
        ) : (
          <p className="mca-empty">{`Actions for ${app.name} are not set up in this prototype yet.`}</p>
        )}
      </div>
    </div>
  );
}
