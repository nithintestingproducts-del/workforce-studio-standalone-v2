/**
 * Digit character art, inlined as raw SVG strings.
 *
 * These are build-time, repo-owned assets (`src/assets/digits/*.svg`) with no user-input path,
 * which is why rendering them with `dangerouslySetInnerHTML` is acceptable here. URL-style SVG
 * imports (`import x from './a.svg'`) remain the default everywhere else in the repo; the art is
 * inlined only so the eyes can blink (CSS cannot reach into an `<img>`).
 */
export const DIGIT_SLUGS = [
  'concierge',
  'ticket-resolver',
  'knowledge-curator',
  'software-handler',
  'hardware-handler',
  'incident-resolver',
  'problem-finder',
  'asset-lifecycle-orchestrator',
  'case-resolver',
  'catalog-curator',
  'change-planner',
  'agent-enabler',
  'service-mapper',
  'incident-orchestrator',
  'infrastructure-advisor',
  'journey-maker',
  'onboarding-navigator',
  'portfolio-optimizer',
  'release-orchestrator',
  'signal-orchestrator',
  'workspace-planner',
  'vendor-coordinator',
] as const;

export type DigitSlug = (typeof DIGIT_SLUGS)[number];

const RAW = import.meta.glob('../../assets/digits/*.svg', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

/** Drops `width`/`height` from the root tag only, so CSS sizes the art; tags the eyes for the blink. */
function normalise(svg: string): string {
  return svg
    .replace(/<svg[^>]*>/, (root) => root.replace(/\s(width|height)="[^"]*"/g, ''))
    // The eye colour in the source art; matched here, never styled by hex in CSS.
    .replace(/<ellipse(?=[^>]*fill="#12344D")/g, '<ellipse class="wa-eye"');
}

function load(slug: DigitSlug): string {
  const raw = RAW[`../../assets/digits/${slug}.svg`];
  if (raw === undefined) throw new Error(`Missing digit art: src/assets/digits/${slug}.svg`);
  return normalise(raw);
}

/** Normalised once at module load. */
export const DIGIT_SVG = Object.fromEntries(DIGIT_SLUGS.map((slug) => [slug, load(slug)])) as Record<
  DigitSlug,
  string
>;
