import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const pane = readFileSync(new URL('./TryPane.tsx', import.meta.url), 'utf8');

describe('the Try pane keeps its size and its input honest', () => {
  it('keeps the input box while a run works, as in the Figma; Send waits for the answer and for files to load', () => {
    expect(pane).toContain('{blocked ? null : <Composer ');
    // The box itself is shared with the procedure assistant (try/parts.tsx), so Test and the assistant cannot drift apart.
    const parts = readFileSync(new URL('./parts.tsx', import.meta.url), 'utf8');
    expect(parts).toContain('const canSend = !busy && !loading && draft.trim().length > 0;');
    expect(parts).toContain("placeholder = 'Ask me anything'");
    expect(parts).toContain('iconName="Attachment"');
    expect(parts).toContain('type="submit" iconName="Send"');
  });

  it('focuses the box again once the answer is in, without scrolling the page', () => {
    expect(pane).toContain('if (!chat.busy) input.current?.focus({ preventScroll: true })');
  });

  it('is exactly as tall as its slot: the log scrolls inside it and the page never grows', () => {
    const tryCss = readFileSync(new URL('./try.css', import.meta.url), 'utf8');
    const shell = readFileSync(new URL('../shell-motion.css', import.meta.url), 'utf8');
    expect(tryCss).toMatch(/\.tr-pane \{ height: 100%; min-height: 0; overflow: hidden; \}/);
    expect(tryCss).toMatch(/\.tr-log \{ flex: 1; min-height: 0; overflow-y: auto/);
    expect(shell).toContain('grid-template-rows: minmax(0, 1fr)');
  });

});

describe('the Try pane start screen', () => {
  it('has no "Dry run" line and no "Acting as … Edit" row, for any worker', () => {
    expect(pane).toContain('const SHOW_DRY_RUN_DETAILS = false;');
    expect(pane).toContain('{SHOW_DRY_RUN_DETAILS ? (');
    // Both sit inside that one switch.
    const on = pane.indexOf('{SHOW_DRY_RUN_DETAILS ? (');
    expect(pane.indexOf('<p className="tr-purpose">')).toBeGreaterThan(on);
    expect(pane.indexOf('<Assumed worker={worker} />')).toBeGreaterThan(on);
  });
});

describe('the Try pane header', () => {
  it('has two controls, both on the right as in the Figma: Clear conversation, then Minimize. No back, history, new-test or expand', () => {
    const head = pane.slice(pane.indexOf('<header className="tr-head tp-head">'), pane.indexOf('</header>'));
    expect(head).toContain('iconName="ClearConversation"');
    expect(head).toContain('aria-label="Clear conversation"');
    expect(head).toContain('aria-label="Minimize"');
    expect(head.indexOf('tr-head-actions')).toBeGreaterThan(head.indexOf('tr-settle'));
    expect(head.indexOf('Clear conversation')).toBeGreaterThan(head.indexOf('tr-head-actions'));
    expect(head.indexOf('aria-label="Minimize"')).toBeGreaterThan(head.indexOf('Clear conversation'));
    for (const gone of ['Recent tests', 'New test', 'Expand', 'Back to']) expect(head, gone).not.toContain(gone);
    // Minimize closes the pane and keeps the test: the conversation lives in the store, not in the pane.
    // Minimize wears the window-with-a-small-window icon (like the one in Claude), not a bare minus.
    expect(head).toContain('iconSrc={minimizeIcon}');
    // Both show a tooltip only after the pointer has rested for two seconds.
    expect(head.match(/<HeadButton /g)).toHaveLength(2);
    expect(pane).toContain('const TIP_DELAY_MS = 500;');
    // For a keyboard user the tooltip shows at once.
    expect(pane).toContain("event.target.matches(':focus-visible')");
    expect(head).toContain('onClick={onClose}');
  });

  it('the page button steps aside while the pane is open, and returns as Continue testing once a test exists', () => {
    const button = pane.slice(pane.indexOf('export function TryButton'));
    expect(button).toContain('if (tryWorker === worker) return null;');
    expect(button).toContain("'Continue testing'");
  });
});

describe('the Try pane conversation', () => {
  it('has no elapsed time, no "happy with the answer" bar, and no stray spark for the answering worker', () => {
    for (const gone of ['Happy with the answer?', 'Looks good', 'toFixed(1)}s', 'tr-orb']) expect(pane, gone).not.toContain(gone);
    // The answer has no name line; the run line carries the Studio's purple AI pair and "Analysing details".
    expect(pane).not.toContain('tr-bot-who');
    expect(pane).toContain('fill="#BC5BF1"');
    expect(pane).toContain('<span className="tp-shine">Analysing details</span>');
  });

  it('keeps a step inside the pane: the name wraps and the tool drops below instead of running off', () => {
    const css = readFileSync(new URL('./try.css', import.meta.url), 'utf8');
    expect(css).toContain('.tr-task-row { flex-wrap: wrap;');
    expect(css).toContain('.tr-task .tr-chip { max-width: 100%; }');
  });
});

describe('a step row stays inside the trace that clips it', () => {
  it('is no wider than its container plus its own 4px of bleed, keeps its caret inside, and draws its focus ring inward', () => {
    const css = readFileSync(new URL('./try.css', import.meta.url), 'utf8');
    expect(css).toMatch(/\.tr-task-row \{[^}]*width: calc\(100% \+ var\(--spacing-050\)\)[^}]*margin-left: calc\(-1 \* var\(--spacing-050\)\)/);
    expect(css).toMatch(/\.tr-task-row \{[^}]*padding: var\(--spacing-025\) var\(--spacing-100\) var\(--spacing-025\) var\(--spacing-050\)/);
    expect(css).toContain('.tr-task-row:focus-visible { outline: 2px solid var(--color-fill-brand); outline-offset: -2px; }');
  });
});

