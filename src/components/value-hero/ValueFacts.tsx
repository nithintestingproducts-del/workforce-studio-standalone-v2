import { CountNumber } from '../CountNumber';
import type { HeroFact } from '../../lib/roi/heroView';
import { num } from '../../lib/roi/format';

/** The dollar sign leads its own tinted span, so money is findable without reading a label. */
function Money({ figure }: { figure: string }) {
  const at = figure.indexOf('$');
  if (at < 0) return <>{figure}</>;
  return (
    <>
      {figure.slice(0, at)}
      <span className="vh-fact-sign">$</span>
      {figure.slice(at + 1)}
    </>
  );
}

/** The figure, counting up when it has a number to count to and `animate` is set. */
function Figure({ fact, animate }: { fact: HeroFact; animate: boolean }) {
  const cls = `vh-fact-figure is-${fact.accent}`;
  const text = fact.animateTo === undefined ? undefined : num(fact.animateTo);
  if (animate && fact.animateTo !== undefined && text !== undefined && fact.figure.startsWith(text)) {
    return (
      <span className={cls}>
        <CountNumber value={fact.animateTo} format={num} />
        {fact.figure.slice(text.length)}
      </span>
    );
  }
  if (fact.accent === 'money') return <span className={cls}><Money figure={fact.figure} /></span>;
  return <span className={cls}>{fact.figure}</span>;
}

/**
 * The facts and the rules between them. The figures are hidden from assistive tech because
 * `CountNumber` rewrites its text while counting; one polite, atomic summary says it all instead.
 */
export function ValueFacts({ facts, summary, animate }: { facts: HeroFact[]; summary: string; animate: boolean }) {
  return (
    <div className="vh-facts-wrap">
      <div className="vh-facts-row" data-count={facts.length} aria-hidden="true">
        {facts.map((fact, i) => (
          <div key={i} className="vh-fact">
            <Figure fact={fact} animate={animate} />
            <span className="vh-fact-caption">{fact.caption}</span>
          </div>
        ))}
      </div>
      <p className="vh-sr" aria-live="polite" aria-atomic="true">{summary}</p>
    </div>
  );
}
