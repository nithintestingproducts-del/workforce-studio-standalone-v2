import freshservice from '../../../assets/discover/logo-freshservice.svg';
import freddy from '../../../assets/discover/freddy-ai.svg';
import copilot from '../../../assets/discover/logo-freddy-copilot.svg';
import entra from '../../../assets/discover/logo-entra.svg';
import intune from '../../../assets/discover/logo-intune.svg';
import workday from '../../../assets/discover/logo-workday.svg';
import slack from '../../../assets/discover/logo-slack.png';
import teams from '../../../assets/discover/logo-teams.png';
import asana from '../../../assets/discover/logo-asana.svg';
import atlassian from '../../../assets/discover/logo-atlassian.svg';
import datadog from '../../../assets/discover/logo-datadog.svg';
import azureDevops from '../../../assets/discover/logo-azure-devops.svg';
import jira from '../../../assets/discover/logo-jira.svg';
import okta from '../../../assets/discover/logo-okta.svg';
import exchange from '../../../assets/discover/logo-exchange.svg';
import box from '../../../assets/discover/logo-box.svg';
import calendly from '../../../assets/discover/logo-calendly.svg';
import github from '../../../assets/discover/logo-github.svg';
import gmail from '../../../assets/discover/logo-gmail.svg';
import gcal from '../../../assets/discover/logo-google-calendar.svg';
import zoom from '../../../assets/discover/logo-zoom.svg';
import confluence from '../../../assets/onboarding/source-confluence.png';
import drive from '../../../assets/onboarding/source-drive.png';
import notion from '../../../assets/onboarding/source-notion.png';
import torii from '../../../assets/discover/logo-torii.svg';
import m365 from '../../../assets/discover/logo-m365.svg';

/** Logos we have as files. Everything else gets a glyph or its initials. */
const LOGOS: [RegExp, string][] = [
  [/Copilot|^Freshservice AI$/, copilot],
  [/^Freddy/, freddy],
  [/^Freshservice/, freshservice],
  // The workflows a skill runs are Freshservice's own, so the card wears the Freshservice logo.
  [/^FS /, freshservice],
  [/Entra/, entra],
  [/Intune/, intune],
  [/Workday/, workday],
  [/Slack/, slack],
  [/Teams/, teams],
  [/Zoom/, zoom],
  [/Asana/, asana],
  [/Atlassian/, atlassian],
  [/Datadog/, datadog],
  [/Azure DevOps/, azureDevops],
  [/Jira/, jira],
  [/Okta/, okta],
  [/Exchange/, exchange],
  [/^Box$/, box],
  [/Calendly/, calendly],
  [/Github/i, github],
  [/Gmail/, gmail],
  [/Google Calendar/, gcal],
  [/SharePoint/, m365],
  [/Confluence/, confluence],
  [/Google Drive/, drive],
  [/Notion/, notion],
  [/^Torii$/, torii],
];

/*
  Shapes we reuse. A tool with no logo file still gets a mark that says what kind of tool it is:
  every identity tool wears the person, every device tool the laptop, every chat tool the bubble.
  The brand tint tells them apart, so no two look alike and none pretends to be a real logo.
*/
const PERSON = 'M8 3a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5M3 14c.4-3 2.4-4.5 5-4.5s4.6 1.5 5 4.5';
const LAPTOP = 'M3 4h10v7H3zM6 14h4M8 11v3';
const BUBBLE = 'M3 4.5h10v6H8.5L5.5 13v-2.5H3z';

/** Small line glyphs for tools that are a kind of thing rather than a brand. */
const GLYPHS: [RegExp, string][] = [
  // Identity and device tools we have no logo file for.
  [/^(Okta|JumpCloud|OneLogin|BambooHR|Google Workspace)$/, PERSON],
  [/^(Jamf|Kandji|Workspace ONE|Hexnode|Microsoft SCCM)$/, LAPTOP],
  [/^(Google Chat)$/, BUBBLE],
  [/^Knowledge$/, 'M3 3h5a2 2 0 0 1 2 2v9a2 2 0 0 0-2-2H3zM13 3H8'],
  [/directory/i, 'M8 3a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5M3 14c.4-3 2.4-4.5 5-4.5s4.6 1.5 5 4.5'],
  [/Device/i, 'M3 4h10v7H3zM6 14h4M8 11v3'],
  [/website/i, 'M8 2a6 6 0 1 0 0 12A6 6 0 0 0 8 2M2 8h12M8 2c2 2 2 10 0 12M8 2c-2 2-2 10 0 12'],
  [/^Email$/, 'M2.5 4.5h11v7h-11zM2.5 5l5.5 4 5.5-4'],
  [/portal/i, 'M2.5 3.5h11v9h-11zM2.5 6.5h11M5 9.5h3'],
  [/Upload/i, 'M8 11V3M5 6l3-3 3 3M3 13h10'],
];

/** Brand colours for the app marks. Unknown apps get a neutral one. */
const BRAND: [RegExp, string, string][] = [
  [/^Freshservice|^Freddy|^FS /, '#0b6e4f', '#e3f4ec'],
  [/Entra|Intune/, '#0b62d6', '#e6f0ff'],
  [/Okta/, '#1d4ed8', '#e6eeff'],
  [/Google/, '#b3261e', '#fdecea'],
  [/Workday/, '#c2410c', '#fff1e6'],
  [/Jamf|Kandji/, '#b4234f', '#fde8ee'],
  [/Slack/, '#a3135f', '#fdeaf3'],
  [/Teams/, '#4b3fbf', '#eceafb'],
  [/JumpCloud/, '#1d6fa5', '#e6f2fa'],
  [/OneLogin/, '#0f766e', '#e6f4f2'],
  [/BambooHR/, '#4d7c0f', '#f0f6e6'],
  [/Workspace ONE|Hexnode/, '#5b21b6', '#f0eafb'],
  [/SCCM/, '#0b62d6', '#e6f0ff'],
];

const initials = (app: string) =>
  app.replace(/^Freshservice\s*/, 'F ').split(/\s+/).filter(Boolean).map((word) => word[0]).join('').slice(0, 2).toUpperCase();

/** The logo file for an app, when we have one. Used where a mark is drawn as plain HTML, such as inside the skill text. */
export const appLogo = (app: string): string | undefined => LOGOS.find(([re]) => re.test(app))?.[1];

/** A small mark for an app. Dashed amber while nothing fills the need yet; the name shows on hover and to screen readers. */
export function AppMark({ app, filled = true }: { app: string; filled?: boolean }) {
  const [, fg, bg] = BRAND.find(([re]) => re.test(app)) ?? [null, '#475569', '#eef1f5'];
  const label = filled ? app : `${app}, not connected yet`;
  const logo = filled ? LOGOS.find(([re]) => re.test(app))?.[1] : undefined;
  const glyph = filled && !logo ? GLYPHS.find(([re]) => re.test(app))?.[1] : undefined;
  if (logo) return <span className="jb-mark is-logo" title={label} role="img" aria-label={label}><img src={logo} alt="" /></span>;
  if (glyph) return <span className="jb-mark" style={{ color: fg, background: bg }} title={label} role="img" aria-label={label}><svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d={glyph} /></svg></span>;
  return (
    <span className={`jb-mark${filled ? '' : ' is-empty'}`} style={filled ? { color: fg, background: bg } : undefined} title={label} role="img" aria-label={label}>
      {initials(app)}
    </span>
  );
}
