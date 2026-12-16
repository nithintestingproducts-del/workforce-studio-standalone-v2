import { Icon } from '@freshworks/dew-components';

/** The line the live Overview and Performance pages carry until they are final. */
export const CONCEPT_TEXT = 'This page is a concept till now. Work in progress to make it better.';

/** A large banner at the top of a live worker page: it says the page is a concept and still being worked on. */
export function ConceptBanner() {
  return (
    <aside className="wl-concept" role="note" aria-label="Concept page">
      <span className="wl-concept-ic" aria-hidden="true"><Icon name="BulbIdea" size="lg" color="currentColor" /></span>
      <p>{CONCEPT_TEXT}</p>
    </aside>
  );
}
