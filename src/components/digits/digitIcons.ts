/**
 * The gradient icon art (envelope, chat bubble, documents...) from the onboarding corridor,
 * applied here as every worker's avatar. Only 8 of the 17 Digit slugs have one; the rest keep
 * their Digit character (`DIGIT_SVG`) until matching art exists for them too.
 */
import conciergeIcon from '../../assets/workers/concierge.svg';
import resolverIcon from '../../assets/workers/resolver.svg';
import curatorIcon from '../../assets/workers/curator.svg';
import hardwareIcon from '../../assets/workers/hardware.svg';
import finderIcon from '../../assets/onboarding/workers/finder.png';
import cyclerIcon from '../../assets/onboarding/workers/cycler.png';
import vendorIcon from '../../assets/onboarding/workers/vendor.png';
import softwareIcon from '../../assets/workers/software.svg';
import myConciergeIcon from '../../assets/workers/my-concierge.svg';
import automationArchitectIcon from '../../assets/discover/automation-architect.svg';
import insightsFinderIcon from '../../assets/workers/insights-finder.svg';
import type { DigitSlug } from './digitSvg';

export const ICON_BY_SLUG: Partial<Record<DigitSlug, string>> = {
  concierge: conciergeIcon,
  'ticket-resolver': resolverIcon,
  'knowledge-curator': curatorIcon,
  'hardware-handler': hardwareIcon,
  'problem-finder': finderIcon,
  'asset-lifecycle-orchestrator': cyclerIcon,
  'vendor-coordinator': vendorIcon,
  'software-handler': softwareIcon,
};

/**
 * Icon art that belongs to one worker rather than to a Digit character. Freshworker has its own icon but no 3D Digit of its
 * own (it wears the Agent Enabler character where no icon is wanted), so its icon is looked up by worker id first.
 */
export const ICON_BY_WORKER: Record<string, string> = {
  mc: myConciergeIcon,
  'my-concierge': myConciergeIcon,
  // The Figma logo: a purple digit with two eyes.
  aa: automationArchitectIcon,
  architect: automationArchitectIcon,
  if: insightsFinderIcon,
  insights: insightsFinderIcon,
};

/**
 * The three colours of the worker icons (blue, purple, amber). A soft tint of the worker's own colour sits behind its icon in the crew cards, the tree and the list (not in the navigation).
 */
export const GLYPH_COLOR = { blue: '#0087FF', purple: '#A85DE5', amber: '#F29E0D', pink: '#F76EC6' } as const;
