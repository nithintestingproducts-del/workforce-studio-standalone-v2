import { forwardRef, useId, useState, type FormEvent, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Icon, TextButton } from '@freshworks/dew-components';
import { Badge } from '../../../components/ui/Badge';
import WorkerAvatar, { isBuiltWorker } from '../../../components/WorkerAvatar';
import askAi from '../../../assets/discover/ask-ai.svg';
import {
  CATEGORY_ICON,
  IMPROVE_CHIPS,
  improveBody,
  weekTrend,
  type Asked,
  type ImproveItem,
  type ImproveTab,
} from '../home/improve';
import { money } from '../../../lib/roi/format';
import { useAssumptions } from '../../../lib/roi/store';
import { LIVE } from '../home/studio';
import { Swap } from '../home/HomeParts';

/*
  Improve is built around one loop: see, understand, open, explore, act.

    Ask       A prompt for questions in plain words. Suggested questions are always in
              view, because that is what tells people what they can ask. Answers come
              back inline and name the improvements they rest on.
    Brief     The one number that matters, whether things are moving, and where the
              hours sit. The bar doubles as the filter.
    Insight   A card says what it is and what it is worth. Opening it shows four things
              in order: what is happening, why it matters, the evidence, what to do.

  Opening anything expands it where it sits, so the detail stays attached to the thing
  that was chosen. All motion eases out on the product's one curve; under reduced motion
  it becomes a short fade.
*/

const EASE = [0.23, 1, 0.32, 1] as const;

/* ---- Ask ------------------------------------------------------------------------------- */

export function AskCard({
  answer,
  titles,
  onAsk,
  onOpen,
  onContinue,
  onClear,
}: {
  answer: (Asked & { question: string }) | null;
  /** Improvement titles by id, so an answer can name what it leans on. */
  titles: Record<string, { title: string; category: string }>;
  onAsk: (question: string) => void;
  onOpen: (id: string) => void;
  onContinue: (question: string) => void;
  onClear: () => void;
}) {
  const id = useId();
  const reduce = useReducedMotion();
  const [text, setText] = useState('');

  const submit = (question: string) => {
    const value = question.trim();
    if (!value) return;
    onAsk(value);
    setText('');
  };

  return (
    <section className="dsc-im-ask" aria-labelledby={`${id}-h`}>
      <div className="dsc-im-ask-head">
        <img src={askAi} alt="" width={20} height={20} />
        <div>
          <h2 id={`${id}-h`}>Ask about your crew</h2>
          <p>What’s happening, why, and what to fix first. Answers use your last {LIVE.days} days.</p>
        </div>
      </div>

      <form
        className="dsc-im-prompt"
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          submit(text);
        }}
      >
        <label className="sr-only" htmlFor={id}>
          Ask a question about your crew
        </label>
        <input
          id={id}
          value={text}
          autoComplete="off"
          placeholder="Why did resolution change this week?"
          onChange={(event) => setText(event.target.value)}
        />
        <TextButton type="submit" variant="primary" size="default" disabled={!text.trim()}>
          Ask
        </TextButton>
      </form>

      <ul className="dsc-im-questions" aria-label="Questions you can ask">
        {IMPROVE_CHIPS.map((question) => (
          <li key={question}>
            <button type="button" className="dsc-im-q" onClick={() => submit(question)}>
              {question}
            </button>
          </li>
        ))}
      </ul>

      <AnimatePresence initial={false}>
        {answer ? (
          <motion.div
            key="answer"
            className="dsc-im-answer"
            role="status"
            aria-live="polite"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: reduce ? 0.12 : 0.28, ease: EASE }}
          >
            <div className="dsc-im-answer-inner">
              <p className="dsc-im-answer-q">{answer.question}</p>
              <div className="dsc-im-answer-body">
                {answer.text.split('\n').map((line, index) => (
                  <p key={index} className={/^(•|\d+\.)\s/.test(line) ? 'is-item' : undefined}>
                    {line}
                  </p>
                ))}
              </div>
              {answer.cites.length ? (
                <div className="dsc-im-cites">
                  <span>Based on</span>
                  {answer.cites.map((cite) =>
                    titles[cite] ? (
                      <button key={cite} type="button" className={`dsc-im-cite is-${titles[cite].category}`} onClick={() => onOpen(cite)}>
                        {titles[cite].title}
                      </button>
                    ) : null,
                  )}
                </div>
              ) : null}
              <div className="dsc-im-answer-foot">
                <TextButton variant="link" size="mini" type="button" onClick={() => onContinue(answer.question)}>
                  Continue in the assistant
                </TextButton>
                <TextButton variant="link" size="mini" type="button" onClick={onClear}>
                  Dismiss
                </TextButton>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  );
}

