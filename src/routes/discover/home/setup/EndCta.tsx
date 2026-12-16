import './setup-endcta.css';

export interface EndCtaProps {
  /** COPY.endCta */
  title: string;
  body: string;
  action: string;
  onStart: () => void;
}

/** The closing call to action: a dark card and one primary button. */
export function EndCta({ title, body, action, onStart }: EndCtaProps) {
  return (
    <section className="ps-endcta" aria-labelledby="ps-endcta-title">
      <div>
        <h2 id="ps-endcta-title" className="ps-endcta__title">
          {title}
        </h2>
        <p className="ps-endcta__body">{body}</p>
      </div>
      <button type="button" className="ps-btn ps-btn--primary ps-btn--lg ps-endcta__btn" onClick={onStart}>
        {action}
      </button>
    </section>
  );
}
