import type { ReactNode } from 'react';
import './before.css';

export type HomeHeroProps = {
  /** "Welcome, {name}" before launch; "Your crew gave back {n} hours" after. */
  title: ReactNode;
  subtitle?: string;
  /** Optional trailing content, such as the period toggle. */
  aside?: ReactNode;
};

/** The Home greeting. Plain on the page surface: the wash cards below carry the weight. */
export function HomeHero({ title, subtitle, aside }: HomeHeroProps) {
  return (
    <header className="ovw-hero">
      <div className="ovw-hero-copy">
        <h1>{title}</h1>
        {subtitle ? <p>{subtitle}</p> : null}
      </div>
      {aside ? <div className="ovw-hero-aside">{aside}</div> : null}
    </header>
  );
}