/* ---- Where you stand ------------------------------------------------------------------------ */

function Sparkline({ values }: { values: readonly number[] }) {
  const w = 168;
  const h = 44;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const points = values.map((value, index) => [
    (index / (values.length - 1)) * w,
    h - 4 - ((value - min) / (max - min || 1)) * (h - 10),
  ]);
  const line = points.map(([x, y], index) => `${index ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  return (
    <svg className="dsc-im-spark" viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img" aria-label={`Solved conversations per day, last ${values.length} days`}>
      <path d={`${line} L${w} ${h} L0 ${h} Z`} className="dsc-im-spark-fill" />
      <path d={line} pathLength={1} className="dsc-im-spark-line" />
    </svg>
  );
}

export type Kind = { id: ImproveTab; label: string; count: number; hours: number; urgent: number };

export function Brief({
  hours,
  count,
  live,
  kinds,
  active,
}: {
  hours: number;
  count: number;
  live: boolean;
  kinds: Kind[];
  /** The kind chosen in the tabs below. The bar only shows it; the tabs do the choosing. */
  active: ImproveTab;
}) {
  const trend = weekTrend();
  const urgent = kinds.reduce((sum, kind) => sum + kind.urgent, 0);
  const shown = kinds.filter((kind) => kind.count);
  // Fixes carry no hours, so they get a thin fixed share of the bar.
  const weight = (kind: Kind) => (kind.hours ? kind.hours : Math.max(1, hours * 0.03));

  return (
    <section className="dsc-im-brief" aria-label="Where you stand">
      <div className="dsc-im-brief-top">
        <div>
          <p className="dsc-im-big num">
            <Swap value={String(hours)} /> <span>hrs a month</span>
          </p>
          <p className="dsc-im-big-sub">
            are waiting for you across {count} improvements.{' '}
            {urgent ? `${urgent === 1 ? 'One is' : `${urgent} are`} urgent.` : 'None are urgent.'}
          </p>
        </div>
        {live ? (
          <div className="dsc-im-trend">
            <Sparkline values={LIVE.daily} />
            <p>
              <span className={`dsc-im-delta num${trend.pct >= 0 ? ' is-up' : ''}`}>
                {trend.pct >= 0 ? '+' : ''}
                {trend.pct}%
              </span>
              <span>solved, against the week before</span>
            </p>
          </div>
        ) : null}
      </div>

      <div className="dsc-im-split">
        <div className="dsc-im-bar" role="img" aria-label="Where the hours are, by kind">
          {shown.map((kind) => (
            <span
              key={kind.id}
              className={`is-${kind.id}${active === 'all' || active === kind.id ? '' : ' is-dim'}`}
              style={{ flexGrow: weight(kind) }}
            />
          ))}
        </div>
        <ul className="dsc-im-legend" aria-label="Where the hours are">
          {shown.map((kind) => (
            <li key={kind.id} className={`dsc-im-key is-${kind.id}${active === 'all' || active === kind.id ? '' : ' is-dim'}`}>
              <i aria-hidden="true" />
              {kind.label}
              <span className="num">{kind.hours ? `${kind.hours} hrs` : `${kind.urgent} urgent`}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ---- One improvement ------------------------------------------------------------------------- */

function Impact({ item, max }: { item: ImproveItem; max: number }) {
  if (!item.hours) {
    return (
      <div className="dsc-im-impact">
        <Badge tone="danger">{item.gainLabel ?? 'Fix now'}</Badge>
        <span className="dsc-im-effort">{item.effort}</span>
      </div>
    );
  }
  return (
    <div className="dsc-im-impact">
      <strong className="num">+{item.hours} hrs a month</strong>
      <span className="dsc-im-meter" aria-hidden="true">
        <i style={{ width: `${Math.max(6, (item.hours / max) * 100)}%` }} />
      </span>
      <span className="dsc-im-effort">{item.effort}</span>
    </div>
  );
}

const leadNumber = /^(\$?\d[\d,.]*%?\+?)\s+(.+)$/;

/** The four things to know about an improvement, in the order people ask them. */
export function Workspace({
  item,
  totalHours,
  onRun,
  onAsk,
}: {
  item: ImproveItem;
  totalHours: number;
  onRun: (item: ImproveItem) => void;
  onAsk: (item: ImproveItem) => void;
}) {
  const body = improveBody(item.id);
  const share = item.hours && totalHours ? Math.round((item.hours / totalHours) * 100) : 0;
  const { rate } = useAssumptions();

  return (
    <div className="dsc-im-work">
      <div className="dsc-im-block">
        <h4>What’s happening</h4>
        <p className="dsc-im-lead">{item.why}</p>
        <h4>Why it matters</h4>
        {item.hours ? (
          <p className="dsc-im-worth">
            <strong className="num">+{item.hours} hrs a month</strong>
            <span className="num">
              about {money(item.hours * rate)}
              {share ? `, ${share}% of what’s waiting` : ''}
            </span>
          </p>
        ) : (
          <p className="dsc-im-worth">
            <strong>Blocking other work</strong>
            <span>Until it is fixed, everything that depends on it waits for a person.</span>
          </p>
        )}
        {body ? <p className="dsc-im-body">{body}</p> : null}
      </div>

      <div className="dsc-im-block">
        <h4>Evidence</h4>
        <ul className="dsc-im-evidence">
          {item.reasons.map((reason) => {
            const match = leadNumber.exec(reason);
            return (
              <li key={reason} className={match ? 'has-num' : undefined}>
                {match ? <b className="num">{match[1]}</b> : null}
                <span>{match ? match[2] : reason}</span>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="dsc-im-block dsc-im-do">
        <h4>What to do</h4>
        {item.youGet ? (
          <p className="dsc-im-get">
            <Icon name="CircleCheck" size="sm" color="currentColor" />
            <span>{item.youGet}</span>
          </p>
        ) : null}
        <p className="dsc-im-facts">
          <span className="dsc-im-marks">
            {item.workers.map((worker) => (
              isBuiltWorker(worker.id) ? (
                <span key={worker.id} title={worker.name}>
                  <WorkerAvatar worker={worker.id} size="sm" />
                </span>
              ) : (
                <i key={worker.id} title={worker.name}>
                  {worker.mark}
                </i>
              )
            ))}
          </span>
          <span>{item.workers.map((worker) => worker.name).join(', ')}</span>
        </p>
        <div className="dsc-im-do-actions">
          <TextButton variant="primary" size="default" disabled={!!item.needs || item.done} onClick={() => onRun(item)}>
            {item.button}
          </TextButton>
          <span className="dsc-im-effort">{item.effort}</span>
          <TextButton variant="link" size="mini" type="button" onClick={() => onAsk(item)}>
            Ask about this
          </TextButton>
        </div>
        {item.needs && !item.done ? <p className="dsc-im-needs">{item.needs}</p> : null}
      </div>
    </div>
  );
}

type CardProps = {
  item: ImproveItem;
  max: number;
  totalHours: number;
  expanded: boolean;
  onToggle: () => void;
  onRun: (item: ImproveItem) => void;
  onAsk: (item: ImproveItem) => void;
};

/**
 * A card in the list. The whole header opens it (one stretched button, so there is one
 * thing to click and one to focus); the action stays its own button on top.
 */
export const InsightCard = forwardRef<HTMLLIElement, CardProps>(function InsightCard(
  { item, max, totalHours, expanded, onToggle, onRun, onAsk },
  ref,
) {
  const reduce = useReducedMotion();
  const panel = useId();
  const icon = CATEGORY_ICON[item.category];

  return (
    <motion.li
      ref={ref}
      layout="position"
      data-insight={item.id}
      className={`dsc-im-card is-${item.category}${expanded ? ' is-open' : ''}${item.done ? ' is-done' : ''}`}
      initial={{ opacity: 0, y: reduce ? 0 : 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: reduce ? 0 : 20 }}
      transition={{ duration: 0.26, ease: EASE, layout: { duration: 0.3, ease: EASE } }}
    >
      <div className="dsc-im-head">
        <span className="dsc-im-mark" aria-hidden="true">
          {icon ? <Icon name={icon} size="sm" color="currentColor" /> : null}
        </span>
        <div className="dsc-im-copy">
          <p className="dsc-im-kind-label">
            {item.categoryLabel}
            {item.enterprise ? <Badge tone="highlight">Enterprise</Badge> : null}
            {item.needs && !item.done ? <Badge tone="warning">{item.needs}</Badge> : null}
          </p>
          <h3>
            <button type="button" className="dsc-im-open" aria-expanded={expanded} aria-controls={panel} onClick={onToggle}>
              {item.cardTitle}
              <span className="dsc-im-chevron" aria-hidden="true">
                <Icon name="ChevronDown" size="sm" color="currentColor" />
              </span>
            </button>
          </h3>
          <p className="dsc-im-sum">{item.reasons[0]}.</p>
        </div>
        {item.done ? (
          <Badge tone="success" dot>
            Done
          </Badge>
        ) : (
          <>
            <Impact item={item} max={max} />
            <div className="dsc-im-act">
              <TextButton variant="secondary" size="mini" disabled={!!item.needs} onClick={() => onRun(item)}>
                {item.button}
              </TextButton>
            </div>
          </>
        )}
      </div>

      <AnimatePresence initial={false}>
        {expanded ? (
          <motion.div
            id={panel}
            className="dsc-im-reveal"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: reduce ? 0.12 : 0.3, ease: EASE }}
          >
            <Workspace item={item} totalHours={totalHours} onRun={onRun} onAsk={onAsk} />
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.li>
  );
});

/* ---- Start here --------------------------------------------------------------------------------- */

/**
 * Three cards, side by side. Choosing one opens its detail directly underneath, with a
 * pointer that slides to the chosen card, so the detail reads as belonging to it.
 */
export function StartHere({
  items,
  openId,
  max,
  totalHours,
  onOpen,
  onRun,
  onAsk,
}: {
  items: ImproveItem[];
  openId: string | null;
  max: number;
  totalHours: number;
  onOpen: (id: string | null) => void;
  onRun: (item: ImproveItem) => void;
  onAsk: (item: ImproveItem) => void;
}) {
  const reduce = useReducedMotion();
  const openIndex = items.findIndex((item) => item.id === openId);
  const open = openIndex >= 0 ? items[openIndex] : null;
  const panel = useId();

  return (
    <div className="dsc-im-start">
      <ol className="dsc-im-start-grid">
        {items.map((item, index) => {
          const icon = CATEGORY_ICON[item.category];
          const selected = openId === item.id;
          return (
            <li key={item.id} data-insight={item.id} className={`dsc-im-start-card is-${item.category}${selected ? ' is-open' : ''}`}>
              <div className="dsc-im-start-top">
                <span className="dsc-im-rank num" aria-hidden="true">
                  {index + 1}
                </span>
                <span className="dsc-im-mark" aria-hidden="true">
                  {icon ? <Icon name={icon} size="sm" color="currentColor" /> : null}
                </span>
                <span className="dsc-im-kind-label">{item.categoryLabel}</span>
              </div>
              <h3>
                <button
                  type="button"
                  className="dsc-im-open"
                  aria-expanded={selected}
                  aria-controls={panel}
                  onClick={() => onOpen(selected ? null : item.id)}
                >
                  {item.cardTitle}
                </button>
              </h3>
              <p className="dsc-im-sum">{item.reasons[0]}.</p>
              <div className="dsc-im-start-foot">
                <Impact item={item} max={max} />
                <TextButton variant={index === 0 ? 'primary' : 'secondary'} size="mini" disabled={!!item.needs} onClick={() => onRun(item)}>
                  {item.button}
                </TextButton>
              </div>
              <span className="dsc-im-more" aria-hidden="true">
                {selected ? 'Hide detail' : 'See why'}
                <Icon name="ChevronDown" size="sm" color="currentColor" />
              </span>
            </li>
          );
        })}
      </ol>

      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            id={panel}
            key="panel"
            className={`dsc-im-start-panel is-${open.category}`}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: reduce ? 0.12 : 0.3, ease: EASE }}
          >
            <div className="dsc-im-start-panel-inner">
              <span className="dsc-im-pointer" aria-hidden="true" style={{ left: `${((openIndex + 0.5) / items.length) * 100}%` }} />
              <AnimatePresence initial={false} mode="wait">
                <motion.div
                  key={open.id}
                  initial={{ opacity: 0, y: reduce ? 0 : 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2, ease: EASE }}
                >
                  <Workspace item={open} totalHours={totalHours} onRun={onRun} onAsk={onAsk} />
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

/* ---- Section chrome ------------------------------------------------------------------------------ */

export function Section({
  id,
  title,
  meta,
  children,
}: {
  id: string;
  title: string;
  meta?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="dsc-im-section" aria-labelledby={id}>
      <header className="dsc-im-section-head">
        <h2 id={id}>{title}</h2>
        {meta ? <p className="num">{meta}</p> : null}
      </header>
      {children}
    </section>
  );
}

/** Finished work folds away into one line, open on request. */
export function DoneFold({ count, children }: { count: number; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();
  const id = useId();
  if (!count) return null;
  return (
    <section className="dsc-im-done" aria-label="Finished">
      <button type="button" className="dsc-im-done-toggle" aria-expanded={open} aria-controls={id} onClick={() => setOpen((value) => !value)}>
        <Badge tone="success" dot>
          Done
        </Badge>
        <span className="num">{count} finished</span>
        <span className={`dsc-im-chevron${open ? ' is-open' : ''}`} aria-hidden="true">
          <Icon name="ChevronDown" size="sm" color="currentColor" />
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            id={id}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: reduce ? 0.12 : 0.26, ease: EASE }}
            style={{ overflow: 'hidden' }}
          >
            <ul className="dsc-im-list">{children}</ul>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  );
}
