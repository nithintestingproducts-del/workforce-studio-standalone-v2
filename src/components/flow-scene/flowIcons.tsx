import type { ReactElement } from 'react';

/*
  The icons the flows draw: channel and app logos, outcome icons, and the small marks on a ticket. Each one is a plain React component
  that fills the box it is placed in (width and height 100%). Brand logos keep their brand colours; the outline icons use the Dew ink.
  Generated from the designer's HTML once; edit here after that.
*/

const AgentIcon = (): ReactElement => (
  <svg viewBox="0 0 20 20" width="100%" height="100%" fill="none" stroke="#2B3640" strokeWidth={1.4} strokeLinecap="round" aria-hidden="true">
    <circle cx={10} cy={6.8} r={3.2} />
    <path d="M4 17c.7-3.3 2.9-5.1 6-5.1s5.3 1.8 6 5.1" />
    <path d="M4.2 7.5V6.6a5.8 5.8 0 0 1 11.6 0v.9" />
  </svg>
);

const ArticleIcon = (): ReactElement => (
  <svg viewBox="0 0 20 20" width="100%" height="100%" fill="none" stroke="currentColor" strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M10 5.5C8.4 4.3 6 3.8 3 4v11.5c3-.2 5.4.3 7 1.5 1.6-1.2 4-1.7 7-1.5V4c-3-.2-5.4.3-7 1.5z" />
    <path d="M10 5.5V17" />
  </svg>
);

const CatalogIcon = (): ReactElement => (
  <svg viewBox="0 0 20 20" width="100%" height="100%" fill="none" stroke="#2B3640" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x={3} y={3} width={6} height={6} rx={1.5} />
    <rect x={11} y={3} width={6} height={6} rx={1.5} />
    <rect x={3} y={11} width={6} height={6} rx={1.5} />
    <rect x={11} y={11} width={6} height={6} rx={1.5} />
  </svg>
);

const ConciergeIcon = (): ReactElement => (
  <svg viewBox="493.37 200.17 55.27 55.33" width="100%" height="100%" aria-hidden="true">
    <path fill="#0d86ff" d="M521 200.168H539.589C544.586 200.168 548.633 204.219 548.633 209.223V227.831C548.633 243.109 536.26 255.494 521 255.494C505.74 255.494 493.367 243.109 493.367 227.831C493.367 212.553 505.739 200.168 521 200.168Z" />
    <rect x={509.6} y={223.4} width={7.2} height={10} rx={2.6} fill="#fff" />
    <rect x={525.4} y={223.4} width={7.2} height={10} rx={2.6} fill="#fff" />
  </svg>
);

const FeedbackIcon = (): ReactElement => (
  <svg viewBox="0 0 20 20" width="100%" height="100%" fill="none" stroke="#2B3640" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6.5 9v7.5h-3V9z" />
    <path d="M6.5 9.3 9.6 3.5c1.2 0 2 1 1.8 2.1l-.5 2.6h4.6c1 0 1.8 1 1.5 2l-1.2 5c-.2.8-.9 1.3-1.7 1.3H6.5" />
  </svg>
);

const HardwareIcon = (): ReactElement => (
  <svg viewBox="0 0 55 45.06" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <path fill="#A85DE5" d="M14.23 0H40.76C44.92 0 48.29 3.37 48.29 7.53V36.32H6.70V7.53C6.70 3.37 10.07 0 14.23 0Z" />
    <path fill="#A85DE5" d="M3.76 34.79H51.23C53.31 34.79 55 36.48 55 38.56C55 42.14 52.09 45.05 48.50 45.05H6.49C2.90 45.05 0 42.14 0 38.56C0 36.48 1.68 34.79 3.76 34.79Z" />
    <rect x={15.00} y={15.86} width={8.22} height={9.89} rx={2.46} fill="#fff" />
    <rect x={31.77} y={15.86} width={8.22} height={9.89} rx={2.46} fill="#fff" />
  </svg>
);

const KnowledgeIcon = (): ReactElement => (
  <svg viewBox="0 0 20 20" width="100%" height="100%" fill="none" stroke="#2B3640" strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M10 5.5C8.4 4.3 6 3.8 3 4v11.5c3-.2 5.4.3 7 1.5 1.6-1.2 4-1.7 7-1.5V4c-3-.2-5.4.3-7 1.5z" />
    <path d="M10 5.5V17" />
  </svg>
);

const NewstarterIcon = (): ReactElement => (
  <svg viewBox="0 0 20 20" width="100%" height="100%" fill="none" stroke="#2B3640" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx={8.5} cy={6.5} r={3} />
    <path d="M3 16.5c.6-3.1 2.7-4.8 5.5-4.8 1.3 0 2.5.4 3.4 1.1" />
    <path d="M15 11.5v5M12.5 14h5" />
  </svg>
);