describe('the prompts and the type in the Try pane', () => {
  it('offers prompts only on the empty state: no follow-ups once a test has started, and no "Just now"', () => {
    expect(pane).not.toContain('followUps');
    expect(pane).not.toContain('tr-actions');
    expect(pane).not.toContain('Just now');
    expect(readFileSync(new URL('./chat.ts', import.meta.url), 'utf8')).not.toContain('followUps');
    expect(readFileSync(new URL('./plan.ts', import.meta.url), 'utf8')).not.toContain('followUps');
    // The answer is its own plain card, then Dew's Sources button. No gradient, no outcome tag, no thumbs or copy row.
    expect(pane).toContain('<Citations items={citationsOf(msg.sources)} trigger="button"');
    // The number beside the answer opens the list at its source; each title is the one link to the article (Dew's, in a new tab).
    expect(pane).toContain('<CiteMarks count={msg.sources.length} onSelect=');
    const chain = readFileSync(new URL('../../../components/chain/ChainRow.tsx', import.meta.url), 'utf8');
    expect(chain).toContain('<HyperlinkButton href={item.url}');
    expect(chain).not.toContain('Open article');
    expect(pane).toContain('<section className="tp-answer"');
    expect(pane).not.toContain('tp-answer-top');
    for (const gone of ['Copy answer', 'Good answer', 'Bad answer', 'tp-feedback']) expect(pane, gone).not.toContain(gone);
  });

  it('runs the chain as one straight rail, with nothing nested', () => {
    const chain = readFileSync(new URL('../../../components/chain/ChainRow.tsx', import.meta.url), 'utf8');
    const chainCss = readFileSync(new URL('../../../components/chain/chain.css', import.meta.url), 'utf8');
    expect(chain).not.toContain('ch-sub');
    expect(chainCss).not.toContain('ch-sub');
  });

  it('sets every size from the Dew type scale, not a loose pixel value', () => {
    const css = readFileSync(new URL('./try.css', import.meta.url), 'utf8') + readFileSync(new URL('./tryPane.css', import.meta.url), 'utf8');
    // The one pixel size left is the 8px initials inside a tool mark.
    const loose = [...css.matchAll(/^(.*)font-size: (\d+(?:\.\d+)?)px/gm)].filter((m) => !m[1]!.includes('.jb-mark'));
    expect(loose.map((m) => m[0])).toEqual([]);
  });
});

describe('Concierge preview needs at least one linked worker, and only Concierge', () => {
  it('shows the linked workers as a button that opens an overlay naming them', () => {
    // Large on the empty start view, small in the header once a test has started.
    expect(pane).toContain("{worker === 'wc' ? <LinkedWorkers variant=\"hero\" /> : null}");
    expect(pane).toContain("{worker === 'wc' && started ? <LinkedWorkers variant=\"header\" /> : null}");
    // The list ends with one link, Associate more, to Deploy, where workers are chosen. There is no second button for the same place.
    expect(pane).toContain('variant="link" size="mini" type="button" suffixIcon="ArrowSlantUp" onClick={() => go(\'/discover/deploy\')}>Associate more');
    expect(pane).not.toContain('Go to Deploy');
    expect(pane).toContain("'workers'} associated");
    expect(pane).toContain('<Popover ');
    // With none linked there is no label in the header: the notice in the pane says it.
    expect(pane).not.toContain('No workers linked');
  });

  it('says clearly that one worker must be linked, with nothing else to try, when none is', () => {
    expect(pane).toContain("const blocked = worker === 'wc' && linkedWorkers(studio).length === 0;");
    expect(pane).toContain('Associate at least one worker to preview');
    expect(pane).toContain('Choose workers');
    // The suggestions and the message box go with it: only the notice shows.
    expect(pane).toContain('{blocked ? null : <Composer ');
    expect(pane.indexOf('{blocked ? (')).toBeLessThan(pane.indexOf('<Start worker={worker}'));
  });
});

