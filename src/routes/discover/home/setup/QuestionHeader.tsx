import type { ReactNode } from 'react';

export interface QuestionHeaderProps {
  letter: string;
  title: string;
  lead: string;
  /** Sits at the right end of the header (the set-up counter). */
  aside?: ReactNode;
}

/** A lettered question (A to C) in the go-live path: an h3 with a one-line description. */
export function QuestionHeader({ letter, title, lead, aside }: QuestionHeaderProps) {
  return (
    <header className="ps-pq">
      <span className="ps-pq__chip" aria-hidden="true">
        {letter}
      </span>
      <div className="ps-pq__text">
        <h3>{title}</h3>
        <p>{lead}</p>
      </div>
      {aside}
    </header>
  );
}
