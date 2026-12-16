import { Fragment, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Icon, Search, Tag, TextButton } from '@freshworks/dew-components';
import WorkerAvatar from '../../components/WorkerAvatar';
import { DewSelect } from '../../components/ui/DewSelect';
import { PageHeader } from '../../components/ui';
import { Tabs } from '../../components/ui/Tabs';
import { WORKER_SLUG, useStudio, workerById, workerStatus } from '../../lib/studio';
import { GROUPS, ROLES, SCOPE_LABEL, SCOPE_LINE, identityStore, modeSummary, useIdentities, type Identity, type Scope } from '../analytics/identity';
import { seedExampleCrew } from '../seed';
import '../analytics/analytics.css';

type Status = 'all' | 'active' | 'inactive';

function ScopeCell({ scope, groups }: { scope: Scope; groups: string[] }) {
  if (scope !== 'group') return <>{SCOPE_LABEL[scope]}</>;
  return <span className="ad-scope"><span>Group</span><small>{groups[0]}{groups.length > 1 ? <span className="ad-more">+{groups.length - 1}</span> : null}</small></span>;
}

/**
 * Admin › Digital workers: each Digit as an identity in your helpdesk, with its role, scope and groups, and its jobs under it.
 * After "NHI · Digital Workers in Admin › Agents" (Figma). Example data.
 */
