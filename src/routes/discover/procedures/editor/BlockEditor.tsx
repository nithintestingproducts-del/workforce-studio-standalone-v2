import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState, type KeyboardEvent } from 'react';
import { condSentence, emptyBranch, newId, numbering, step, tok, type Block, type Branch } from '../model';
import { caretRect, insertHtmlAtCaret, placeCaretAtEnd, restoreSelection, saveSelection, savedLine } from './caret';
import { Editable } from './Editable';
import { InsertMenu, type InsertPick } from './InsertMenu';
import { TokenDetail, type TokenHit } from './TokenDetail';
import type { WorkerId } from '../../../../lib/studio';

/*
  The document. Steps are numbered lines (a line pushed in once is numbered 4.1 under the step above it). A step can branch: if / else if /
  else, each with its own condition and its own text, numbered 4.1, 4.2, 4.3 and read in order. "/" opens the insert menu at the caret.
*/

export type EditorApi = {
  /** Open the insert menu from outside (the Insert button), above the given point. */
  openMenu: (x: number, y: number, placement: 'below' | 'above') => void;
  format: (command: 'bold' | 'italic' | 'underline' | 'h1' | 'h2' | 'ol' | 'ul') => void;
};

const Fork = () => <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 13V8M8 8 4 4M8 8l4-4" /></svg>;



const KIND_LABEL: Record<Branch['kind'], string> = { if: 'If', elseif: 'Else if', else: 'Else' };
const Plus = () => <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M8 3.5v9M3.5 8h9" /></svg>;
const KIND_CAPS: Record<Branch['kind'], string> = { if: 'IF', elseif: 'ELSE IF', else: 'ELSE' };
const Cross = () => <svg viewBox="0 0 16 16" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8" /></svg>;

