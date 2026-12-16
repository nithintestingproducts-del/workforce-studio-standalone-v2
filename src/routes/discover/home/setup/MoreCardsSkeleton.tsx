import './setup-more.css';
import './setup-path-skeleton.css';

const CARDS = [0, 1, 2];

/** Same blocks and heights as chapter 3: heading, lead, three cards. */
export function MoreCardsSkeleton() {
  return (
    <section className="ps-chapter ps-more" aria-hidden="true">
      <div className="ps-chapter__head">
        <span className="ps-skeleton ps-chapter__num" />
        <span className="ps-skeleton ps-path-sk ps-path-sk--eyebrow" />
      </div>
      <span className="ps-skeleton ps-path-sk ps-path-sk--title ps-path-sk--title2" />
      <span className="ps-skeleton ps-path-sk ps-path-sk--lead" />
      <div className="ps-more__list">
        {CARDS.map((i) => (
          <div key={i} className="ps-skeleton ps-path-sk ps-path-sk--more" />
        ))}
      </div>
    </section>
  );
}