describe('the linked workers scale, and the overlay is one surface', () => {
  const css = readFileSync(new URL('./try.css', import.meta.url), 'utf8');
  it('holds the header to the same width however many are linked: a few logos, then +N, and the overlay lists all', () => {
    expect(pane).toContain('const MAX_SHOWN = 3;');
    expect(pane).toContain('using.slice(0, MAX_SHOWN)');
    expect(pane).toContain('is-more');
  });
  it('strips Dew\'s own wrapper so the overlay has a single border and shadow, and spaces and scrolls its list', () => {
    expect(css).toMatch(/\.tr-linked-pop\.tr-linked-pop \{[^}]*box-shadow: none/);
    expect(css).toMatch(/\.tr-linked-card ul \{[^}]*gap: var\(--spacing-200\)[^}]*overflow-y: auto/);
  });
  it('cuts the worker name short instead of wrapping it, and puts the notice 150px under the header', () => {
    expect(css).toMatch(/\.tr-settle b \{[^}]*text-overflow: ellipsis[^}]*white-space: nowrap/);
    expect(css).toMatch(/\.tr-needs \{[^}]*margin: 0; padding: 142px /);
  });
});

describe('the draft label and the order of a run', () => {
  it('shows "Testing your draft" as the small tag in the header, before a test starts as well as during it, and not as a banner', () => {
    expect(pane).toContain('{isDraft ? <span className="tr-draft-tag"><Tag variant="normal">Testing your draft</Tag></span> : null}');
    expect(pane).not.toContain('InlineMessage');
    expect(pane).not.toContain('DraftNotice');
  });

  it('lets the steps finish and fold away before the answer is added, so only one thing moves at a time', () => {
    const chat = readFileSync(new URL('./chat.ts', import.meta.url), 'utf8');
    const settle = chat.indexOf('  settle();');
    const answer = chat.indexOf("push(worker, threadId, { id: nextId++, role: 'bot'");
    expect(settle).toBeGreaterThan(-1);
    expect(answer).toBeGreaterThan(settle);
    expect(chat.slice(settle, answer)).toContain('await sleep(FOLD_MS);');
    // The old behaviour, writing the answer while the last step was still working, is gone.
    expect(chat).not.toContain('keeps working while the answer is written out');
  });
});

describe('streaming without jumps', () => {
  it('moves a new question to the top and holds the room under it, so the steps, their fold and the answer happen in place', () => {
    expect(pane).toContain('<div ref={spacer} className="tp-spacer" aria-hidden="true" />');
    expect(pane).toContain("if (user && chat.busy && lastUser !== seen.current) glide(el,");
    // The held room never shrinks below the current view, so folding tall steps cannot pull the view down.
    expect(pane).toContain('sp.style.height = `${Math.max(0, room - turn, keep)}px`;');
    // No follow-to-bottom on every change: that was the down-then-up jump.
    expect(pane).not.toContain('log.current?.scrollTo({ top: log.current.scrollHeight }); }, [chat.msgs]);');
    const css = readFileSync(new URL('./tryPane.css', import.meta.url), 'utf8');
    expect(css).toContain('overflow-anchor: none;');
  });

  it('keeps the answer card and streams it like beautifului.dev: a whole word every 65ms, no effect on the words', () => {
    expect(pane).toContain('export const STREAM_WORD_MS = 65;');
    expect(pane).toContain('<Words text={lead} />');
    expect(pane).not.toContain('tr-caret-blink');
    // It streams under reduced motion too, so no reduced-motion shortcut in the stream.
    const hook = pane.slice(pane.indexOf('export function useStream'), pane.indexOf('/** The Studio'));
    expect(hook).not.toContain('reduced()');
    const css = readFileSync(new URL('./tryPane.css', import.meta.url), 'utf8');
    expect(css).not.toContain('.tp-word {');
    const answer = css.slice(css.indexOf('.tp-answer {'), css.indexOf('.tp-bot .ch-cites'));
    expect(answer).not.toContain('text-wrap');
    // The next question waits until the answer has been written out, word for word.
    expect(readFileSync(new URL('./chat.ts', import.meta.url), 'utf8')).toContain('setTimeout(resolve, words(reply) * STREAM_WORD_MS + 150)');
  });
});