export const BlockEditor = forwardRef<EditorApi, { blocks: Block[]; onChange: (blocks: Block[]) => void; readOnly?: boolean; fresh?: ReadonlySet<string>; onAsk: (text: string) => void; worker: WorkerId }>(function BlockEditor({ blocks, onChange, readOnly, fresh, onAsk, worker }, ref) {
  const [hit, setHit] = useState<TokenHit | null>(null);
  const [menu, setMenu] = useState<{ x: number; y: number; placement: 'below' | 'above' } | null>(null);
  const focusId = useRef<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const numbers = numbering(blocks);

  const set = useCallback((next: Block[]) => onChange(next), [onChange]);
  const patch = (id: string, change: Partial<Block>) => set(blocks.map((b) => (b.id === id ? ({ ...b, ...change } as Block) : b)));

  useEffect(() => {
    if (!focusId.current) return;
    const el = root.current?.querySelector<HTMLElement>(`[data-block="${focusId.current}"]`);
    focusId.current = null;
    if (el) placeCaretAtEnd(el);
  });

  const indexOfLine = (line: HTMLElement | null) => { const id = line?.getAttribute('data-block')?.split(':')[0]; return id ? blocks.findIndex((b) => b.id === id) : -1; };

  const applyPick = (pick: InsertPick) => {
    setMenu(null);
    if (pick.type === 'token') {
      if (!insertHtmlAtCaret(tok(pick.tone, pick.label))) {
        const last = [...blocks].reverse().find((b) => b.type === 'step');
        if (last && last.type === 'step') patch(last.id, { html: `${last.html} ${tok(pick.tone, pick.label)}` });
      }
      return;
    }
    const at = indexOfLine(savedLine());
    const lead: Block = { id: newId(), type: 'branch', html: '', branches: [{ ...emptyBranch('if'), html: '' }, { ...emptyBranch('else'), html: '' }] };
    const next = blocks.slice(); next.splice(at < 0 ? next.length : at + 1, 0, lead);
    focusId.current = lead.id; set(next);
  };

  const ask = (text: string) => { setMenu(null); onAsk(text); };
  const addAfter = (index: number) => { const prev = blocks[index]; const added = step('', prev && prev.type === 'step' ? prev.level : 0); const next = blocks.slice(); next.splice(index + 1, 0, added); focusId.current = added.id; set(next); };

  const openFromCaret = () => { saveSelection(); const r = caretRect(); setMenu({ x: r.left, y: r.bottom, placement: 'below' }); };

  useImperativeHandle(ref, () => ({
    openMenu: (x, y, placement) => { setMenu({ x, y, placement }); },
    format: (command) => {
      restoreSelection();
      if (command === 'bold' || command === 'italic' || command === 'underline') { document.execCommand(command); return; }
      const at = indexOfLine(savedLine());
      if (at < 0) return;
      const block = blocks[at]!;
      if (command === 'h1' || command === 'h2') {
        const size = command === 'h1' ? 1 : 2;
        if (block.type === 'heading') patch(block.id, block.size === size ? ({ type: 'step', level: 0 } as Partial<Block>) : ({ size } as Partial<Block>));
        else if (block.type === 'step') patch(block.id, { type: 'heading', size } as Partial<Block>);
        return;
      }
      if (block.type === 'step') patch(block.id, { list: command === 'ul' ? 'bullet' : 'number' });
    },
  }));

  const onKey = (block: Block, index: number) => (event: KeyboardEvent<HTMLDivElement>) => {
    if (readOnly) return;
    const el = event.currentTarget;
    const empty = !el.textContent?.trim() && !el.querySelector('.pr-tok');
    if (event.key === '/' && !event.metaKey && !event.ctrlKey) { event.preventDefault(); openFromCaret(); return; }
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      if (block.type === 'step' && block.level === 1 && empty) { patch(block.id, { level: 0 } as Partial<Block>); return; }
      const fresh2 = step('', block.type === 'step' ? block.level : 0);
      const next = blocks.slice(); next.splice(index + 1, 0, fresh2); focusId.current = fresh2.id; set(next);
    } else if (event.key === 'Backspace' && empty && blocks.length > 1) {
      event.preventDefault();
      const prev = blocks[index - 1] ?? blocks[index + 1];
      if (prev) focusId.current = prev.type === 'branch' ? `${prev.id}:lead` : prev.id;
      set(blocks.filter((b) => b.id !== block.id));
    } else if (event.key === 'Tab' && block.type === 'step') {
      event.preventDefault();
      patch(block.id, { level: event.shiftKey ? 0 : index > 0 ? 1 : 0 } as Partial<Block>);
    }
  };

  const updateBranch = (block: Extract<Block, { type: 'branch' }>, id: string, change: Partial<Branch>) => patch(block.id, { branches: block.branches.map((b) => (b.id === id ? { ...b, ...change } : b)) } as Partial<Block>);
  const addBranch = (block: Extract<Block, { type: 'branch' }>, kind: Branch['kind']) => {
    const without = block.branches.filter((b) => b.kind !== 'else');
    const added = emptyBranch(kind);
    patch(block.id, { branches: kind === 'else' ? [...block.branches, added] : [...without, added, ...block.branches.filter((b) => b.kind === 'else')] } as Partial<Block>);
    focusId.current = `${block.id}:${added.id}`;
  };

  return (
    <div ref={root} className={`pr-doc${readOnly ? ' is-readonly' : ''}`} onClick={(event) => {
      const el = (event.target as HTMLElement).closest<HTMLElement>('.pr-tok');
      if (!el) return;
      const r = el.getBoundingClientRect();
      setHit({ el, tone: el.dataset.tone as TokenHit['tone'], label: el.dataset.label ?? '', x: r.left, y: r.bottom, top: r.top });
    }}>
      {blocks.map((block, index) => {
        const n = numbers[index]!;
        const isFresh = fresh?.has(block.id);
        if (block.type === 'heading') {
          return <div key={block.id} className={`pr-block is-heading${isFresh ? ' is-fresh' : ''}`}><Editable className={`pr-h${block.size}`} html={block.html} blockId={block.id} readOnly={readOnly} placeholder="Heading" onHtml={(html) => patch(block.id, { html })} onKeyDown={onKey(block, index)} /></div>;
        }
        if (block.type === 'step') {
          return (
            <div key={block.id} className={`pr-block is-step${block.level ? ' is-sub' : ''}${isFresh ? ' is-fresh' : ''}`}>
              {readOnly ? null : <button type="button" className="pr-gutter-add" aria-label={`Add a step after step ${n}`} onClick={() => addAfter(index)}><Plus /></button>}
              <span className="pr-num" aria-hidden="true">{block.list === 'bullet' ? '•' : n}</span>
              <Editable html={block.html} blockId={block.id} readOnly={readOnly} placeholder={index === 0 ? 'Write the first step, or type / for commands' : 'Type / for commands'} label={`Step ${n}`} onHtml={(html) => patch(block.id, { html })} onKeyDown={onKey(block, index)} />
            </div>
          );
        }
        return (
          <div key={block.id} className={`pr-block is-branch${isFresh ? ' is-fresh' : ''}`}>
            <div className="pr-brow is-lead">
              {readOnly ? null : <button type="button" className="pr-gutter-add" aria-label={`Add a step after step ${n}`} onClick={() => addAfter(index)}><Plus /></button>}
              <span className="pr-num" aria-hidden="true">{n}</span>
              <Editable html={block.html} blockId={`${block.id}:lead`} readOnly={readOnly} placeholder="What should it check? For example: whether the order can be fast-tracked" label={`Step ${n}`} onHtml={(html) => patch(block.id, { html })} onKeyDown={onKey(block, index)} />
            </div>
            {block.branches.map((b, bi) => (
              <div key={b.id} className={`pr-brow is-sub${isFresh ? ' is-fresh' : ''}`}>
                <span className="pr-num is-mono" aria-hidden="true">{`${n.replace('.', '')}.${bi + 1}.`}</span>
                <div className="pr-branch">
                  <header className="pr-bhead">
                    <span className="pr-bchip"><Fork /></span>
                    <b>{KIND_CAPS[b.kind]}</b>
                    {readOnly || b.end ? null : <button type="button" className="pr-endadd" onClick={() => updateBranch(block, b.id, { end: true })}>End here</button>}
                    {readOnly || block.branches.length <= 1 ? null : <button type="button" className="pr-bx" aria-label={`Remove ${KIND_LABEL[b.kind]} branch`} onClick={() => patch(block.id, { branches: block.branches.filter((x) => x.id !== b.id) } as Partial<Block>)}>×</button>}
                  </header>
                  {b.kind === 'else' ? null : (
                    <div className="pr-cbox">
                      <Editable className="pr-cbox-text" html={b.when ?? condSentence(b.cond)} blockId={`${block.id}:${b.id}:when`} readOnly={readOnly} placeholder="Describe the condition, for example: the request is urgent" label={`${KIND_LABEL[b.kind]} condition`} onHtml={(html) => updateBranch(block, b.id, { when: html })} onKeyDown={(event) => { if (event.key === '/') { event.preventDefault(); openFromCaret(); } }} />
                    </div>
                  )}
                  <ol className="pr-bsteps">
                    <li>
                      <span className="pr-num is-mono" aria-hidden="true">1.</span>
                      <Editable html={b.html} blockId={`${block.id}:${b.id}`} readOnly={readOnly} placeholder={b.kind === 'else' ? 'Otherwise, do this' : 'Then do this'} label={`${KIND_LABEL[b.kind]} branch`} onHtml={(html) => updateBranch(block, b.id, { html })} onKeyDown={(event) => { if (event.key === '/') { event.preventDefault(); openFromCaret(); } }} />
                    </li>
                    {b.end ? (
                      <li>
                        <span className="pr-num is-mono" aria-hidden="true">2.</span>
                        <button type="button" className="pr-end" disabled={readOnly} aria-label="End. Remove it" onClick={() => updateBranch(block, b.id, { end: false })}><span><Cross /></span>End</button>
                      </li>
                    ) : null}
                  </ol>
                </div>
              </div>
            ))}
            {readOnly ? null : (
              <div className="pr-badd">
                <button type="button" onClick={() => addBranch(block, 'elseif')}><Plus />Else if</button>
                {block.branches.some((b) => b.kind === 'else') ? null : <button type="button" onClick={() => addBranch(block, 'else')}><Plus />Else</button>}
              </div>
            )}
          </div>
        );
      })}
      {readOnly ? null : <button type="button" className="pr-addstep" onClick={() => addAfter(blocks.length - 1)}><Plus />Add a step</button>}
      {hit ? <TokenDetail key={`${hit.tone}:${hit.label}:${Math.round(hit.x)}:${Math.round(hit.y)}`} hit={hit} worker={worker} onClose={() => setHit(null)} /> : null}
      {menu ? <InsertMenu x={menu.x} y={menu.y} placement={menu.placement} onPick={applyPick} onAsk={ask} onClose={() => { setMenu(null); const line = savedLine(); if (line) { line.focus(); restoreSelection(); } }} /> : null}
    </div>
  );
});
