import { useEffect, useRef, useState, type ReactNode } from 'react';
import { StatusTag } from '../../../components/ui/StatusTag';
import { Card, Checkbox, Search, SliderPanel, TextButton, Toggle } from '@freshworks/dew-components';
import { setConnectorForWorker } from './workerConnector';
import {
  connectorItems, dispatchStudio, WORKFLOWS_APP, workflowViewPath, itemNoun, jobsUsingTool, selectedIds, selectedItems, useStudio, workerById, workerHasConnector,
  type ConnectorItem, type Need, type WorkerId,
} from '../../../lib/studio';
import { AppMark } from '../jobs/AppMark';
import { AppliesSelect, jobsPill } from '../jobs/AppliesTo';
import { Tip } from '../../../components/ui/Tip';
import { marketplaceInfo } from '../../../lib/studio/marketplace';
import { scopeOf, setScope, useJobScope } from '../jobs/jobGrants';
import { PRESENTATION_BODY, PRESENTATION_TITLE } from '../../../components/ConnectPresentation';

/*
  A connector's sheet: what this worker may use inside it, and which skills use it. Freshservice workflows, the other
  Freshservice connectors and every app you connect all open this same sheet; only the list differs.

  First tab: the worker's own list (a count, search and "Modify"). "Modify" turns the sheet into a checklist of everything
  the connector can do, with this worker's picks ticked; "Update" there commits the ticks and goes back. Second tab: the
  skills that call this connector, each with a View that opens the skill. Jobs and skills are not changed from here.
*/

/** How long the simulated connect takes before the same sheet shows the connected state. */
const CONNECT_BEAT_MS = 700;

const nm = (app: string) => app.replace(/^Freshservice (?!AI$|workflows$)(.+)$/, 'Freshservice · $1');

const matches = (item: ConnectorItem, query: string) => {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const hay = `${item.name} ${item.does}`.toLowerCase();
  return terms.every((term) => hay.includes(term));
};

/**
 * One row, drawn as a Dew outlined Card. A tool opens nothing of its own, so its row is plain and does not react to the pointer.
 * A Freshservice workflow can be opened, so its row has a View that opens it in a new tab, and the row reacts like any other card that opens.
 */
function Row({ item, check, onView, scope }: { item: ConnectorItem; check?: { on: boolean; onChange: () => void }; onView?: (item: ConnectorItem) => void; /** Which jobs use this tool: all by default. */ scope?: ReactNode }) {
  return (
    <Card as="li" variant="outlined" padding="md" className={`cs-row${onView ? '' : ' dew-static'}`}>
      {check ? <Checkbox checked={check.on} onChange={check.onChange} aria-label={item.name} /> : null}
      <span className="cs-row-text">
        <b>{item.name}</b>
        <small>{item.does}</small>
      </span>
      {scope}
      {onView ? <TextButton variant="secondary" size="mini" type="button" suffixIcon="ArrowSlantUp" aria-label={`View ${item.name} in a new tab`} onClick={() => onView(item)}>View</TextButton> : null}
    </Card>
  );
}

/** The worker's jobs this tool does not apply to. */
const unavailableFor = (worker: WorkerId, app: string, item: ConnectorItem) => {
  const eligible = jobsUsingTool(worker, app, item);
  return workerById(worker).jobs.filter((job) => !job.addon && !eligible.includes(job.name)).map((job) => job.name);
};
/** What a tool is scoped to, without any job it no longer applies to. */
const scopeFor = (worker: WorkerId, app: string, item: ConnectorItem): 'all' | string[] => {
  const scope = scopeOf(worker, 'tool', `${app}:${item.id}`);
  if (scope === 'all' || scope.length === 0) return scope;
  const gone = unavailableFor(worker, app, item);
  const kept = scope.filter((job) => !gone.includes(job));
  return kept.length ? kept : 'all';
};

/** The read-only pill: how many of the worker's jobs this tool is used by. */
const pillFor = (worker: WorkerId, app: string, item: ConnectorItem) => {
  const jobs = workerById(worker).jobs.filter((job) => !job.addon).map((job) => job.name);
  const gone = unavailableFor(worker, app, item);
  const scope = scopeFor(worker, app, item);
  const used = scope === 'all' ? jobs.filter((job) => !gone.includes(job)) : scope;
  return jobsPill(used.length, jobs.length);
};

