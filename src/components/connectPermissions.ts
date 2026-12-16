/** One thing the connection can see or do, with the specifics that open under it. */
export type Permission = { title: string; details: string[] };
export type AppPermissions = { view: Permission; act: Permission; google?: boolean };

const p = (title: string, ...details: string[]): Permission => ({ title, details });

/** What each app is asked for when it connects: what Workforce Studio can view, and what it can do. */
const TABLE: Record<string, AppPermissions> = {
  Asana: { view: p('Projects, tasks and comments', 'Projects and sections', 'Tasks and subtasks', 'Comments and attachment names'), act: p('Create and update tasks', 'Create tasks and subtasks', 'Change status and assignee', 'Add comments') },
  Atlassian: { view: p('Pages, issues and spaces', 'Confluence pages and spaces', 'Jira issues and comments'), act: p('Create and update pages and issues', 'Create issues', 'Add comments', 'Draft pages for review') },
  Jira: { view: p('Issues, projects and comments', 'Issues and their fields', 'Projects and boards', 'Comments'), act: p('Create and update issues', 'Create issues', 'Change status and assignee', 'Add comments') },
  Box: { view: p('Files and folders', 'File names, types and contents', 'Folders you choose to share'), act: p('Index files for search', 'Read the files you choose', 'Keep the index up to date') },
  Calendly: { view: p('Event types and bookings', 'Event types', 'Upcoming bookings'), act: p('Create scheduling links', 'Create one-off links', 'Cancel a booking on request') },
  Github: { view: p('Repositories, issues and pull requests', 'Repository names and files', 'Issues and pull requests', 'Comments'), act: p('Open issues and comment', 'Open issues', 'Add comments') },
  Gmail: { view: p('Email messages and labels', 'Message subjects and bodies', 'Labels and threads'), act: p('Draft and send email on request', 'Create drafts', 'Send a message you approve'), google: true },
  'Google Calendar': { view: p('Calendars and events', 'Calendars you own or share', 'Event times and attendees'), act: p('Create and update events', 'Create events', 'Change event times'), google: true },
  'Google Drive': { view: p('Files, drives and groups', 'Names, types and contents of files', 'The shared drives it belongs to', 'Who can see what'), act: p('Index files for search', 'Read the files you choose', 'Keep the index up to date'), google: true },
  Slack: { view: p('Content and info about channels and conversations', 'Channel names and members', 'Messages in channels it is added to'), act: p('Perform actions in channels and conversations', 'Post messages', 'Reply in threads') },
  'Microsoft Teams': { view: p('Content and info about channels and chats', 'Team and channel names', 'Messages in channels it is added to'), act: p('Perform actions in channels and chats', 'Post messages', 'Reply in threads') },
  Zoom: { view: p('Meetings and recordings', 'Meeting times and attendees', 'Recording names'), act: p('Schedule and update meetings', 'Create meetings', 'Change meeting times') },
  Datadog: { view: p('Monitors, alerts and dashboards', 'Monitor status', 'Alert history'), act: p('Mute and acknowledge alerts', 'Mute a monitor', 'Acknowledge an alert') },
  'Azure DevOps': { view: p('Work items, repos and pipelines', 'Work items and their fields', 'Pipeline runs'), act: p('Create and update work items', 'Create work items', 'Change state and assignee') },
  'Jamf Pro': { view: p('Devices and their state', 'Device names and owners', 'Installed profiles and apps'), act: p('Run device commands', 'Push a profile', 'Restart or lock a device') },
  Okta: { view: p('Users, groups and apps', 'Names and emails', 'Group membership', 'Assigned apps'), act: p('Unlock accounts and reset passwords', 'Unlock a user', 'Send a password reset') },
  'Microsoft Entra ID': { view: p('Users, groups and devices', 'Names and emails', 'Group membership', 'Registered devices'), act: p('Unlock accounts and reset passwords', 'Unlock a user', 'Send a password reset') },
  'Exchange Online': { view: p('Mailboxes and calendars', 'Mailbox names', 'Calendar free and busy times'), act: p('Send mail and manage events on request', 'Send a message you approve', 'Create events') },
};

/** What the sign-in asks for. An app with no entry gets the plain version, built from the line the page already shows for it. */
export const permissionsFor = (app: string, access: string): AppPermissions =>
  TABLE[app] ?? { view: p(`Content and info in ${app}`, access), act: p(`Perform actions in ${app}`, 'Only what the jobs you turn on need') };