const NotesIcon = (): ReactElement => (
  <svg viewBox="0 0 20 20" width="100%" height="100%" fill="none" stroke="currentColor" strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x={4} y={3} width={12} height={14} rx={2} />
    <path d="M7 10.2 9 12.2l4-4.2" />
  </svg>
);

const PortalIcon = (): ReactElement => (
  <svg viewBox="0 0 16 16" width="100%" height="100%" aria-hidden="true">
    <path fillRule="evenodd" clipRule="evenodd" d="M11.0529 7.15877C11.2734 7.0699 11.5255 7.12184 11.6936 7.28999C11.8618 7.45842 11.9133 7.71104 11.8238 7.93162L9.10676 14.6307C9.01164 14.8647 8.7782 15.0125 8.52592 14.9992C8.27384 14.9857 8.05745 14.8144 7.98752 14.5718L7.18862 11.793L4.40982 10.9854C4.16758 10.9148 3.99619 10.6981 3.98335 10.4461C3.97059 10.1938 4.11975 9.96086 4.35386 9.86617L11.0529 7.15877ZM6.38296 10.3235L7.83411 10.7461L7.90455 10.7712C8.06563 10.8412 8.18914 10.9801 8.23839 11.1514L8.65231 12.5938L10.198 8.78263L6.38296 10.3235Z" fill="#2B3640" />
    <path fillRule="evenodd" clipRule="evenodd" d="M13.053 1.00006C14.1312 1.00026 15.0001 1.86898 15.0001 2.94715V12.0265C14.9999 13.1044 14.131 13.9734 13.053 13.9736H11.8576C11.5305 13.9734 11.2654 13.7073 11.2652 13.3802C11.2653 13.0531 11.5304 12.788 11.8576 12.7878H13.053C13.4762 12.7876 13.8141 12.4496 13.8143 12.0265V5.56482H2.18485V12.0265C2.18511 12.4498 2.52279 12.7878 2.94613 12.7878H5.31679C5.64392 12.788 5.91001 13.0531 5.91018 13.3802C5.90992 13.7073 5.64386 13.9734 5.31679 13.9736H2.94613C1.86799 13.9736 1.00026 13.1046 1 12.0265V2.94715C1 1.86886 1.86783 1.00006 2.94613 1.00006H13.053ZM2.94613 2.18588C2.52263 2.18588 2.18485 2.52366 2.18485 2.94715V4.37997H13.8143V2.94715C13.8143 2.52378 13.4764 2.18607 13.053 2.18588H2.94613Z" fill="#2B3640" />
  </svg>
);

const ReplyIcon = (): ReactElement => (
  <svg viewBox="0 0 20 20" width="100%" height="100%" fill="none" stroke="currentColor" strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M16.5 10.5c0 3-2.9 5.3-6.5 5.3-.9 0-1.8-.1-2.6-.4L4 16.5l1-3.1C4 12.4 3.5 11.5 3.5 10.5c0-3 2.9-5.3 6.5-5.3s6.5 2.3 6.5 5.3z" />
  </svg>
);

const ResolvedIcon = (): ReactElement => (
  <svg viewBox="0 0 20 20" width="100%" height="100%" fill="none" stroke="#2B3640" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx={10} cy={10} r={7} />
    <path d="M6.9 10.2 9 12.3l4.2-4.4" />
  </svg>
);

const ResolverIcon = (): ReactElement => (
  <svg viewBox="0 0 55 41.32" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <path fill="#0087FF" d="M48.1589 22.5348V18.7677C48.1589 16.0253 50.379 13.8027 53.1185 13.8027C54.1571 13.8027 55 12.9589 55 11.9192V7.53428C55 3.37543 51.6284 0.00012207 47.474 0.00012207H7.526C3.37165 0.00012207 0 3.37543 0 7.53428V11.9267C0 12.9664 0.842912 13.8102 1.8815 13.8102C4.66612 13.8102 6.92392 16.0705 6.92392 18.8581V22.467C6.92392 25.2546 4.66612 27.5149 1.8815 27.5149C0.842912 27.5149 0 28.3587 0 29.3984V33.7908C0 37.9497 3.37165 41.325 7.526 41.325H47.474C51.6284 41.325 55 37.9497 55 33.7908V29.4059C55 28.3662 54.1571 27.5224 53.1185 27.5224C50.379 27.5224 48.1589 25.2998 48.1589 22.5574V22.5348Z" />
    <rect x={15.02} y={15.71} width={8.12} height={9.78} rx={2.44} fill="#fff" />
    <rect x={31.78} y={15.71} width={8.12} height={9.78} rx={2.44} fill="#fff" />
  </svg>
);

