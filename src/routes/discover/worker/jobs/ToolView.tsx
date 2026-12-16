import { SliderPanel, TextButton } from '@freshworks/dew-components';
import { allIds, jobOf, skillOf, TOOLS, WORKERS, type ToolId, type WorkerKey } from './catalog';
import { toolsOf } from './derive';
import { ToolMark } from './ToolMark';
import type { JobsState } from './store';

type Props = {
  tool: ToolId; worker: WorkerKey; state: JobsState;
  commit: (next: JobsState, text: string) => void; onClose: () => void; onSkill: (id: string) => void;
};

/** A tool is connected once for the whole company. This shows who uses it. */
export function ToolView({ tool, worker, state, commit, onClose, onSkill }: Props) {
  const t = TOOLS[tool];
  const connected = state.conn[tool];
  const mine = allIds(worker).filter((id) => !skillOf(id).locked && toolsOf(state, id).includes(tool));
  const other: WorkerKey = worker === 'tr' ? 'cc' : 'tr';
  const theirs = allIds(other).filter((id) => !skillOf(id).locked && toolsOf(state, id).includes(tool));
  const failing = mine.find((id) => state.fail[id]?.tool === tool);

  return (
    <>
      <SliderPanel.Content.Heading
        customHeader={
          <div className="kjs-head">
            <p className="kjs-trail">Connector · connected once for your whole company</p>
            <h3 className="kjs-title"><ToolMark tool={tool} off={!connected} />{t.name}</h3>
            <p className="kjs-lead">{connected ? 'Connected as it-admin@acme.com' : 'Not connected'}</p>
          </div>
        }
      />
      <SliderPanel.Content.Body className="kjs-body">
        {!connected ? (
          <div className="jp-alert is-warn">
            <b>Connect once, use everywhere</b>
            <span>Every worker that needs {t.name} starts using it.</span>
            <TextButton variant="primary" size="default" type="button" onClick={() => commit({ ...state, conn: { ...state.conn, [tool]: true } }, `${t.name} connected.`)}>Connect {t.name}</TextButton>
          </div>
        ) : null}
        {failing ? (
          <div className="jp-alert is-bad">
            <b>Missing permission</b>
            <span>{state.fail[failing]!.msg}</span>
            <TextButton variant="primary" size="default" type="button" onClick={() => { const { [failing]: _gone, ...rest } = state.fail; commit({ ...state, fail: rest }, `${t.name} permission granted.`); }}>Grant the permission</TextButton>
          </div>
        ) : null}
        <section className="kjs-sec">
          <h4>Used by {WORKERS[worker].name}</h4>
          {mine.length ? (
            <ul className="jp-used">{mine.map((id) => <li key={id}><button type="button" onClick={() => onSkill(id)}>{skillOf(id).name}<small>{jobOf(id).name}</small></button></li>)}</ul>
          ) : <p className="kjs-empty">No skill uses it yet.</p>}
        </section>
        {theirs.length ? (
          <section className="kjs-sec"><h4>Also used by {WORKERS[other].name}</h4><p className="kjs-note">{theirs.length} {theirs.length === 1 ? 'skill' : 'skills'}</p></section>
        ) : null}
      </SliderPanel.Content.Body>
      <SliderPanel.Content.Footer className="kjs-foot"><TextButton variant="secondary" type="button" onClick={onClose}>Done</TextButton></SliderPanel.Content.Footer>
    </>
  );
}
