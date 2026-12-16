import { connectorItems } from './connectorItems';

/**
 * What the Marketplace shows for an out-of-the-box connector, and what installing it asks for. Modelled on the "X MCP" listings in the
 * Freshservice Marketplace (title, line, FREE tag, MCP Server tag, account-wide install, overview, AI actions). Every value is example data.
 */
export type MarketplaceField = { id: string; label: string; help?: string; secret?: boolean };
export type MarketplaceInfo = {
  title: string;
  line: string;
  publisher: string;
  version: string;
  scope: string;
  overview: string;
  /** The longer part, shown after "View more details". */
  more: string;
  fields: MarketplaceField[];
};

type Seed = { line: string; use: string; fields: MarketplaceField[] };

const token = (label: string, help?: string): MarketplaceField => ({ id: 'token', label, help, secret: true });
const oauth = (): MarketplaceField[] => [
  { id: 'client', label: 'Client ID', help: 'From the OAuth app you created in the provider’s console.' },
  { id: 'secret', label: 'Client Secret', help: 'Kept encrypted. It is never shown again.', secret: true },
];
const tenant = (): MarketplaceField[] => [{ id: 'tenant', label: 'Tenant ID', help: 'The directory (tenant) ID of your Microsoft Entra tenant.' }, ...oauth()];

const SEEDS: Record<string, Seed> = {
  Asana: { line: 'Let your AI read and manage Asana projects, tasks and portfolios.', use: 'Find my overdue tasks in the Onboarding project and post a status update.', fields: [token('Personal Access Token', 'Create one in Asana under My Settings, Apps, Developer apps.')] },
  Atlassian: { line: 'Bring Jira and Confluence content to your AI, with actions on issues and pages.', use: 'Summarise the open issues for this sprint and link the Confluence runbook.', fields: [{ id: 'site', label: 'Atlassian Site URL', help: 'For example, mycompany.atlassian.net' }, token('API Token', 'Create one at id.atlassian.com, Security, API tokens.')] },
  Box: { line: 'Let your AI search, organise and manage files across your Box cloud content.', use: 'Find the latest version of the Q3 board deck in the Finance folder and tell me who last edited it.', fields: oauth() },
  Calendly: { line: 'Let your AI look up event types and scheduled meetings in Calendly.', use: 'List who has booked time with the on-call engineer this week.', fields: [token('Personal Access Token', 'Create one in Calendly under Integrations, API & Webhooks.')] },
  Github: { line: 'Automate repository management, code reviews and development workflows.', use: 'Open an issue for the failing deploy and link the last three commits.', fields: [token('Personal Access Token', 'Needs the repo scope. Create one in GitHub developer settings.')] },
  Gmail: { line: 'Let your AI read, search and draft email in Gmail.', use: 'Find the vendor’s last reply about the renewal and draft a response.', fields: oauth() },
  'Google Calendar': { line: 'Let your AI check availability and manage events in Google Calendar.', use: 'Find a free 30-minute slot for the on-call handover this week.', fields: oauth() },
  'Google Drive': { line: 'Let your AI find and read documents in Google Drive.', use: 'Find the onboarding checklist and summarise what changed this month.', fields: oauth() },
  Slack: { line: 'Bring your AI into the flow of work by reading, searching and posting in Slack.', use: 'Post the incident summary in the #it-ops channel and tag the on-call.', fields: [token('Bot User OAuth Token', 'Starts with xoxb-. Find it under OAuth & Permissions in your Slack app.')] },
  Zoom: { line: 'Let your AI schedule meetings and read recordings and summaries in Zoom.', use: 'Schedule a 20-minute bridge call for the open incident and share the link.', fields: [{ id: 'account', label: 'Account ID' }, ...oauth()] },
  Torii: { line: 'Let your AI discover the apps and assets your company uses, and fix who has access to them.', use: 'Find the apps nobody has opened in 90 days and remove their unused licenses.', fields: [token('API Key', 'Create one in Torii under Settings, API access.')] },
  Datadog: { line: 'Let your AI query monitors, incidents and logs in Datadog.', use: 'Check whether the checkout service has any triggered monitors right now.', fields: [{ id: 'site', label: 'Datadog Site', help: 'For example, datadoghq.com or datadoghq.eu' }, token('API Key'), { id: 'app', label: 'Application Key', secret: true }] },
  'Azure DevOps': { line: 'Let your AI work with Azure DevOps boards, repos and pipelines.', use: 'List the failed pipeline runs from today and open a work item for each.', fields: [{ id: 'org', label: 'Organization', help: 'The name in dev.azure.com/your-organization' }, token('Personal Access Token')] },
  'Jamf Pro': { line: 'Let your AI look up devices and run management actions in Jamf Pro.', use: 'Find the laptop assigned to this employee and check its last check-in.', fields: [{ id: 'url', label: 'Jamf Pro URL', help: 'For example, https://mycompany.jamfcloud.com' }, ...oauth()] },
  Okta: { line: 'Let your AI manage users, groups and access in Okta.', use: 'Check whether this employee’s account is locked and send a reset.', fields: [{ id: 'domain', label: 'Okta Domain', help: 'For example, mycompany.okta.com' }, token('API Token')] },
  Jira: { line: 'Streamline issue management by letting your AI create, track and link issues.', use: 'Create a bug for the login error and link it to the open incident.', fields: [{ id: 'site', label: 'Jira Site URL', help: 'For example, mycompany.atlassian.net' }, token('API Token')] },
  'Microsoft Teams': { line: 'Let your AI read and post messages in Microsoft Teams channels.', use: 'Post the maintenance notice in the IT Announcements channel.', fields: tenant() },
  'Exchange Online': { line: 'Let your AI work with mailboxes and calendars in Exchange Online.', use: 'Check the shared mailbox for unanswered requests older than a day.', fields: tenant() },
  'Microsoft Entra ID': { line: 'Let your AI look up users, groups and sign-in status in Microsoft Entra ID.', use: 'Check which groups this employee belongs to before approving access.', fields: tenant() },
};

/** The listing for an app. An app with no entry still gets a sensible one. */
export function marketplaceInfo(app: string): MarketplaceInfo {
  const seed = SEEDS[app];
  const actions = connectorItems(app);
  const list = actions.slice(0, 3).map((item) => item.name.toLowerCase()).join(', ');
  const name = app.replace(/^Microsoft /, '');
  const line = seed?.line ?? `Let your AI work with ${app} through its actions.`;
  return {
    title: `${app} MCP`,
    line,
    publisher: 'Freshworks',
    version: '1.0.0',
    scope: 'Account-wide install',
    overview: `Connects your AI to ${name}, enabling it to ${list || 'read and act on your data'}${actions.length > 3 ? ' and more' : ''} without anyone leaving the conversation.`,
    more: `Key capabilities: ${actions.length} AI actions to read and change ${name} data, each one limited to what the person asking is allowed to do. Use case: “${seed?.use ?? `Look up the latest in ${name} and tell me what changed.`}”`,
    fields: seed?.fields ?? [token('API Token')],
  };
}