const ScheduleIcon = (): ReactElement => (
  <svg viewBox="0 0 20 20" width="100%" height="100%" fill="none" stroke="#2B3640" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x={3} y={4} width={14} height={13} rx={2.5} />
    <path d="M3 8h14M7 2.5v3M13 2.5v3" />
  </svg>
);

const SlackIcon = (): ReactElement => (
  <svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true">
    <path fill="#E01E5A" d="M5.042 15.165a2.528 2.528 0 0 1-2.52 2.523A2.528 2.528 0 0 1 0 15.165a2.527 2.527 0 0 1 2.522-2.52h2.52v2.52zM6.313 15.165a2.527 2.527 0 0 1 2.521-2.52 2.527 2.527 0 0 1 2.521 2.52v6.313A2.528 2.528 0 0 1 8.834 24a2.528 2.528 0 0 1-2.521-2.522v-6.313z" />
    <path fill="#36C5F0" d="M8.834 5.042a2.528 2.528 0 0 1-2.521-2.52A2.528 2.528 0 0 1 8.834 0a2.528 2.528 0 0 1 2.521 2.522v2.52H8.834zM8.834 6.313a2.528 2.528 0 0 1 2.521 2.521 2.528 2.528 0 0 1-2.521 2.521H2.522A2.528 2.528 0 0 1 0 8.834a2.528 2.528 0 0 1 2.522-2.521h6.312z" />
    <path fill="#2EB67D" d="M18.956 8.834a2.528 2.528 0 0 1 2.522-2.521A2.528 2.528 0 0 1 24 8.834a2.528 2.528 0 0 1-2.522 2.521h-2.522V8.834zM17.688 8.834a2.528 2.528 0 0 1-2.523 2.521 2.527 2.527 0 0 1-2.52-2.521V2.522A2.527 2.527 0 0 1 15.165 0a2.528 2.528 0 0 1 2.523 2.522v6.312z" />
    <path fill="#ECB22E" d="M15.165 18.956a2.528 2.528 0 0 1 2.523 2.522A2.528 2.528 0 0 1 15.165 24a2.527 2.527 0 0 1-2.52-2.522v-2.522h2.52zM15.165 17.688a2.527 2.527 0 0 1-2.52-2.523 2.526 2.526 0 0 1 2.52-2.52h6.313A2.527 2.527 0 0 1 24 15.165a2.528 2.528 0 0 1-2.522 2.523h-6.313z" />
  </svg>
);

const SofthandlerIcon = (): ReactElement => (
  <svg viewBox="0 0 16 14" width="100%" height="100%" aria-hidden="true">
    <rect width={16} height={14} rx={5.2} fill="#A65FE5" />
    <rect x={4.6} y={5.6} width={2.4} height={2.9} rx={.9} fill="#fff" />
    <rect x={9.5} y={5.6} width={2.4} height={2.9} rx={.9} fill="#fff" />
  </svg>
);

const SoftwareIcon = (): ReactElement => (
  <svg viewBox="0 0 55 48.1" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <path fill="#A85DE5" d="M17.24 0H37.74C47.26 0 55 7.72 55 17.25V33.04C55 41.35 48.25 48.09 39.94 48.09H15.05C6.74 48.09 0 41.35 0 33.04V17.25C0 7.73 7.72 0 17.25 0H17.24Z" />
    <rect x={15.73} y={16.99} width={8.22} height={9.88} rx={2.46} fill="#fff" />
    <rect x={32.49} y={16.99} width={8.22} height={9.88} rx={2.46} fill="#fff" />
  </svg>
);

const SummaryIcon = (): ReactElement => (
  <svg viewBox="0 0 20 20" width="100%" height="100%" fill="none" stroke="currentColor" strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x={4} y={3} width={12} height={14} rx={2} />
    <path d="M7 7h6M7 10h6M7 13h3.5" />
  </svg>
);

const TeamIcon = (): ReactElement => (
  <svg viewBox="0 0 20 20" width="100%" height="100%" fill="none" stroke="#2B3640" strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx={7.5} cy={7} r={2.8} />
    <path d="M2.5 16c.5-2.8 2.4-4.3 5-4.3s4.5 1.5 5 4.3" />
    <circle cx={13.8} cy={6.3} r={2.2} />
    <path d="M13.6 10.9c2 .1 3.4 1.4 3.9 3.6" />
  </svg>
);

const TeamsIcon = (): ReactElement => (
  <svg viewBox="0 0 17 18" width="100%" height="100%" aria-hidden="true">
    <circle cx={12.3} cy={3.4} r={2.3} fill="#7B83EB" />
    <rect x={9.2} y={6.4} width={7.4} height={7.6} rx={2} fill="#5059C9" />
    <rect x={.4} y={4.6} width={11.2} height={12.2} rx={2.2} fill="#6B5BDC" />
    <path d="M3.6 8.6h5v1.3H6.7v5H5.4v-5H3.6z" fill="#fff" />
  </svg>
);

