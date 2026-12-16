import { useState } from 'react';
import { Icon, IconButton, Modal, SliderPanel, TextButton } from '@freshworks/dew-components';
import { SOURCE_APPS, connectorApps, dispatchStudio, skillApp, useStudio, workerById, type WorkerId } from '../../../lib/studio';
import { Tip } from '../../../components/ui/Tip';
import { AppMark } from '../jobs/AppMark';
import { markName } from '../knowledge/AddSource';
import type { UsedItem } from './model';

/** What the worker already has: the apps its skills use or that are connected, and the knowledge sources it reads. This is the pool a procedure picks from. */
export function usePool(worker: WorkerId) {
  const state = useStudio();
  const connectors = new Set<string>();
  for (const job of workerById(worker).jobs) for (const skill of job.skills) { const used = skillApp(state, skill); if (used) connectors.add(used.app); }
  for (const [app, on] of Object.entries(state.chatConnected)) if (on) connectors.add(app);
  const knowledge = new Set(state.sources[worker].map((source) => source.app));
  return { connectors, knowledge };
}

/**
 * What a procedure works with: its own list, picked from the worker's pool. It is not bound by the job's default access. Something the worker
 * does not have yet can be added here, and doing so connects it to the worker too, so it never exists only inside one procedure.
 */
export function ProcedureUses({ worker, uses, onChange, readOnly = false }: { worker: WorkerId; uses: UsedItem[]; onChange: (next: UsedItem[]) => void; readOnly?: boolean }) {
  const pool = usePool(worker);
  const [picking, setPicking] = useState(false);
  const [asking, setAsking] = useState<{ kind: UsedItem['kind']; app: string } | null>(null);
  const name = workerById(worker).name;
  const has = (kind: UsedItem['kind'], app: string) => uses.some((item) => item.kind === kind && item.app === app);

  const add = (kind: UsedItem['kind'], app: string) => {
    onChange([...uses, { kind, app, by: 'You', at: 'Just now' }]);
    setPicking(false);
  };
  const choose = (kind: UsedItem['kind'], app: string) => {
    const inPool = kind === 'connector' ? pool.connectors.has(app) : pool.knowledge.has(app);
    if (inPool) add(kind, app); else setAsking({ kind, app });
  };
  const connect = () => {
    if (!asking) return;
    if (asking.kind === 'connector') dispatchStudio({ type: 'chat', app: asking.app, on: true });
    else dispatchStudio({ type: 'srcAdd', worker, app: asking.app });
    add(asking.kind, asking.app);
    setAsking(null);
  };

  const connectorOptions = connectorApps().filter((app) => !has('connector', app));
  const knowledgeOptions = SOURCE_APPS.filter((app) => !has('knowledge', app));
  const group = (title: string, kind: UsedItem['kind'], apps: string[], inPool: (app: string) => boolean) => (
    <section className="pu-group" aria-label={title}>
      <h4>{title}</h4>
      <ul>
        {apps.map((app) => (
          <li key={app}>
            <button type="button" className="pu-opt" onClick={() => choose(kind, app)}>
              <AppMark app={kind === 'knowledge' ? markName(app) : app} />
              <b>{kind === 'knowledge' ? markName(app) : app}</b>
              <small>{inPool(app) ? `On ${name}` : `Not connected to ${name}`}</small>
              <Icon name="Plus" size="sm" color="currentColor" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );

  return (
    <section className="pu" aria-labelledby="pu-h">
      <h2 id="pu-h">Uses<Tip label="What this skill works with. It has its own list, picked from what the worker has. It is not limited to the job's default access."><span className="pu-info" tabIndex={0} aria-label="About this list"><Icon name="CircleInfo" size="sm" color="currentColor" /></span></Tip></h2>
      <ul className="pu-chips">
        {uses.map((item) => (
          <li key={`${item.kind}:${item.app}`}>
            <Tip label={`${item.kind === 'knowledge' ? 'Knowledge' : 'Connector'} added by ${item.by}, ${item.at}`}>
              <span className="pu-chip"><AppMark app={item.kind === 'knowledge' ? markName(item.app) : item.app} />{item.kind === 'knowledge' ? markName(item.app) : item.app}</span>
            </Tip>
            {readOnly ? null : <IconButton iconName="CrossLarge" size="mini" type="button" aria-label={`Remove ${item.app} from this skill`} onClick={() => onChange(uses.filter((other) => other !== item))} />}
          </li>
        ))}
        {uses.length === 0 ? <li className="pu-none">Nothing yet. It works from what you write.</li> : null}
        {readOnly ? null : <li><TextButton variant="secondary" size="mini" type="button" prefixIcon="Plus" onClick={() => setPicking(true)}>Add</TextButton></li>}
      </ul>

      {picking ? (
        <SliderPanel open onOpenChange={(next) => { if (!next) setPicking(false); }}>
          <SliderPanel.Content size="lg" placement="right" portalTarget={document.body} onClose={() => setPicking(false)} aria-label="Add to this skill">
            <SliderPanel.Content.Heading customHeader={<div className="pu-head"><h3>What does this skill use?</h3><p>Pick a connector or a knowledge source. If {name} doesn’t have it yet, you can connect it here.</p></div>} />
            <SliderPanel.Content.Body className="pu-body">
              {group('Connectors', 'connector', connectorOptions, (app) => pool.connectors.has(app))}
              {group('Knowledge', 'knowledge', knowledgeOptions, (app) => pool.knowledge.has(app))}
            </SliderPanel.Content.Body>
            <SliderPanel.Content.Footer><TextButton variant="primary" type="button" onClick={() => setPicking(false)}>Done</TextButton></SliderPanel.Content.Footer>
          </SliderPanel.Content>
        </SliderPanel>
      ) : null}

      <Modal open={asking !== null} onOpenChange={(next) => { if (!next) setAsking(null); }}>
        <Modal.Content size="sm">
          {asking ? (
            <>
              <Modal.Header title={`Connect ${asking.kind === 'knowledge' ? markName(asking.app) : asking.app} to ${name}?`} />
              <Modal.Body><p>{name} doesn’t have this yet. Connecting it makes it available to {name}, and it will show on its {asking.kind === 'knowledge' ? 'Knowledge' : 'Connectors'} page with this skill listed as using it.</p></Modal.Body>
              <Modal.Footer>
                <TextButton variant="secondary" type="button" onClick={() => setAsking(null)}>Cancel</TextButton>
                <TextButton variant="primary" type="button" onClick={connect}>Connect and use</TextButton>
              </Modal.Footer>
            </>
          ) : null}
        </Modal.Content>
      </Modal>
    </section>
  );
}
