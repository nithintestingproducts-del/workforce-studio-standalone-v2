import { useDiscoverMaybe } from '../DiscoverShell';
import { currentStage } from '../home/overview/devStages';

/**
 * What the post-live pages (Overview, Monitor, Value) should show, from the demo card's state.
 * `live`: steady and healthy. `issue`: live, with something wrong: SLA breaches, a worker slipping, more work landing on a Human.
 * Setup is not a scenario here: in Setup these pages say "Switch to live" instead (see LiveGate).
 * Outside the shell (tests, previews) there is no card, so it is `live`.
 */
export type Scenario = 'live' | 'issue';

export function useScenario(): Scenario {
  const shell = useDiscoverMaybe();
  if (!shell) return 'live';
  return currentStage(shell.home.mode, shell.overview) === 'issue' ? 'issue' : 'live';
}

/**
 * The Issue story, so every page tells the same one. Use these as anchors and scale the rest of each page to match.
 *  - Health 72 (Watch) becomes 54 (At risk); 2 things need you becomes 4.
 *  - 10 tickets past SLA becomes 23 (of 31 open), 12 of them with no owner.
 *  - Solved by digital workers 42% becomes 31% (target 35%); CSAT 83% becomes 71%; handed to a Human 46% becomes 58%.
 *  - Ticket Resolver is the one slipping (its solved rate and quality fall); Software Handler and Hardware Handler are steady.
 *  - Value: capacity created 114 hrs becomes 71 hrs (down 18% on the 7 days before); MTTR 2.1 hrs becomes 3.9 hrs (still 48% faster than humans at 7.5 hrs).
 */
export const ISSUE_STORY = {
  health: 54, needYou: 4, pastSla: 23, openHandedToHuman: 31, unowned: 12,
  solvedPct: 31, solvedTarget: 35, csat: 71, handedPct: 58, slipping: 'ticket-resolver',
  capacityHrs: 71, capacityDeltaPct: -18, mttrHrs: 3.9, humansMttrHrs: 7.5,
} as const;
