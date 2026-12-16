import { useEffect, useState } from 'react';
import { SliderPanel, TextButton } from '@freshworks/dew-components';
import { Badge } from '@/components/ui/Badge';
import { Tabs } from '@/components/ui/Tabs';
import type { KcCfg } from '../state';
import { GROUPS, KIND_TEXT, SKILLS, type SkillId } from './jobGroups';
import { SkillActivity, SkillOverview, SkillPerformance } from './KcSkillTabs';
import { useKc } from './useKc';
import './kc-jobs.css';

const TABS = [{ id: 'ov', label: 'Overview' }, { id: 'pf', label: 'Performance' }, { id: 'ac', label: 'Activity' }];

/** One skill's side panel: Overview, Performance, Activity. Changes are held until you save. */
export function KcSkillSheet({ skillId, onClose }: { skillId: SkillId | null; onClose: () => void }) {
  const { state, withUndo } = useKc();
  const [tab, setTab] = useState('ov');
  const [draft, setDraft] = useState<KcCfg>(state.kcCfg);
  const skill = skillId ? SKILLS[skillId] : null;

  // A new skill starts on Overview with the saved settings.
  useEffect(() => {
    if (!skillId) return;
    setTab('ov');
    setDraft(state.kcCfg);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skillId]);

  const dirty = JSON.stringify(draft) !== JSON.stringify(state.kcCfg);
  const group = skill ? GROUPS.find((item) => item.skills.includes(skill.id)) : undefined;
  const save = () => {
    withUndo({ type: 'kc-cfg', cfg: draft });
    onClose();
  };

  return (
    <SliderPanel open={Boolean(skill)} onOpenChange={(next) => { if (!next) onClose(); }}>
      <SliderPanel.Content size="lg" placement="right" portalTarget={document.body} onClose={onClose} aria-label={skill ? `${skill.name} details` : 'Skill details'}>
        {skill && group ? (
          <>
            <SliderPanel.Content.Heading
              customHeader={
                <div className="kjs-head">
                  <p className="kjs-trail">{group.name} › Skill {group.skills.indexOf(skill.id) + 1} of {group.skills.length}</p>
                  <h3 className="kjs-title">{skill.name}<Badge tone="info">{KIND_TEXT[skill.kind][0]}</Badge></h3>
                  <p className="kjs-lead">{skill.short}</p>
                  <Tabs items={TABS} value={tab} onChange={setTab} label="Skill sections" />
                </div>
              }
            />
            <SliderPanel.Content.Body className="kjs-body">
              {tab === 'ov' ? <SkillOverview skill={skill} draft={draft} onChange={setDraft} /> : null}
              {tab === 'pf' ? <SkillPerformance skill={skill} /> : null}
              {tab === 'ac' ? <SkillActivity skill={skill} /> : null}
            </SliderPanel.Content.Body>
            <SliderPanel.Content.Footer className="kjs-foot">
              <TextButton variant="secondary" type="button" onClick={onClose}>{dirty ? 'Cancel' : 'Done'}</TextButton>
              {skill.settings.length ? <TextButton variant="primary" type="button" disabled={!dirty} onClick={save}>Save</TextButton> : null}
            </SliderPanel.Content.Footer>
          </>
        ) : null}
      </SliderPanel.Content>
    </SliderPanel>
  );
}
