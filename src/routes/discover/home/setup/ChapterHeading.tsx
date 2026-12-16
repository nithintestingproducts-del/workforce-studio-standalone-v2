import type { ChapterCopy } from './types';

export interface ChapterHeadingProps {
  copy: ChapterCopy;
  /** The h2 id: the section points at it with aria-labelledby. */
  titleId: string;
  /** Lets a jump link move focus to the heading (tabIndex -1: focusable by script, not by Tab). */
  focusable?: boolean;
}

/** The top of a chapter: numbered chip, eyebrow, the h2 and one lead line. */
export function ChapterHeading({ copy, titleId, focusable = false }: ChapterHeadingProps) {
  return (
    <>
      <div className="ps-chapter__head">
        <span className="ps-chapter__num" aria-hidden="true">
          {copy.number}
        </span>
        <p className="ps-eyebrow">{copy.eyebrow}</p>
      </div>
      <h2 id={titleId} className="ps-chapter__title" tabIndex={focusable ? -1 : undefined}>
        {copy.title}
      </h2>
      <p className="ps-chapter__lead">{copy.lead}</p>
    </>
  );
}
