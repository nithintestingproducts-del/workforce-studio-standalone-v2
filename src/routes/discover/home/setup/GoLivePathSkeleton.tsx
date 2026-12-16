import './setup-path.css';
import './setup-path-relay.css';
import './setup-path-skeleton.css';

const ROWS = [0, 1, 2];

/** Same blocks and heights as the loaded path: heading, lead, A (the relay), B (three set-up rows). */
function QuestionSkeleton() {
  return (
    <div className="ps-pq">
      <span className="ps-skeleton ps-pq__chip" />
      <div className="ps-pq__text">
        <span className="ps-skeleton ps-path-sk ps-path-sk--h3" />
        <span className="ps-skeleton ps-path-sk ps-path-sk--color-boundary-border-mildest" />
      </div>
    </div>
  );
}

export function GoLivePathSkeleton() {
  return (
    <section className="ps-chapter ps-path" aria-hidden="true">
      <div className="ps-chapter__head">
        <span className="ps-skeleton ps-chapter__num" />
        <span className="ps-skeleton ps-path-sk ps-path-sk--eyebrow" />
      </div>
      <span className="ps-skeleton ps-path-sk ps-path-sk--title" />
      <span className="ps-skeleton ps-path-sk ps-path-sk--lead" />

      <QuestionSkeleton />
      <div className="ps-skeleton ps-path-sk ps-path-sk--relay" />
      <QuestionSkeleton />
      <div className="ps-card ps-path-sk--cfg">
        {ROWS.map((i) => (
          <div key={i} className="ps-skeleton ps-path-sk ps-path-sk--row" />
        ))}
      </div>
    </section>
  );
}
