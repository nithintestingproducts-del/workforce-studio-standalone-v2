import { useLayoutEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Icon, TextButton, Toggle } from '@freshworks/dew-components';
import { workerById, workerPath } from '../../../../lib/studio';
import { EndIcon } from '../../jobs/SkillIcon';
import { FootPart } from '../../jobs/JobsList';
import { MC_JOBS } from './mcJobsData';
import { skillIconUrl } from './mcAssets';
import './mc.css';
import { TruncText } from '../../../../components/ui/TruncText';

/**
 * Freshworker's Jobs, brought in as the designer built them (my-digit prototype): three jobs, not a sequence, each a card with
 * its skills as chips; open one to see every skill with its switch and, where there is one, its Configure. The words, order and
 * layout are theirs. Where it differs from the rest of the product: the switches here are only remembered in this browser, they do
 * not feed the capability list the Studio keeps for Freshworker.
 */
const KEY = 'mcj-off-v1';
const load = (): Record<string, boolean> => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };

/** The Jobs route for Freshworker: the list, or one job when the address carries its number. */
export function McJobs({ jobNumber }: { jobNumber?: string }) {
  const n = jobNumber ? Number(jobNumber) - 1 : null;
  return n === null ? <McJobList /> : <McJobPage index={n} />;
}

/**
 * The footer of a job card, on one line: the skill count, then as many skill names as fit, then "+N more" for the rest. It measures
 * itself, so a wider card shows more names and a narrower one shows fewer.
 */
function JobFoot({ skills }: { skills: string[] }) {
  const box = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(skills.length);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    const fit = () => {
      const parts = [...el.querySelectorAll<HTMLElement>('[data-m]')];
      const room = el.clientWidth;
      const count = parts.find((p) => p.dataset.m === 'count')?.offsetWidth ?? 0;
      // Each part after the first also carries the pipe in front of it and the gap around it.
      const GAP = 18;
      const more = (parts.find((p) => p.dataset.m === 'more')?.offsetWidth ?? 0) + GAP;
      const names = parts.filter((p) => p.dataset.m === 'name').map((p) => p.offsetWidth + GAP);
      let used = count;
      let k = 0;
      for (let i = 0; i < names.length; i += 1) {
        const next = used + names[i]!;
        const last = i === names.length - 1;
        if (next + (last ? 0 : more) > room) break;
        used = next;
        k = i + 1;
      }
      setShown(Math.max(1, k));
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    return () => watch.disconnect();
  }, [skills]);
  const rest = skills.length - shown;
  return (
    <span className="jb-row-left mcj-names" ref={box}>
      <span className="mcj-measure" aria-hidden="true">
        <span data-m="count"><FootPart label={`${skills.length} skills`}><span className="jb-fchip"><Icon name="Multiple" size="sm" /></span></FootPart></span>
        {skills.map((name) => <span key={name} data-m="name"><FootPart label={name}>{null}</FootPart></span>)}
        <span data-m="more"><FootPart label="+99 more">{null}</FootPart></span>
      </span>
      <FootPart label={`${skills.length} skills`}><span className="jb-fchip" aria-hidden="true"><Icon name="Multiple" size="sm" /></span></FootPart>
      {skills.slice(0, shown).map((name) => <FootPart key={name} label={name}>{null}</FootPart>)}
      {rest > 0 ? <FootPart label={`+${rest} more`}>{null}</FootPart> : null}
    </span>
  );
}

function McJobList() {
  return (
    <div className="jb-page">
      {/* Same frame as every worker's Jobs page: what starts it, then its jobs. It only helps inside a ticket, so there is no end marker. */}
      <div className="jb-pool3 is-stack">
      <div className="jb-pool3-end">
        <EndIcon end="start" />
        <div className="jb-marker is-start">
          <small>Starts when</small>
          <b title={workerById('mc').trigger.detail}>{workerById('mc').trigger.title}</b>
        </div>
      </div>
      <ul className="jb-pool3-grid" aria-label="Jobs">
        {MC_JOBS.map((job, i) => (
          <li key={job.n} className="jb-job-plain">
            <Link to={`${workerPath('mc', 'jobs')}/${i + 1}`} className="jb-row">
              <span className="jb-row-top">
                <span className="jb-row-title">
                  <span className="jb-row-name"><b>{job.n}</b></span>
                  <span className="jb-short">{job.d}</span>
                </span>
                <span className="jb-chevron" aria-hidden="true"><Icon name="ChevronRight" size="sm" /></span>
              </span>
              <span className="jb-row-foot">
                <JobFoot skills={job.s.map((skill) => skill.n)} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      </div>
    </div>
  );
}

function McJobPage({ index }: { index: number }) {
  const job = MC_JOBS[index];
  const navigate = useNavigate();
  const [off, setOff] = useState(load);
  if (!job) return <p className="jb-foot">That job does not exist. <Link to={workerPath('mc', 'jobs')}>Back to Jobs</Link></p>;
  const flip = (name: string, on: boolean) => {
    const next = { ...off, [name]: !on };
    setOff(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* the switch still works without it */ }
  };
  return (
    <div className="mcj">
      <header className="mcj-head">
        <span className="mcj-num" aria-hidden="true">{index + 1}</span>
        <div><h1>{job.n}</h1><p>{job.d}</p></div>
      </header>
      <div className="mcj-count">
        {`${job.s.length} skills`}
        <span className="mcj-mark" aria-hidden="true">
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M6 1.5v9M2.1 3.75l7.8 4.5M9.9 3.75l-7.8 4.5" stroke="currentColor" strokeWidth="1" strokeLinecap="round" /></svg>
        </span>
      </div>
      <ul className="mcj-list">
        {job.s.map((skill) => (
          <li key={skill.n} className={`mcj-skill${skill.h ? ' is-hl' : ''}`}>
            <span className="mcj-ico" aria-hidden="true"><img src={skillIconUrl(skill.i)} alt="" /></span>
            <span className="mcj-text">
              <b>{skill.n}</b>
              <small><TruncText className="mcj-d" text={skill.d} /><a href="#" onClick={(event) => event.preventDefault()}>Learn more</a></small>
            </span>
            <span className="mcj-act">
              {skill.c ? (
                <TextButton
                  variant="secondary"
                  size="mini"
                  type="button"
                  prefixIcon="SettingsGear"
                  aria-label={`Configure ${skill.n}`}
                  onClick={skill.c === 'ts' ? () => navigate('/discover/agents/my-concierge/jobs/1/skills/ticket-summariser/configure') : undefined}
                >
                  Configure
                </TextButton>
              ) : null}
              {skill.h ? null : <Toggle checked={!off[skill.n]} aria-label={skill.n} onChange={(on: boolean) => flip(skill.n, on)} />}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