const ThumbIcon = (): ReactElement => (
  <svg viewBox="0 0 16 16" width="100%" height="100%" fill="none" stroke="currentColor" strokeWidth={1.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4.6 7.2v6.3H2.3V7.2z" />
    <path d="M4.6 7.4 7.3 2.6c1 0 1.7.8 1.5 1.8l-.4 2.1h3.9c.9 0 1.5.8 1.3 1.7l-1 4.2c-.2.6-.7 1.1-1.4 1.1H4.6" />
  </svg>
);

const WorkerIcon = (): ReactElement => (
  <svg viewBox="0 0 16 16" width="100%" height="100%" aria-hidden="true">
    <circle cx={8} cy={8} r={8} fill="currentColor" />
    <rect x={5.2} y={6.6} width={1.6} height={2.8} rx={.6} fill="#fff" />
    <rect x={9.2} y={6.6} width={1.6} height={2.8} rx={.6} fill="#fff" />
  </svg>
);


/* Outcome and ticket icons that take the colour of the text around them (an ending's icon is grey until it lights up). */
const CheckIcon = (): ReactElement => (
  <svg viewBox="0 0 20 20" width="100%" height="100%" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx={10} cy={10} r={7.5} />
    <path d="M6.8 10.2 9 12.4l4.3-4.6" />
  </svg>
);

const PersonIcon = (): ReactElement => (
  <svg viewBox="0 0 16 16" width="100%" height="100%" fill="none" stroke="currentColor" strokeWidth={1.1} strokeLinecap="round" aria-hidden="true">
    <circle cx={8} cy={5.6} r={2.9} />
    <path d="M2.8 14c.6-2.9 2.6-4.5 5.2-4.5s4.6 1.6 5.2 4.5" />
  </svg>
);

const PeopleIcon = (): ReactElement => (
  <svg viewBox="0 0 20 20" width="100%" height="100%" fill="none" stroke="currentColor" strokeWidth={1.3} strokeLinecap="round" aria-hidden="true">
    <circle cx={7.5} cy={7} r={2.8} />
    <path d="M2.5 16c.5-2.8 2.4-4.3 5-4.3s4.5 1.5 5 4.3" />
    <circle cx={13.8} cy={6.3} r={2.2} />
    <path d="M13.6 10.9c2 .1 3.4 1.4 3.9 3.6" />
  </svg>
);

const BoxIcon = (): ReactElement => (
  <svg viewBox="0 0 20 20" width="100%" height="100%" fill="none" stroke="currentColor" strokeWidth={1.3} strokeLinejoin="round" aria-hidden="true">
    <path d="M3 6.5 10 3l7 3.5v7L10 17l-7-3.5z" />
    <path d="M3 6.5 10 10l7-3.5M10 10v7" />
  </svg>
);

const BookIcon = (): ReactElement => (
  <svg viewBox="0 0 20 20" width="100%" height="100%" fill="none" stroke="currentColor" strokeWidth={1.3} strokeLinejoin="round" aria-hidden="true">
    <path d="M10 5.5C8.4 4.3 6 3.8 3 4v11.5c3-.2 5.4.3 7 1.5 1.6-1.2 4-1.7 7-1.5V4c-3-.2-5.4.3-7 1.5z" />
    <path d="M10 5.5V17" />
  </svg>
);

export type FlowIconKey = 'book' | 'box' | 'check' | 'people' | 'person' | 'agent' | 'article' | 'catalog' | 'concierge' | 'feedback' | 'hardware' | 'knowledge' | 'newstarter' | 'notes' | 'portal' | 'reply' | 'resolved' | 'resolver' | 'schedule' | 'slack' | 'softhandler' | 'software' | 'summary' | 'team' | 'teams' | 'thumb' | 'worker';

/** Every icon a flow can name, by key. */
export const FLOW_ICONS: Record<FlowIconKey, () => ReactElement> = {
  book: BookIcon,
  box: BoxIcon,
  check: CheckIcon,
  people: PeopleIcon,
  person: PersonIcon,
  agent: AgentIcon,
  article: ArticleIcon,
  catalog: CatalogIcon,
  concierge: ConciergeIcon,
  feedback: FeedbackIcon,
  hardware: HardwareIcon,
  knowledge: KnowledgeIcon,
  newstarter: NewstarterIcon,
  notes: NotesIcon,
  portal: PortalIcon,
  reply: ReplyIcon,
  resolved: ResolvedIcon,
  resolver: ResolverIcon,
  schedule: ScheduleIcon,
  slack: SlackIcon,
  softhandler: SofthandlerIcon,
  software: SoftwareIcon,
  summary: SummaryIcon,
  team: TeamIcon,
  teams: TeamsIcon,
  thumb: ThumbIcon,
  worker: WorkerIcon,
};