describe('the procedure assistant is the Test pane, not a lookalike', () => {
  const assistant = readFileSync(new URL('../procedures/assistant/SopAssistant.tsx', import.meta.url), 'utf8');
  const parts = readFileSync(new URL('./parts.tsx', import.meta.url), 'utf8');

  it('sits in the same pane (tp-pane) with the same header, empty state, bubble, working block, answer card and input box', () => {
    expect(assistant).toContain('className="dsc-assistant tr-pane tp-pane pr-assistant"');
    expect(assistant).toContain('<header className="tr-head tp-head">');
    expect(assistant).toContain('<div className="tp-start">');
    expect(assistant).toContain('<ul className="tp-suggest">');
    expect(assistant).toContain('<UserMessage key={msg.id} msg={msg} />');
    expect(assistant).toContain('className="tr-run tp-run"');
    expect(assistant).toContain('<section className="tp-answer"');
    // The box is Test's own Composer, with Plan and Auto-approve beside Attach.
    expect(assistant).toContain("import { Composer, UserMessage } from '../../try/parts';");
    expect(assistant).toContain('<Composer');
    expect(assistant).toContain('leading={(');
  });

  it('has no input of its own any more: no second textarea, no disabled Speak button, no hand-made send arrow', () => {
    expect(assistant).not.toContain('<textarea');
    expect(assistant).not.toContain('Microphone');
    expect(assistant).not.toContain('aria-label="Send message"');
    expect(assistant).not.toContain('tr-prompt');
  });

  it('Test passes its worker to the shared box, the assistant passes its own thread, and the files travel with the message', () => {
    const pane = readFileSync(new URL('./TryPane.tsx', import.meta.url), 'utf8');
    expect(pane).toContain('onSend={(text, files) => void sendMessage(worker, text, files)}');
    expect(assistant).toContain('onSend={(text, files) => void sendUser(storeKey, text, ctx, files)}');
    expect(parts).toContain('leading?: ReactNode;');
    const chat = readFileSync(new URL('../procedures/assistant/sopChat.ts', import.meta.url), 'utf8');
    expect(chat).toContain("role: 'user'; text: string; /** Files sent with it");
    expect(chat).toContain('export async function sendUser(key: string, text: string, ctx: Ctx, files: Attachment[] = [])');
  });
});

describe('the assistant is resized the way Test and Jobs are', () => {
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
  const assistant = read('../procedures/assistant/SopAssistant.tsx');
  const grip = read('../procedures/PaneGrip.tsx');
  const dock = read('../nav/DockHold.tsx');

  it('has no "make it wider" button or state of its own, anywhere', () => {
    expect(assistant).not.toContain('Make it wider');
    expect(assistant).not.toContain('onWide');
    expect(read('../procedures/launcher.tsx')).not.toContain('setWide');
    expect(read('../procedures/ProcedureEditorPage.tsx')).not.toContain('setWide');
    expect(read('../procedures/editor.css')).not.toContain('is-wide');
  });

  it('uses the dock\'s own sizes: opens at the dock\'s minimum and widens to the dock\'s maximum, from one place', () => {
    expect(dock).toContain('export const DOCK_MIN = 360;');
    expect(dock).toContain('export const dockMaxWidth = (min = DOCK_MIN) => maxWidth(null, min);');
    expect(grip).toContain("import { DOCK_MIN, dockMaxWidth } from '../nav/DockHold';");
    expect(grip).toContain('export const PANEL_MIN = DOCK_MIN;');
    expect(grip).toContain('dockMaxWidth(PANEL_MIN)');
    // No size of its own.
    expect(grip).not.toMatch(/\b(760|520|528)\b/);
  });

  it('is the dock\'s grip: hover line and one small button, drag, double-click, Enter and the arrows', () => {
    for (const part of ['className="dsc-grip pr-grip"', 'role="separator"', 'onDoubleClick=', "event.key === 'Enter'", "event.key === 'ArrowLeft'", 'className="dsc-grip-btn"', 'className="dsc-grip-line"']) expect(grip).toContain(part);
    expect(read('../procedures/ProcedureEditorPage.tsx')).toContain('<PaneGrip grid={grid} />');
    expect(read('../procedures/editor.css')).toContain('grid-template-columns: minmax(0, 1fr) var(--pr-assist, 360px)');
  });
});

describe('spacing in the assistant\'s thread', () => {
  const css = readFileSync(new URL('../procedures/procedures.css', import.meta.url), 'utf8');
  it('puts 12px between your message and what answers it, and tucks an answer only under its working block', () => {
    expect(css).toContain('.pr-assistant .tp-bot { margin-top: 0; }');
    expect(css).toContain('.pr-assistant .tp-run + .tp-bot { margin-top: calc(-1 * var(--spacing-300)); }');
    expect(css).toContain('.pr-assistant .tp-user + .tp-bot, .pr-assistant .tp-user + .tp-run { margin-top: calc(var(--spacing-150) - var(--spacing-300)); }');
    // Test itself is unchanged: its answer still tucks 24px up under the block.
    expect(readFileSync(new URL('./tryPane.css', import.meta.url), 'utf8')).toContain('margin-top: calc(-1 * var(--spacing-300)); }');
  });
});

