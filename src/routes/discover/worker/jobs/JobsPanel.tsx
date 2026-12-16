import { useEffect, useState } from 'react';
import { SliderPanel, TextButton } from '@freshworks/dew-components';
import { Badge, type Tone } from '@/components/ui/Badge';
import { Tabs } from '@/components/ui/Tabs';
import { jobOf, kindOf, KIND_TEXT, parseId, skillOf, TOOLS, type ToolId, type WorkerKey } from './catalog';
import { issueOf } from './derive';
import { SkillActivity, SkillOverview, SkillPerformance } from './SkillTabs';
import { ToolView } from './ToolView';
import { useJobsState, type Cfg, type JobsState } from './store';
import './jobs.css';

export type PanelTarget = { type: 'skill'; id: string } | { type: 'tool'; tool: ToolId };
const TABS = [{ id: 'ov', label: 'Overview' }, { id: 'pf', label: 'Performance' }, { id: 'ac', label: 'Activity' }];
const KIND_TONE: Record<string, Tone> = { read: 'info', decide: 'neutral', act: 'warning' };

type Props = {
  worker: WorkerKey;
  target: PanelTarget;
  onTarget: (target: PanelTarget) => void;
  onClose: () => void;
  commit: (next: JobsState, text: string) => void;
};

/** The one side panel: a skill, or a tool. Skill changes are held until Save. */
export function JobsPanel({ worker, target, onTarget, onClose, commit }: Props) {
  const state = useJobsState();
  const id = target.type === 'skill' ? target.id : null;
  const skill = id ? skillOf(id) : null;
  const saved = id ? state.cfg[id] : undefined;
  const [tab, setTab] = useState('ov');
  const [draft, setDraft] = useState<Cfg | undefined>(saved);

  useEffect(() => {
    setTab('ov');
    setDraft(id ? getSaved(id) : undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  function getSaved(skillKey: string) { return state.cfg[skillKey]; }

  const dirty = Boolean(draft && saved && JSON.stringify(draft) !== JSON.stringify(saved));
  const issue = id ? issueOf(state, id) : null;
  const p = id ? parseId(id) : null;
  const job = id ? jobOf(id) : null;
  const kind = skill ? kindOf(skill) : null;

  const save = () => {
    if (!id || !draft) return;
    commit({ ...state, cfg: { ...state.cfg, [id]: draft } }, 'Saved.');
    onClose();
  };

  return (
    <SliderPanel open onOpenChange={(next) => { if (!next) onClose(); }}>
      <SliderPanel.Content size="lg" placement="right" portalTarget={document.body} onClose={onClose} aria-label={skill ? `${skill.name} details` : 'Connector details'}>
        {target.type === 'tool' ? (
          <ToolView tool={target.tool} worker={worker} state={state} commit={commit} onClose={onClose} onSkill={(skillKey) => onTarget({ type: 'skill', id: skillKey })} />
        ) : skill && job && p && kind ? (
          <>
            <SliderPanel.Content.Heading
              customHeader={
                <div className="kjs-head">
                  <p className="kjs-trail">{job.name} › Skill {p.skill + 1} of {job.skills.length}</p>
                  <h3 className="kjs-title">{skill.name}<Badge tone={KIND_TONE[kind]}>{KIND_TEXT[kind][0]}</Badge>{issue ? <Badge tone={issue.kind === 'bad' ? 'danger' : 'warning'}>{issue.text}</Badge> : null}</h3>
                  <p className="kjs-lead">{skill.short}</p>
                  <Tabs items={TABS} value={tab} onChange={setTab} label="Skill sections" />
                </div>
              }
            />
            <SliderPanel.Content.Body className="kjs-body">
              {tab === 'ov' ? <SkillOverview id={id!} state={state} draft={draft} onDraft={setDraft} commit={commit} onTool={(tool) => onTarget({ type: 'tool', tool })} /> : null}
              {tab === 'pf' ? <SkillPerformance id={id!} state={state} /> : null}
              {tab === 'ac' ? <SkillActivity id={id!} state={state} /> : null}
            </SliderPanel.Content.Body>
            <SliderPanel.Content.Footer className="kjs-foot">
              <TextButton variant="secondary" type="button" onClick={onClose}>{dirty ? 'Cancel' : 'Done'}</TextButton>
              {draft ? <TextButton variant="primary" type="button" disabled={!dirty} onClick={save}>Save</TextButton> : null}
            </SliderPanel.Content.Footer>
          </>
        ) : null}
      </SliderPanel.Content>
    </SliderPanel>
  );
}

export { TOOLS };
