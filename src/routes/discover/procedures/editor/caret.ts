/*
  Small helpers for the block editor: remember where the caret was before a menu took the focus, put it back, and drop some HTML in
  at that spot. execCommand is deprecated but is the one call every browser still honours for editing inside a contenteditable.
*/
let saved: Range | null = null;

export const saveSelection = () => {
  const selection = window.getSelection();
  saved = selection && selection.rangeCount ? selection.getRangeAt(0).cloneRange() : null;
};

export const restoreSelection = () => {
  if (!saved) return false;
  const selection = window.getSelection();
  selection?.removeAllRanges();
  selection?.addRange(saved);
  return true;
};

/** The line (a contenteditable) the saved caret sits in, so a menu can put focus back in it. */
export const savedLine = (): HTMLElement | null => {
  const node = saved?.startContainer;
  const element = node instanceof Element ? node : node?.parentElement;
  return element?.closest<HTMLElement>('[contenteditable="true"]') ?? null;
};

export const insertHtmlAtCaret = (html: string): boolean => {
  const line = savedLine();
  if (!line) return false;
  line.focus();
  restoreSelection();
  // A space after the token so typing carries on beside it, not inside it.
  return document.execCommand('insertHTML', false, `${html}&nbsp;`);
};

/** Where the caret is on screen, for placing a menu under it. Falls back to the line itself for an empty one. */
export const caretRect = (): { left: number; top: number; bottom: number } => {
  const selection = window.getSelection();
  const range = selection && selection.rangeCount ? selection.getRangeAt(0).cloneRange() : null;
  if (range) {
    range.collapse(true);
    const rect = range.getClientRects()[0] ?? range.getBoundingClientRect();
    if (rect && (rect.width || rect.height || rect.top)) return { left: rect.left, top: rect.top, bottom: rect.bottom };
    const host = (range.startContainer instanceof Element ? range.startContainer : range.startContainer.parentElement)?.getBoundingClientRect();
    if (host) return { left: host.left, top: host.top, bottom: host.bottom };
  }
  return { left: 200, top: 200, bottom: 224 };
};

export const placeCaretAtEnd = (element: HTMLElement) => {
  element.focus();
  const range = document.createRange();
  range.selectNodeContents(element);
  range.collapse(false);
  const selection = window.getSelection();
  selection?.removeAllRanges();
  selection?.addRange(range);
};
