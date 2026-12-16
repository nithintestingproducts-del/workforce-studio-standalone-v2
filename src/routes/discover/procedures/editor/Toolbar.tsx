import { useRef, useState, type RefObject } from 'react';
import { IconButton, TextButton } from '@freshworks/dew-components';
import { saveSelection } from './caret';
import type { EditorApi } from './BlockEditor';

/**
 * The floating bar at the foot of the page: Insert (the same menu as "/") and Formatting (bold, italic, underline, two heading sizes, the two
 * kinds of list). Its buttons never take the caret away from the line being written, so what they do lands where the cursor was.
 */
const keep = (event: { preventDefault: () => void }) => event.preventDefault();
const U = () => <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M4.5 3v4.5a3.5 3.5 0 0 0 7 0V3M3.5 13.5h9" /></svg>;
const H = ({ n }: { n: 1 | 2 }) => <span className="pr-h" aria-hidden="true">H<sub>{n}</sub></span>;

export function Toolbar({ api, disabled }: { api: RefObject<EditorApi>; disabled?: boolean }) {
  const [format, setFormat] = useState(false);
  const insert = useRef<HTMLSpanElement>(null);
  const openInsert = () => {
    saveSelection();
    const rect = insert.current?.getBoundingClientRect();
    if (rect) api.current?.openMenu(rect.left, rect.top - 6, 'above');
  };
  const run = (command: Parameters<EditorApi['format']>[0]) => api.current?.format(command);
  return (
    <div className="pr-toolbar" role="toolbar" aria-label="Insert and formatting" onMouseDown={keep}>
      {format ? (
        <div className="pr-fmt" role="group" aria-label="Formatting">
          <IconButton size="default" withBackground={false} iconName="Bold" aria-label="Bold" onClick={() => run('bold')} />
          <IconButton size="default" withBackground={false} iconName="Italic" aria-label="Italic" onClick={() => run('italic')} />
          <button type="button" className="pr-fmt-b" aria-label="Underline" onClick={() => run('underline')}><U /></button>
          <i aria-hidden="true" />
          <button type="button" className="pr-fmt-b" aria-label="Heading 1" onClick={() => run('h1')}><H n={1} /></button>
          <button type="button" className="pr-fmt-b" aria-label="Heading 2" onClick={() => run('h2')}><H n={2} /></button>
          <i aria-hidden="true" />
          <IconButton size="default" withBackground={false} iconName="FormattingNumber" aria-label="Numbered list" onClick={() => run('ol')} />
          <IconButton size="default" withBackground={false} iconName="Bullets" aria-label="Bulleted list" onClick={() => run('ul')} />
        </div>
      ) : null}
      <span ref={insert}><TextButton variant="secondary" size="default" type="button" prefixIcon="CirclePlus" suffixIcon="ChevronUp" aria-haspopup="menu" disabled={disabled} onClick={openInsert}>Insert</TextButton></span>
      <TextButton variant="secondary" size="default" type="button" prefixIcon="Formating" suffixIcon="ChevronUp" aria-expanded={format} disabled={disabled} onClick={() => setFormat((v) => !v)}>Formatting</TextButton>
    </div>
  );
}
