import {
  COHORT_LABEL, DECISIONS, TIMELINE_LABEL, decisionLabel, resetAdoption, setAdoptOn, setCohort, setDecision, setHero, setTimeline, useAdoption,
  type Cohort, type Hero, type Timeline,
} from '../../../lib/studio/adoption';
import '../adopt/adopt.css';

/** One row of radio buttons on the demo card. */
function Opts<T extends string | boolean>({ id, label, options, value, onPick, stack = false }: { id: string; label: string; options: readonly (readonly [T, string])[]; value: T; onPick: (next: T) => void; stack?: boolean }) {
  return (
    <>
      <p className="dsc-state-label" id={id}>{label}</p>
      <div role="radiogroup" aria-labelledby={id} className={`dsc-state-opts${stack ? ' is-stack' : ''}`}>
        {options.map(([v, text]) => (
          <button key={String(v)} type="button" role="radio" aria-checked={value === v} className={value === v ? 'is-on' : ''} onClick={() => onPick(v)}>{text}</button>
        ))}
      </div>
    </>
  );
}

/**
 * DW Opt-in / Opt-out on the demo card. Off, Studio is as it always was. On, pick who the account is, where it is in time and what the admin
 * chose; the landing, the locks and AI preferences follow. The hero variant switches the landing's crew between a row (V1) and a deck (V2).
 */
export function AdoptionControls() {
  const a = useAdoption();
  return (
    <>
      <section className="dsc-adopt-mode" aria-label="DW Opt-in / Opt-out">
        <Opts id="dsc-adopt" label="DW Opt-in / Opt-out" options={[[false, 'Off'], [true, 'On']] as const} value={a.on} onPick={setAdoptOn} />
      </section>
      {a.on ? (
        <section className="dsc-adopt" aria-label="Adoption scenario">
          <p>{COHORT_LABEL[a.cohort]} · {TIMELINE_LABEL[a.timeline]} · {decisionLabel(a.cohort, a.decision)}</p>
          <Opts id="dsc-adopt-cohort" label="Customer cohort" stack options={(Object.keys(COHORT_LABEL) as Cohort[]).map((c) => [c, COHORT_LABEL[c]] as const)} value={a.cohort} onPick={setCohort} />
          <Opts id="dsc-adopt-time" label="Timeline" stack options={(Object.keys(TIMELINE_LABEL) as Timeline[]).map((t) => [t, TIMELINE_LABEL[t]] as const)} value={a.timeline} onPick={setTimeline} />
          <Opts id="dsc-adopt-dec" label="Customer decision" stack options={DECISIONS[a.cohort].map((d) => [d, decisionLabel(a.cohort, d)] as const)} value={a.decision} onPick={setDecision} />
          <Opts id="dsc-adopt-hero" label="Hero variant" stack options={([['v1', 'V1 · Expressive crew'], ['v2', 'V2 · Immersive deck']] as const) as readonly (readonly [Hero, string])[]} value={a.hero} onPick={setHero} />
          <div role="group" aria-label="Reset" className="dsc-state-opts">
            <button type="button" onClick={resetAdoption}>Reset adoption scenario</button>
          </div>
        </section>
      ) : null}
    </>
  );
}
