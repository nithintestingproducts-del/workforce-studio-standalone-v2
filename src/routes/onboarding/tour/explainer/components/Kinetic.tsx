import { Fragment, type ReactNode } from 'react';
import WorkerAvatar from '../../../../../components/WorkerAvatar';
import { at, DUR, easeOut, enter, mix, useReduce } from '../motion';
import { type KineticPart } from '../story.config';
import { phase } from '../timeline';

/*
  Kinetic type for the opening and closing cards: big centred words with real
  UI pieces among them. Ref: Image references/19ce7630.

  Every movement is an eased function of scene time, so it scrubs:
    words rise in one after another, glyphs ease up from 90%,
    the pill types its words in behind a caret, the toggle slides on,
    and the underline draws last, under the final word.
  Reduced motion: the same order, as fades, with the text already typed.
*/

const STEP = DUR.stagger + 10;
const ENTER = 560;

type Item = { line: number; part: KineticPart; word?: string; index: number };

/** One item per word, and one per UI piece, in reading order: that is the stagger order. */
function flatten(lines: KineticPart[][]): Item[] {
  const items: Item[] = [];
  lines.forEach((parts, line) => {
    parts.forEach((part) => {
      if (part.kind === 'text') {
        part.text.split(' ').forEach((word) => items.push({ line, part, word, index: items.length }));
      } else {
        items.push({ line, part, index: items.length });
      }
    });
  });
  return items;
}

/** Strip the config's {accent} braces for the screen-reader sentence. */
const plain = (text: string) => text.replace(/[{}]/g, '');

export function Kinetic({
  lines,
  caption,
  sub,
  progress,
  sceneMs,
  startMs,
}: {
  lines: KineticPart[][];
  /** The sentence, for screen readers. */
  caption: string;
  sub: string;
  progress: number;
  sceneMs: number;
  startMs: number;
}) {
  const reduce = useReduce();
  const now = progress * sceneMs;
  const items = flatten(lines);
  const itemStart = (index: number) => startMs + index * STEP;
  const lastStart = itemStart(items.length - 1);
  const underlineT = at(progress, sceneMs, lastStart + 260, 640);
  const subT = at(progress, sceneMs, lastStart + 460, ENTER);

  const render = (item: Item): ReactNode => {
    const t = at(progress, sceneMs, itemStart(item.index), ENTER);
    const { part } = item;

    if (part.kind === 'text') {
      return <span className="kt-word" style={enter(t, reduce, { rise: 26 })}>{item.word}</span>;
    }

    if (part.kind === 'arrow') {
      // The arrow inside the button arrives a beat after the button, from the side it points away from.
      const nudge = reduce ? 0 : mix(part.direction === 'forward' ? -12 : 12, 0, at(progress, sceneMs, itemStart(item.index) + 120, 520));
      return (
        <span className={`kt-arrow${part.direction === 'return' ? ' is-return' : ''}`} style={enter(t, reduce, { rise: 12, scaleFrom: 0.9 })}>
          <span style={{ transform: `translateX(${nudge}px)` }}>{part.direction === 'forward' ? '→' : '←'}</span>
        </span>
      );
    }

    if (part.kind === 'pill') {
      // Typed in after the pill arrives. The full text holds the width, so nothing shifts while typing.
      const typeFrom = itemStart(item.index) + 220;
      const typed = reduce ? 1 : phase(now, typeFrom, typeFrom + part.text.length * 32);
      const shown = part.text.slice(0, Math.round(part.text.length * typed));
      const caretOn = reduce || typed < 1 || Math.floor(now / 530) % 2 === 0;
      return (
        <span className="kt-pill" style={enter(t, reduce, { rise: 16, scaleFrom: 0.96 })}>
          <span className="kt-pill-hold" aria-hidden="true">{part.text}</span>
          <span className="kt-pill-text">
            {shown}
            <i className="kt-caret" style={{ opacity: caretOn ? 1 : 0 }} />
          </span>
        </span>
      );
    }

    if (part.kind === 'toggle') {
      const on = at(progress, sceneMs, itemStart(item.index) + 380, 460, easeOut);
      return (
        <span className="kt-toggle" style={enter(t, reduce, { rise: 12, scaleFrom: 0.9 })}>
          <span className="kt-toggle-fill" style={{ opacity: on }} />
          <span className="kt-toggle-thumb" style={{ transform: `translateX(${reduce ? (on > 0.5 ? 56 : 0) : mix(0, 56, on)}px)` }} />
        </span>
      );
    }

    // Worker art, set in the line like a letter.
    return (
      <span className="kt-art" style={enter(t, reduce, { rise: 12, scaleFrom: 0.9 })}>
        <WorkerAvatar worker="concierge" size={59} />
      </span>
    );
  };

  return (
    <div className="kt">
      <h2 className="sr-only">{plain(caption)}</h2>
      <div className="kt-type" aria-hidden="true">
        {lines.map((_parts, line) => {
          const lineItems = items.filter((item) => item.line === line);
          // Words of an underlined part are grouped so the underline spans all of them.
          const groups: { underline: boolean; items: Item[] }[] = [];
          lineItems.forEach((item) => {
            const underline = item.part.kind === 'text' && Boolean(item.part.underline);
            const last = groups[groups.length - 1];
            if (last && last.underline && underline && last.items[0].part === item.part) last.items.push(item);
            else groups.push({ underline, items: [item] });
          });
          return (
            <div key={line} className="kt-line">
              {groups.map((group, index) =>
                group.underline ? (
                  <span key={index} className="kt-underlined">
                    {group.items.map((item) => (
                      <Fragment key={item.index}>{render(item)}</Fragment>
                    ))}
                    <svg className="kt-underline" viewBox="0 0 200 24" preserveAspectRatio="none" style={{ opacity: underlineT > 0 ? 1 : 0 }}>
                      <defs>
                        <linearGradient id={`kt-ul-${line}`} x1="0" x2="1">
                          <stop offset="0" stopColor="var(--forward)" />
                          <stop offset="1" stopColor="var(--forward-soft)" />
                        </linearGradient>
                      </defs>
                      <path
                        d="M4 14 C 50 6, 120 5, 196 10"
                        pathLength={1}
                        stroke={`url(#kt-ul-${line})`}
                        strokeDasharray="1 1"
                        strokeDashoffset={reduce ? 0 : 1 - underlineT}
                        opacity={reduce ? underlineT : 1}
                      />
                      <path
                        d="M30 20 C 80 14, 140 13, 186 17"
                        pathLength={1}
                        stroke={`url(#kt-ul-${line})`}
                        strokeDasharray="1 1"
                        strokeDashoffset={reduce ? 0 : 1 - phase(underlineT, 0.35, 1)}
                        opacity={reduce ? underlineT * 0.7 : 0.7}
                      />
                    </svg>
                  </span>
                ) : (
                  group.items.map((item) => <Fragment key={item.index}>{render(item)}</Fragment>)
                ),
              )}
            </div>
          );
        })}
      </div>
      <p className="kt-sub" style={enter(subT, reduce, { rise: 10 })}>
        {sub}
      </p>
    </div>
  );
}

/** The quiet field behind the kinetic type: lavender-grey with a whisper of the pastel. */
export function QuietField() {
  return (
    <div className="field-quiet" aria-hidden="true">
      <span className="blob" style={{ width: 560, height: 560, left: -180, top: -200, background: '#ffd9e4' }} />
      <span className="blob" style={{ width: 520, height: 520, right: -160, bottom: -220, background: '#d9e6ff' }} />
    </div>
  );
}