export default function Admin() {
  useState(() => { seedExampleCrew(); return true; });
  const navigate = useNavigate();
  const ids = useIdentities();
  const studio = useStudio();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<Status>('all');
  const [mode, setMode] = useState('all');
  const [overrides, setOverrides] = useState(false);
  const [open, setOpen] = useState<Record<string, boolean>>({ tr: true });
  const active = (i: Identity) => workerStatus(studio, i.id) === 'live';
  const shown = ids.filter((i) => {
    const name = workerById(i.id).name.toLowerCase();
    if (query.trim() && !name.includes(query.trim().toLowerCase())) return false;
    if (status === 'active' && !active(i)) return false;
    if (status === 'inactive' && active(i)) return false;
    if (mode !== 'all' && !i.jobs.some((j) => j.mode === mode)) return false;
    if (overrides && !i.jobs.some((j) => j.overridden)) return false;
    return true;
  });

  return (
    <div className="an-page">
      <PageHeader title="Admin" lede="Who your Digits are in your helpdesk, and what each one may reach." />
      <Tabs label="Admin" value="digits" onChange={() => undefined} items={[{ id: 'digits', label: `Digital workers (${ids.length})` }]} />
      <p className="ad-about">Each Digit works in your helpdesk as its own identity. It never signs in as a person and takes no seat. Its <b>role</b> decides what it may do, its <b>scope</b> which tickets it may see. Jobs inherit both unless you override one.</p>
      <div className="ad-layout">
        <div className="ad-main">
          <div className="ad-filters">
            <Search className="ad-search" aria-label="Search digital workers" placeholder="Search digital workers" value={query} onValueChange={setQuery} />
            <div className="ad-selects">
            <DewSelect className="ad-select" label="Status" value={status} onChange={(v) => setStatus(v as Status)} options={[{ value: 'all', label: 'Status: All' }, { value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }]} />
            <DewSelect className="ad-select" label="Execution mode" value={mode} onChange={setMode} options={[{ value: 'all', label: 'Execution mode: All' }, { value: 'Autonomous', label: 'Autonomous' }, { value: 'Intersection', label: 'Intersection' }, { value: 'Invoking user', label: 'Invoking user' }]} />
            <label className="ad-check"><input type="checkbox" checked={overrides} onChange={(e) => setOverrides(e.target.checked)} /> Has overrides</label>
            </div>
          </div>
          <table className="an-table ad-table">
            <thead><tr><th aria-label="Expand" /><th>Name</th><th>Jobs</th><th>Execution mode</th><th>Role</th><th>Scope and groups</th><th>Created by</th><th>Updated by</th><th aria-label="Actions" /></tr></thead>
            <tbody>
              {shown.map((i) => {
                const name = workerById(i.id).name;
                const isOpen = Boolean(open[i.id]);
                return (
                  <Fragment key={i.id}>
                    <tr className={`ad-row${active(i) ? '' : ' is-inactive'}`}>
                      <td><button type="button" className="ad-twist" aria-expanded={isOpen} aria-label={`${isOpen ? 'Hide' : 'Show'} jobs for ${name}`} onClick={() => setOpen((o) => ({ ...o, [i.id]: !isOpen }))}><Icon name={(isOpen ? 'ChevronDown' : 'ChevronRight') as never} size="sm" color="currentColor" /></button></td>
                      <td><span className="an-who"><WorkerAvatar worker={WORKER_SLUG[i.id]} size={28} motion="none" /><b>{name}</b>{active(i) ? null : <Tag variant="normal">Inactive</Tag>}</span></td>
                      <td>{i.jobs.length} jobs</td>
                      <td>{modeSummary(i)}</td>
                      <td>{i.role}</td>
                      <td><ScopeCell scope={i.scope} groups={i.groups} /></td>
                      <td>{i.createdBy}</td>
                      <td>{i.updatedBy}</td>
                      <td><TextButton variant="secondary" size="mini" type="button" prefixIcon="Edit" onClick={() => navigate(`/standalone/admin/${i.id}`)}>Edit</TextButton></td>
                    </tr>
                    {isOpen ? (
                      <>
                        <tr className="ad-jobs-h"><td /><td colSpan={8}>Jobs</td></tr>
                        {i.jobs.map((j) => (
                          <tr key={j.name} className="ad-job">
                            <td />
                            <td><span className="ad-job-name">{j.name}{j.overridden ? <Tag variant="yellow">Overridden</Tag> : null}</span></td>
                            <td />
                            <td>{j.overridden || j.mode === 'Invoking user' ? j.mode : <span className="ad-inherit" title="Set by the job"><Icon name={'Lock' as never} size="xs" color="currentColor" /> {j.mode}</span>}</td>
                            <td>{j.role ?? i.role}</td>
                            <td><ScopeCell scope={j.scope ?? i.scope} groups={j.groups ?? i.groups} /></td>
                            <td>{j.createdBy}</td>
                            <td>{j.updatedBy}</td>
                            <td />
                          </tr>
                        ))}
                      </>
                    ) : null}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
          {shown.length ? null : <p className="an-note">No digital workers match these filters.</p>}
          <p className="an-note">Inactive Digits are not live yet. Their identity is kept so nothing changes when they go live.</p>
        </div>
      </div>
    </div>
  );
}

/** Edit {Digit}: its role, scope and groups. Apply to the Digit, or to the Digit and every job, so overrides start fresh. */
export function AdminEdit() {
  const navigate = useNavigate();
  const { digitId } = useParams();
  const ids = useIdentities();
  const i = ids.find((x) => x.id === digitId);
  const [role, setRole] = useState(i?.role ?? 'Agent');
  const [scope, setScope] = useState<Scope>(i?.scope ?? 'global');
  const [groups, setGroups] = useState<string[]>(i?.groups ?? []);
  if (!i) return <div className="an-page"><p className="an-note">No such digital worker.</p></div>;
  const name = workerById(i.id).name;
  const readOnly = role === 'Read-only';
  const missing = scope === 'group' && groups.length === 0;
  const apply = (inheritAll: boolean) => { identityStore.update(i.id, { role, scope, groups: scope === 'group' ? groups : [] }, inheritAll); navigate('/standalone/admin'); };
  return (
    <div className="an-page ad-edit">
      <div className="an-title-row">
        <button type="button" className="an-back" aria-label="Back to Admin" onClick={() => navigate('/standalone/admin')}><Icon name={'ArrowLeft' as never} size="sm" color="currentColor" /></button>
        <h1>Edit {name}</h1>
      </div>
      <section className="ad-form" aria-labelledby="ad-access-h">
        <h2 id="ad-access-h">Access</h2>
        <div className="ad-field">
          <span className="ad-label">Role</span>
          <DewSelect className="ad-wide" label="Role" value={role} onChange={setRole} options={ROLES.map((r) => ({ value: r, label: r }))} />
          {readOnly ? <p className="ad-warn">A read-only role would stop {name} from replying or closing tickets. Its jobs need write access.</p> : null}
        </div>
        <div className="ad-field" role="radiogroup" aria-label="Scope">
          <span className="ad-label">Scope</span>
          {(['global', 'group', 'invoked'] as Scope[]).map((s) => (
            <label key={s} className="ad-radio">
              <input type="radio" name="scope" checked={scope === s} onChange={() => setScope(s)} />
              <span><b>{SCOPE_LABEL[s]}</b><small>{SCOPE_LINE[s]}</small></span>
            </label>
          ))}
        </div>
        {scope === 'group' ? (
          <div className="ad-field">
            <span className="ad-label">Groups</span>
            <div className="ad-chips">
              {GROUPS.map((g) => (
                <button key={g} type="button" className={`ad-chip${groups.includes(g) ? ' is-on' : ''}`} aria-pressed={groups.includes(g)} onClick={() => setGroups((gs) => (gs.includes(g) ? gs.filter((x) => x !== g) : [...gs, g]))}>{g}</button>
              ))}
            </div>
            {missing ? <p className="ad-warn">Choose at least one group, or {name} can't see any tickets.</p> : null}
          </div>
        ) : null}
      </section>
      <div className="ad-foot">
        <TextButton variant="primary" type="button" disabled={readOnly || missing} onClick={() => apply(false)}>Apply to worker</TextButton>
        <TextButton variant="secondary" type="button" disabled={readOnly || missing} onClick={() => apply(true)}>Apply to worker and set all jobs to inherit</TextButton>
        <TextButton variant="secondary" type="button" onClick={() => navigate('/standalone/admin')}>Cancel</TextButton>
      </div>
    </div>
  );
}