/** Up to three names, then how many more. */
const some = (names: string[]) => (names.length > 3 ? `${names.slice(0, 3).join(', ')} and ${names.length - 3} more` : names.join(', '));
/** The full answer for a tool's jobs, for the hover on the read-only chip: two short lines at most. */
const jobsText = (worker: WorkerId, app: string, item: ConnectorItem) => {
  const gone = unavailableFor(worker, app, item);
  const scope = scopeFor(worker, app, item);
  const applicable = workerById(worker).jobs.filter((job) => !job.addon && !gone.includes(job.name)).map((job) => job.name);
  const used = scope === 'all' ? applicable : scope;
  return <span className="cs-tip"><span>{used.length ? `Used by ${some(used)}` : 'Not used by any job'}</span>{gone.length ? <span>{`Not applicable to ${some(gone)}`}</span> : null}</span>;
};

/** Connectors whose tools come as they are: a worker gets all of them, and there is nothing to modify. */
const FIXED_TOOLS = ['Freshservice', 'Freshservice AI', 'Torii'];

export function ConnectorSheet({ app, need, worker, connected, onClose, onNote, onConnect, onRemove }: {
  app: string;
  need: Need | null;
  worker?: WorkerId;
  connected: boolean;
  onClose: () => void;
  onNote: (text: string) => void;
  onConnect: (app: string) => void;
  /** Where the sheet is opened from one job's list: takes the app off that job. It does not disconnect the app. */
  onRemove?: () => void;
}) {
  const state = useStudio();
  const noun = itemNoun(app);
  const all = connectorItems(app);
  const [adding, setAdding] = useState(false);
  const [query, setQuery] = useState('');
  const [draft, setDraft] = useState<string[]>([]);
  // Job choices made while modifying; they are kept only when the changes are saved.
  const [scopeDraft, setScopeDraft] = useState<Record<string, 'all' | string[]>>({});
  const [connecting, setConnecting] = useState(false);
  // A connector that was not connected when the sheet opened slides its tools and skills in once it is: no second tap on the card.
  const openedUnconnected = useRef(!connected);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const connectNow = () => {
    setConnecting(true);
    timer.current = window.setTimeout(() => { onConnect(app); setConnecting(false); }, CONNECT_BEAT_MS);
  };

  // Connected for the Studio, but switched off for this worker: the sheet offers the switch and nothing else.
  const switchable = Boolean(worker) && connected && !need?.included;
  const off = switchable && !workerHasConnector(state, worker!, app);
  const chosen = worker ? selectedItems(state, worker, app) : [];
  // The Studio view shows everything the connector can do, the same number its card shows; a worker's view shows what that worker chose.
  const count = worker ? chosen.length : all.length;

  useJobScope();

  // Only a Freshservice workflow has a page to open, in the list and while modifying it.
  const view = app === WORKFLOWS_APP ? (item: ConnectorItem) => window.open(workflowViewPath(item.id), '_blank', 'noopener,noreferrer') : undefined;
  const startEditing = () => { setDraft(selectedIds(state, worker!, app)); setScopeDraft({}); setQuery(''); setAdding(true); };
  const commit = () => {
    dispatchStudio({ type: 'picks', worker: worker!, app, ids: all.filter((item) => draft.includes(item.id)).map((item) => item.id) });
    for (const [id, next] of Object.entries(scopeDraft)) setScope(worker!, 'tool', `${app}:${id}`, next);
    onNote(`${workerById(worker!).name}'s ${noun.many} updated.`);
    setAdding(false);
    setQuery('');
  };

  const shown = (adding || !worker ? all : chosen).filter((item) => matches(item, query));

  return (
    <SliderPanel open onOpenChange={(open) => { if (!open) onClose(); }}>
      <SliderPanel.Content size="lg" placement="right" portalTarget={document.body} onClose={onClose} aria-label={`${nm(app)} connector`}>
        <SliderPanel.Content.Heading
          customHeader={adding ? (
            <div className="tl-sheet-head">
              <h3>Modify {noun.many}</h3>
              <p>Tick what {workerById(worker!).name} may use in {nm(app)}, untick what it should not.</p>
            </div>
          ) : !connected ? (
            <div className="tl-sheet-head"><div className="tl-sheet-head-row"><AppMark app={app} /><h3>{nm(app)}</h3></div></div>
          ) : (
            <div className="tl-sheet-head">
              <div className="tl-sheet-head-row">
                <AppMark app={app} />
                <h3>{nm(app)}</h3>
                <StatusTag variant="green">Connected</StatusTag>
                {switchable ? (
                  <span className="cs-switch">
                    <span className="cs-switch-state" aria-hidden="true">{off ? 'Off' : 'On'}</span>
                    <Toggle checked={!off} aria-label={`${off ? 'Turn on' : 'Turn off'} ${nm(app)} for ${workerById(worker!).name}`} onChange={(next) => setConnectorForWorker(worker!, app, next)} />
                  </span>
                ) : null}
              </div>
              <p className="cs-about">
                {need?.included ? 'Included with Freshservice. Nothing to connect.' : `${marketplaceInfo(app).line} Connected once for every worker.${worker ? (off ? ` Turn it on for ${workerById(worker).name} to use it there.` : ` It is on for ${workerById(worker).name}.`) : ' Each worker chooses its own list.'}`}
              </p>
            </div>
          )}
        />
        <SliderPanel.Content.Body className={`tl-sheet-body cs-body${connected && openedUnconnected.current ? ' is-arriving' : ''}`}>
          {!connected ? (
            <div className="cs-connect">
              <p className="cs-present" role="status">
                <b>{PRESENTATION_TITLE}</b>
                <span>{PRESENTATION_BODY}</span>
              </p>
            </div>
          ) : (
            <>
              {off ? <p className="cs-off" role="status">Turn it on to choose its {noun.many}.</p> : null}
              {off ? null : <section className="cs-pane" aria-label={noun.Many}>
                  <div className="cs-bar">
                    <b className="cs-count">{adding ? draft.length : count} {adding || worker ? 'selected' : 'available'}</b>
                    <Search className="cs-search" aria-label={`Search ${noun.many}`} placeholder="Search" value={query} onValueChange={setQuery} />
                    {!adding && worker && !FIXED_TOOLS.includes(app) ? <TextButton variant="secondary" type="button" prefixIcon="Edit" onClick={startEditing}>Modify</TextButton> : null}
                  </div>
                  {!adding && !worker ? <p className="tl-note cs-hint">Everything {nm(app)} can do. Each worker chooses which of these it uses, on its own Connectors page.</p> : null}
                  {shown.length ? (
                    <ul className="cs-list">
                      {shown.map((item) => (
                        <Row
                          key={item.id}
                          item={item}
                          onView={view}
                          scope={worker && connected && jobsUsingTool(worker, app, item).length ? (adding ? (draft.includes(item.id) ? <span className="cs-scope"><AppliesSelect allowNone worker={worker} label={`${item.name} applies to`} unavailable={unavailableFor(worker, app, item)} value={scopeDraft[item.id] ?? scopeFor(worker, app, item)} onChange={(next) => {
                            // Choosing no jobs is the same as not using the tool: it is unticked, never kept as "No jobs".
                            if (Array.isArray(next) && next.length === 0) {
                              setDraft((now) => now.filter((id) => id !== item.id));
                              setScopeDraft((now) => { const { [item.id]: _gone, ...rest } = now; return rest; });
                              return;
                            }
                            setScopeDraft((now) => ({ ...now, [item.id]: next }));
                          }} /></span> : undefined) : <Tip label={jobsText(worker, app, item)}><span className="cs-jobs">{pillFor(worker, app, item)}</span></Tip>) : undefined}
                          check={adding ? { on: draft.includes(item.id), onChange: () => setDraft((now) => (now.includes(item.id) ? now.filter((id) => id !== item.id) : [...now, item.id])) } : undefined}
                        />
                      ))}
                    </ul>
                  ) : (
                    <p className="tl-note">{query.trim() ? `No ${noun.many} match “${query.trim()}”.` : `No ${noun.many} yet${worker ? ` for ${workerById(worker).name}` : ''}. Modify to choose some.`}</p>
                  )}
              </section>}
            </>
          )}
        </SliderPanel.Content.Body>
        <SliderPanel.Content.Footer className="tl-sheet-foot">
          {!connected ? (
            <TextButton variant="primary" type="button" disabled={connecting} onClick={connectNow}>{connecting ? 'Connecting…' : 'Connect'}</TextButton>
          ) : adding ? (
            <>
              <TextButton variant="secondary" type="button" onClick={() => { setAdding(false); setQuery(''); }}>Cancel</TextButton>
              <TextButton variant="primary" type="button" onClick={commit}>Save changes</TextButton>
            </>
          ) : (
            <>
              {onRemove ? <span className="tl-foot-start"><TextButton variant="secondary" type="button" onClick={onRemove}>Remove from this job</TextButton></span> : null}
              <TextButton variant="primary" type="button" onClick={onClose}>Done</TextButton>
            </>
          )}
        </SliderPanel.Content.Footer>
      </SliderPanel.Content>
    </SliderPanel>
  );
}
