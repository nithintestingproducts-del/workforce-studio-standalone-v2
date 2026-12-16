import { useLayoutEffect, useRef, type KeyboardEvent } from 'react';

/**
 * One editable line. Its HTML is set from outside only when it differs from what is in the box, so typing never moves the caret, while a change
 * from outside (the assistant writing a step) still shows. Tokens inside it are `contenteditable="false"` spans and are deleted whole.
 */
export function Editable({ html, onHtml, onKeyDown, placeholder, readOnly, className = '', blockId, label }: {
  html: string; onHtml: (html: string) => void; onKeyDown?: (event: KeyboardEvent<HTMLDivElement>) => void; placeholder?: string; readOnly?: boolean; className?: string; blockId?: string; label?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { if (ref.current && ref.current.innerHTML !== html) ref.current.innerHTML = html; }, [html]);
  return (
    <div
      ref={ref}
      role="textbox"
      aria-multiline="true"
      aria-label={label ?? placeholder ?? 'Skill text'}
      aria-readonly={readOnly || undefined}
      className={`pr-line ${className}`}
      contentEditable={!readOnly}
      suppressContentEditableWarning
      spellCheck
      data-placeholder={placeholder}
      data-block={blockId}
      onInput={(event) => onHtml(event.currentTarget.innerHTML)}
      onKeyDown={onKeyDown}
    />
  );
}
