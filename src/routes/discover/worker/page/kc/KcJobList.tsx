import { useState } from 'react';
import { TextButton } from '@freshworks/dew-components';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/StateViews';
import { GROUPS, SKILLS, type SkillId } from './jobGroups';
import { KcSkillSheet } from './KcSkillSheet';
import { useKc } from './useKc';
import './kc-jobs.css';

/** The jobs as four groups you open and close. A skill opens its own side panel. */
export function KcJobList() {
  const { kc } = useKc();
  const [open, setOpen] = useState<Set<string>>(() => new Set([GROUPS[0]!.id]));
  const [skillId, setSkillId] = useState<SkillId | null>(null);
  const allOpen = open.size === GROUPS.length;
  const toggle = (id: string) => setOpen((current) => {
    const next = new Set(current);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });

  if (kc.jobs.length === 0) return <EmptyState title="No jobs yet" body="Jobs show here once Knowledge Curator is set up." />;

  return (
    <div className="kj">
      <div className="kj-bar">
        <TextButton variant="link" size="default" type="button" onClick={() => setOpen(allOpen ? new Set() : new Set(GROUPS.map((group) => group.id)))}>
          {allOpen ? 'Collapse all' : 'Expand all'}
        </TextButton>
      </div>
      {GROUPS.map((group, index) => {
        const isOpen = open.has(group.id);
        return (
          <section className={`kj-group${isOpen ? ' is-open' : ''}`} key={group.id}>
            <button type="button" className="kj-gh" aria-expanded={isOpen} aria-controls={`kj-${group.id}`} onClick={() => toggle(group.id)}>
              <span className="kj-num" aria-hidden="true">{index + 1}</span>
              <span className="kj-gt"><b>{group.name}</b><span>{group.lead}</span></span>
              <span className="kj-gc">{group.skills.length} {group.skills.length === 1 ? 'skill' : 'skills'}</span>
              <i className="kj-chev" aria-hidden="true" />
            </button>
            {isOpen ? (
              <ul className="kj-skills" id={`kj-${group.id}`}>
                {group.skills.map((id, position) => {
                  const skill = SKILLS[id];
                  const job = kc.jobs.find((item) => item.id === skill.jobId);
                  return (
                    <li key={id}>
                      <button type="button" className="kj-skill" aria-label={`${skill.name}. Open details`} onClick={() => setSkillId(id)}>
                        <span className="kj-n" aria-hidden="true">{position + 1}</span>
                        <span className="kj-st"><b>{skill.name}</b><small>{skill.short}</small></span>
                        <span className="kj-mode"><Badge tone="info">Suggest only</Badge></span>
                        <span className="kj-m">{job ? <><b>{job.output}</b>Last run {job.lastRun}</> : <><b>Not run yet</b>Starts when live</>}</span>
                        <span className="kj-tool">{skill.tool}</span>
                        <i className="kj-arrow" aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </section>
        );
      })}
      {skillId ? <KcSkillSheet skillId={skillId} onClose={() => setSkillId(null)} /> : null}
    </div>
  );
}
