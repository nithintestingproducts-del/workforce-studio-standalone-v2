import type { StudioState } from './model';
import type { WorkerId } from './types';

/*
  What each connector lets a worker do, and which of those a worker may use. A connector is connected once for the whole
  Studio; here each digital worker is given a list of its workflows (or tools). Jobs and skills are unchanged: a skill
  still calls a connector by name, and this list is what that worker is allowed to reach inside it.

  Every figure and name below is example data. Freshservice workflows has 30 samples written for the five workers.
*/

export type ConnectorItem = {
  id: string;
  name: string;
  does: string;
  /** Reads something, or changes something. */
  kind: 'read' | 'act';
  /** The workers that have it from the start. Nothing else is selected until someone adds it. */
  workers: readonly WorkerId[];
};

type Row = readonly [name: string, does: string, kind: 'read' | 'act', workers?: readonly WorkerId[]];

const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const build = (rows: readonly Row[], all?: readonly WorkerId[]): ConnectorItem[] => rows.map(([name, does, kind, workers]) => ({ id: slug(name), name, does, kind, workers: workers ?? all ?? [] }));

/** Every digital worker, for the connectors where each one simply has the whole list. */
const EVERY: readonly WorkerId[] = ['wc', 'tr', 'sh', 'hh', 'kc', 'mc', 'aa', 'if'];

const CREW: readonly WorkerId[] = ['wc', 'tr', 'sh', 'hh', 'kc'];
const DOERS: readonly WorkerId[] = ['tr', 'sh', 'hh'];

/** The 30 sample Freshservice workflows, across the five digital workers. Names the skills already call keep their wording. */
const FS_WORKFLOWS: Row[] = [
  // Employee Concierge: answers and routes.
  ['Check ticket status', 'Tell an employee where their ticket is and who has it.', 'read', ['wc']],
  ['Find my open requests', 'List everything an employee has open, newest first.', 'read', ['wc']],
  ['Look up service catalog item', 'Find the catalog item that matches what an employee asked for.', 'read', ['wc', 'sh', 'hh']],
  ['Check outage status', 'See whether a known outage explains what an employee reports.', 'read', ['wc', 'tr']],
  ['Raise a ticket from chat', 'Open a ticket from a conversation, with the thread attached.', 'act', ['wc']],
  ['Hand over to an agent with a summary', 'Pass the case to a person with what was tried so far.', 'act', ['wc', 'tr', 'sh', 'hh']],
  // Ticket Resolver: fixes everyday incidents.
  ['Reset password', 'Reset a password and send the one-time link to the requester.', 'act', ['tr']],
  ['Unlock account', 'Unlock an account after too many failed sign-ins.', 'act', ['tr']],
  ['Reset MFA method', 'Clear a lost MFA method so the requester can enrol again.', 'act', ['tr']],
  ['Check VPN access', 'Confirm the requester is in the VPN group and the licence is active.', 'read', ['tr']],
  ['Restart a service', 'Restart a stuck service on the requester’s device or a shared host.', 'act', ['tr']],
  ['Find similar past incidents', 'Search resolved incidents for the same symptoms and the fix that worked.', 'read', ['tr']],
  ['Apply a known fix', 'Run the fix attached to a matching known error.', 'act', ['tr']],
  ['Escalate to L2 with context', 'Move the incident to the L2 group with the diagnosis so far.', 'act', ['tr']],
  // Software Handler: licences and installs.
  ['Licence request', 'Start a licence request and route it for the right approval.', 'act', ['sh']],
  ['Check licence availability', 'See whether a seat is free before asking for approval.', 'read', ['sh']],
  ['Request manager approval', 'Ask the requester’s manager to approve, and wait for the answer.', 'act', ['sh', 'hh']],
  ['Install software package', 'Push an approved package to the requester’s device.', 'act', ['sh']],
  ['Revoke software access', 'Take back a licence or access that is no longer needed.', 'act', ['sh']],
  ['Create installation record', 'Log what was installed, on which device, and when.', 'act', ['sh']],
  // Hardware Handler: devices and peripherals.
  ['New laptop request', 'Start a laptop request with the right model for the role.', 'act', ['hh']],
  ['Check hardware stock', 'See what is in stock at the requester’s location.', 'read', ['hh']],
  ['Order replacement peripheral', 'Order a mouse, keyboard, headset or charger.', 'act', ['hh']],
  ['Schedule device repair', 'Book a repair slot and loan a spare if one is free.', 'act', ['hh']],
  ['Assign asset to requester', 'Link an asset to the person who now has it.', 'act', ['hh']],
  ['Ship hardware to a location', 'Create the shipment and send the tracking to the requester.', 'act', ['hh']],
  ['Return and recycle a device', 'Collect the old device and record it as retired.', 'act', ['hh']],
  // Knowledge Curator: keeps articles current.
  ['Draft article from a resolved ticket', 'Write a draft from how a ticket was solved, for review.', 'act', ['kc']],
  ['Flag an outdated article', 'Mark an article that new tickets contradict.', 'act', ['kc']],
  ['Check article usage', 'See how often an article is viewed and whether it helped.', 'read', ['kc']],
];

/** The other Freshservice connectors: read freely, act only where a worker does the work. */
const fsRows = (rows: readonly (readonly [string, string, 'read' | 'act'])[]): Row[] => rows.map(([name, does, kind]) => [name, does, kind, kind === 'read' ? CREW : DOERS]);

const FS_OTHER: Record<string, Row[]> = {
  Freshservice: fsRows([
    ['Search tickets', 'Find tickets by requester, status, category or text.', 'read'],
    ['Read a ticket', 'Read a ticket, its notes and its history.', 'read'],
    ['Add a note', 'Add a public reply or a private note.', 'act'],
    ['Update a ticket', 'Change status, priority, group or category.', 'act'],
    ['Assign a ticket', 'Assign a ticket to a person or a group.', 'act'],
    ['Close a ticket', 'Resolve or close a ticket with a reason.', 'act'],
  ]),
  'Freshservice ITAM': fsRows([
    ['Look up an asset', 'Find an asset by tag, serial number or owner.', 'read'],
    ['Check warranty', 'Read the warranty and support end dates.', 'read'],
    ['Assign an asset', 'Give an asset to a person or a location.', 'act'],
    ['Update an asset', 'Change an asset’s state, location or notes.', 'act'],
    ['Retire an asset', 'Mark an asset as retired and release its licences.', 'act'],
  ]),
  'FS Service Catalog': fsRows([
    ['List catalog items', 'List what a person is allowed to request.', 'read'],
    ['Check request status', 'See where a request is in its approvals and fulfilment.', 'read'],
    ['Place a request', 'Raise a catalog request for a person.', 'act'],
    ['Cancel a request', 'Cancel a request that has not been fulfilled.', 'act'],
  ]),
  'Freshservice AI': fsRows([
    ['Summarise a ticket', 'Write a short summary of a long ticket thread.', 'read'],
    ['Suggest a reply', 'Draft a reply from the ticket and the knowledge base.', 'read'],
    ['Classify a ticket', 'Suggest a category, priority and group.', 'read'],
    ['Detect duplicates', 'Find tickets that report the same problem.', 'read'],
  ]),
  'Freshservice Knowledge Graph': fsRows([
    ['Fetch relationships', 'List how an item is related to other items: tickets, assets, services and people.', 'read'],
    ['Fetch relationship details', 'Read the details of one relationship between two items.', 'read'],
  ]),
};

/** Third-party connectors: every worker has all of the tools, listed as they are. Nothing to add. */
const T = (rows: readonly (readonly [string, string, 'read' | 'act'])[]): Row[] => rows.map(([name, does, kind]) => [name, does, kind]);

const OTHER: Record<string, Row[]> = {
  Asana: T([
    ['Add comment', 'Add a comment to a task.', 'act'],
    ['Create project status update', 'Post a status update to a project or portfolio.', 'act'],
    ['Create task from template', 'Create a task from a task template.', 'act'],
    ['Delete task', 'Delete a task. Used with care, as recovery is hard.', 'act'],
    ['Get agent', 'Read the full record of a single AI teammate agent.', 'read'],
    ['Get attachments for object', 'List the attachments on a project, brief or task.', 'read'],
    ['Get items for portfolio', 'List the projects, goals and other items in a portfolio.', 'read'],
    ['Get me', 'Read the details of the signed-in user.', 'read'],
    ['Get my tasks', 'List the signed-in user’s tasks.', 'read'],
    ['Get portfolio', 'Read a portfolio’s details: name, owner and projects.', 'read'],
    ['Get portfolios', 'List the portfolios in a workspace.', 'read'],
    ['Get project', 'Read a project’s name, description, owner and members.', 'read'],
    ['Get projects', 'List the projects in a workspace, optionally by team.', 'read'],
    ['Get status overview', 'Read the status and progress reports for a project.', 'read'],
    ['Get task', 'Read a task’s name, description, assignee and due date.', 'read'],
    ['Get task activity and stories', 'Read the full activity feed of a task.', 'read'],
    ['Get tasks', 'List tasks filtered by project, section or user.', 'read'],
    ['Get teams', 'List the teams in a workspace.', 'read'],
    ['Get user', 'Read a user’s details by ID or email.', 'read'],
    ['Get users', 'List users, optionally filtered by team.', 'read'],
    ['List agents in workspace', 'List the AI teammate agents in a workspace.', 'read'],
    ['Search objects', 'Search across Asana objects by name.', 'read'],
    ['Search tasks', 'Search tasks with full-text and complex filters.', 'read'],
  ]),
  Atlassian: T([
    ['Add labels to Confluence content', 'Add labels to a Confluence page or blog post.', 'act'],
    ['Archive Confluence content', 'Archive a single Confluence content item.', 'act'],
    ['Complete Confluence inline task', 'Mark a Confluence inline task as complete.', 'act'],
    ['Copy Confluence content', 'Copy a Confluence page, whiteboard or database.', 'act'],
    ['Create Confluence attachment', 'Attach a file to a Confluence page.', 'act'],
    ['Create Jira issue link', 'Link two existing Jira issues, such as blocks or duplicates.', 'act'],
    ['Create Jira issue remote link', 'Add a web link to a Jira issue.', 'act'],
    ['Create Jira project', 'Create a Jira project from a template.', 'act'],
    ['Delete Jira comment', 'Permanently delete a comment from a Jira issue.', 'act'],
    ['Delete Jira issue', 'Permanently delete a Jira issue.', 'act'],
    ['Download Confluence attachment', 'Get a download link for a Confluence attachment.', 'read'],
    ['Download Jira issue attachment', 'Get a download link for a Jira attachment.', 'read'],
    ['Get a Confluence content version', 'Read one historical version of a Confluence page.', 'read'],
    ['Get accessible Atlassian resources', 'List the Atlassian sites the person can reach.', 'read'],
    ['Get Atlassian user info', 'Read the signed-in Atlassian account.', 'read'],
    ['Get issue changelog', 'Read an issue’s field-change history.', 'read'],
    ['Get issue comments', 'List the comments on a Jira issue.', 'read'],
    ['Get issue worklogs', 'List the time logged on a Jira issue.', 'read'],
    ['Get Jira issue', 'Read a Jira issue by key or ID.', 'read'],
    ['Get Jira issue transitions', 'List the status moves an issue can take now.', 'read'],
    ['Get Jira issue type field metadata', 'Read the fields a Jira issue type needs.', 'read'],
    ['List Jira issue link types', 'List the issue link types on a site.', 'read'],
    ['List Jira statuses', 'List the statuses an issue can be in.', 'read'],
    ['Search Jira issues using JQL', 'Find Jira issues with a JQL query.', 'read'],
    ['Upload Jira issue attachment', 'Attach a file to a Jira issue.', 'act'],
    ['Watch or unwatch a Jira issue', 'Add or remove the caller as a watcher.', 'act'],
  ]),
  Box: T([
    ['AI extract freeform', 'Extract data from files in free-form text with Box AI.', 'read'],
    ['AI extract structured from metadata template', 'Extract fields into a metadata template with Box AI.', 'read'],
    ['AI extract structured with enhanced agent', 'Extract structured data with Box AI’s enhanced agent.', 'read'],
    ['Copy file', 'Copy a file to another folder.', 'act'],
    ['Copy folder', 'Copy a folder to another parent folder.', 'act'],
    ['Create file comment', 'Add a comment to a file.', 'act'],
    ['Create folder', 'Create a folder.', 'act'],
    ['Create hub', 'Create a hub that collects content around a topic.', 'act'],
    ['Get file details', 'Read a file’s details and essential fields.', 'read'],
    ['Get file preview', 'Show an interactive preview of a file.', 'read'],
    ['Get folder details', 'Read a folder’s details and metadata.', 'read'],
    ['Get hub details', 'Read a hub’s details, including metadata.', 'read'],
    ['Get hub items', 'List the files, folders and web links in a hub.', 'read'],
    ['Get metadata template schema', 'Read the schema of a metadata template.', 'read'],
    ['List file comments', 'List the comments on a file.', 'read'],
    ['List folder content', 'List the files and folders in a folder.', 'read'],
    ['List hubs', 'List the hubs the person can access.', 'read'],
    ['List metadata templates', 'List the metadata templates available.', 'read'],
    ['Move file', 'Move a file to another folder.', 'act'],
    ['Move folder', 'Move a folder to another parent folder.', 'act'],
  ]),
  Calendly: T([
    ['Cancel scheduled event', 'Cancel a scheduled meeting.', 'act'],
    ['Get event invitee', 'Read the details of one meeting invitee.', 'read'],
    ['Get event type', 'Read one event type.', 'read'],
    ['Get invitee no-show', 'Read the no-show record for an invitee.', 'read'],
    ['Get organization', 'Read the connected user’s organization.', 'read'],
    ['Get organization membership', 'Read a single organization membership.', 'read'],
    ['Get routing form', 'Read one routing form.', 'read'],
    ['Get routing form submission', 'Read one routing form submission.', 'read'],
    ['Get scheduled event', 'Read the details of one scheduled meeting.', 'read'],
    ['Get user availability schedule', 'Read a named availability schedule.', 'read'],
    ['List event invitees', 'List the invitees of a scheduled event.', 'read'],
    ['List event type availability schedules', 'Read the availability rules for an event type.', 'read'],
    ['List event type available times', 'List the bookable times for an event type.', 'read'],
    ['List event types', 'List the connected user’s event types.', 'read'],
    ['List organization invitations', 'List the pending invitations to an organization.', 'read'],
    ['List organization memberships', 'List the members of an organization.', 'read'],
    ['List routing form submissions', 'List the submissions to a routing form.', 'read'],
    ['List routing forms', 'List the routing forms of an organization.', 'read'],
    ['List scheduled events', 'List scheduled events for a user.', 'read'],
    ['List user availability schedules', 'List the availability schedules of a user.', 'read'],
  ]),
  Github: T([
    ['Search repositories', 'Find repositories and code.', 'read'],
    ['Read an issue', 'Read an issue and its comments.', 'read'],
    ['Create an issue', 'Open an issue in a repository.', 'act'],
    ['Comment on an issue', 'Add a comment to an issue or pull request.', 'act'],
    ['Read a pull request', 'Read a pull request and its checks.', 'read'],
  ]),
  Gmail: T([
    ['Apply sensitive message label', 'Mark a message as Trash or Spam.', 'act'],
    ['Apply sensitive thread label', 'Mark a whole thread as Trash or Spam.', 'act'],
    ['Get message', 'Read a specific email message.', 'read'],
    ['Get thread', 'Read a specific email thread.', 'read'],
    ['Label message', 'Add labels to a message.', 'act'],
    ['Label thread', 'Add labels to a whole thread.', 'act'],
    ['List drafts', 'List draft emails in the mailbox.', 'read'],
    ['List labels', 'List all labels in the mailbox.', 'read'],
    ['Search threads', 'Search email threads in the mailbox.', 'read'],
    ['Unlabel message', 'Remove labels from a message.', 'act'],
    ['Unlabel thread', 'Remove labels from a whole thread.', 'act'],
  ]),
  'Google Calendar': T([
    ['Delete event', 'Delete an event on a calendar.', 'act'],
    ['Get event', 'Read a single event on a calendar.', 'read'],
    ['List calendars', 'List the calendars a person can access.', 'read'],
    ['List events', 'List the events on a calendar within a time range.', 'read'],
    ['Respond to event', 'Respond to an event invitation.', 'act'],
    ['Search events', 'Search events on a person’s primary calendar.', 'read'],
  ]),
  'Google Drive': T([
    ['Copy file', 'Copy an existing file in Google Drive.', 'act'],
    ['Create file', 'Create or upload a file to Google Drive.', 'act'],
    ['Download file content', 'Download the content of a Drive file.', 'read'],
    ['Get file metadata', 'Read general metadata about a Drive file.', 'read'],
    ['Get file permissions', 'List the permissions on a Drive file.', 'read'],
    ['List recent files', 'List a person’s most recent files.', 'read'],
    ['Read file content', 'Read the text of a known Drive file.', 'read'],
    ['Search files', 'Search Drive files with a structured query.', 'read'],
  ]),
  Slack: T([
    ['Add a reaction to a message', 'Add an emoji reaction to a message.', 'act'],
    ['Create a canvas', 'Create a Slack canvas from Markdown.', 'act'],
    ['Create a draft message', 'Save a draft message in a channel.', 'act'],
    ['Create conversation', 'Create a channel or a group message.', 'act'],
    ['Get reactions on a message', 'Read all the reactions on a message.', 'read'],
    ['List channel members', 'List the members of a channel or group.', 'read'],
    ['Read a canvas', 'Read the content of a canvas.', 'read'],
    ['Read channel messages', 'Read the recent messages in a channel.', 'read'],
    ['Read thread messages', 'Read the messages in a thread.', 'read'],
    ['Read user profile', 'Read a person’s profile, status and contact info.', 'read'],
    ['Schedule message', 'Schedule a message for later delivery.', 'act'],
    ['Search channels', 'Find channels by name or description.', 'read'],
    ['Search emojis', 'Find custom emojis in the workspace.', 'read'],
    ['Search messages and files', 'Search messages and files across all channels.', 'read'],
    ['Search public messages and files', 'Search messages and files in public channels only.', 'read'],
    ['Search users', 'Find people by name, email or profile.', 'read'],
    ['Send message', 'Send a message to a channel or a person.', 'act'],
  ]),
  Zoom: T([
    ['Create hub file from content', 'Create a new Zoom Hub file from content.', 'act'],
    ['Get hub file content', 'Read the content of a Zoom Hub file.', 'read'],
    ['Get meeting assets', 'Read the assets of a meeting, such as summary and transcript.', 'read'],
    ['Get my notes content', 'Read a specific note from Zoom My Notes.', 'read'],
    ['Get recording resource', 'Read the content and metadata of a recording.', 'read'],
    ['List cloud recordings', 'List a person’s cloud recordings.', 'read'],
    ['Search describe capabilities', 'Describe what the meeting search can do.', 'read'],
    ['Search meetings', 'Search meetings by topic, person or date.', 'read'],
  ]),
  Torii: T([
    ['Discover assets', 'Find the apps, devices and other assets your company uses and pays for.', 'read'],
    ['Fix access to assets', 'Correct who can reach an asset, such as removing an unused license.', 'act'],
  ]),
  Datadog: T([
    ['Search monitors', 'Find monitors and their current state.', 'read'],
    ['Read an incident', 'Read an incident and its timeline.', 'read'],
    ['Query metrics', 'Read a metric for a time range.', 'read'],
    ['Mute a monitor', 'Mute a monitor for a set time.', 'act'],
  ]),
  'Azure DevOps': T([
    ['Search work items', 'Find work items by project or state.', 'read'],
    ['Read a pipeline run', 'Read the result of a pipeline run.', 'read'],
    ['Create a work item', 'Create a bug or task.', 'act'],
    ['Queue a pipeline', 'Start a pipeline run.', 'act'],
  ]),
  'Jamf Pro': T([
    ['Read a device', 'Read a device’s details and compliance.', 'read'],
    ['Push a profile', 'Push a configuration profile to a device.', 'act'],
    ['Sync a device', 'Ask a device to check in now.', 'act'],
    ['Lock a device', 'Lock a managed device.', 'act'],
    ['Wipe a device', 'Erase a managed device.', 'act'],
  ]),
  Okta: T([
    ['Activate device', 'Activate a device so it can be used to sign in.', 'act'],
    ['Activate user', 'Move a user back to an active state.', 'act'],
    ['Add user to group', 'Add a user to an Okta group.', 'act'],
    ['Assign group to application', 'Give a group access to an application.', 'act'],
    ['Assign user to application', 'Give a user access to an application.', 'act'],
    ['Create group', 'Create a security or user group.', 'act'],
    ['Create user', 'Create a user and optionally activate it.', 'act'],
    ['Deactivate user', 'Deactivate a user’s access to applications.', 'act'],
    ['Delete group', 'Delete a group and its configuration.', 'act'],
    ['Delete user', 'Delete a user profile and its data.', 'act'],
    ['Expire password', 'Force a user’s password to expire now.', 'act'],
    ['Forgot password', 'Start the forgot-password flow for a user.', 'act'],
    ['Get application', 'Read an application’s configuration.', 'read'],
    ['Get apps', 'Find applications by name.', 'read'],
    ['Get group', 'Read a group’s profile and settings.', 'read'],
    ['Get user by ID', 'Read a user’s profile by Okta ID.', 'read'],
    ['Get user by username', 'Find a user by login or email.', 'read'],
    ['Get user properties', 'Read a user’s profile attributes.', 'read'],
    ['Get user status', 'Check a user’s lifecycle status.', 'read'],
    ['Get user’s groups', 'List the groups a user belongs to.', 'read'],
  ]),
  Jira: T([
    ['Add comment to Jira issue', 'Add a comment to an existing issue.', 'act'],
    ['Create Jira issue', 'Create a bug, task or story in a project.', 'act'],
    ['Get Jira issue', 'Read the details of a Jira issue.', 'read'],
    ['Search Jira issues', 'Find issues with a JQL query.', 'read'],
    ['Update Jira issue', 'Change the fields of an existing issue.', 'act'],
  ]),
  'Microsoft Teams': T([
    ['Add team member', 'Add a person to a team.', 'act'],
    ['Create channel', 'Create a channel in a team.', 'act'],
    ['Create team', 'Create a new team.', 'act'],
    ['Schedule meeting', 'Create an online meeting for a person.', 'act'],
    ['Send channel message', 'Post a message to a Teams channel.', 'act'],
    ['Send chat message', 'Send a message in a Teams chat.', 'act'],
  ]),
  'Exchange Online': T([
    ['Check mailbox accessibility', 'Verify the mailbox can be reached and read its settings.', 'read'],
    ['Get email activity report', 'Report how many emails a user sent and received.', 'read'],
    ['Get mailbox usage statistics', 'Read a mailbox’s storage use.', 'read'],
    ['List all mail folders', 'Map the folder structure of a mailbox.', 'read'],
    ['List message rules', 'List the server-side rules on the inbox.', 'read'],
    ['Search for missing emails', 'Search a mailbox by keyword, sender or date.', 'read'],
  ]),
  'Microsoft Entra ID': T([
    ['Account unlock', 'Unlock an account locked by failed sign-ins.', 'act'],
    ['Add groups to administrative unit', 'Assign groups to an administrative unit.', 'act'],
    ['Add license to group', 'Assign product licences to every member of a group.', 'act'],
    ['Add license to user', 'Assign a product licence to a user.', 'act'],
    ['Add user to group', 'Add a user to a directory group.', 'act'],
    ['Add user to multiple groups', 'Add a user to several groups at once.', 'act'],
    ['Add users to administrative unit', 'Add users to an administrative unit.', 'act'],
    ['Assign group owner', 'Give a user ownership of a group.', 'act'],
    ['Assign manager to user', 'Set a user’s manager.', 'act'],
    ['Assign user to app', 'Give a user access to an application.', 'act'],
    ['Check is user enabled', 'Check whether an account is enabled or disabled.', 'read'],
    ['Check user is part of group', 'Check whether a user is in a group.', 'read'],
    ['Create administrative unit', 'Create an administrative unit.', 'act'],
    ['Create group', 'Create a security or Microsoft 365 group.', 'act'],
    ['Create user', 'Create a new user in the directory.', 'act'],
    ['Delete administrative unit', 'Remove an administrative unit.', 'act'],
    ['Delete application', 'Remove an application registration.', 'act'],
    ['Delete directory object', 'Remove a specific directory object.', 'act'],
  ]),
};

/** The connector that holds the sample workflows. */
export const WORKFLOWS_APP = 'Freshservice workflows';

const CATALOG: Record<string, ConnectorItem[]> = {
  [WORKFLOWS_APP]: build(FS_WORKFLOWS),
  ...Object.fromEntries(Object.entries(FS_OTHER).map(([app, rows]) => [app, build(rows)])),
  ...Object.fromEntries(Object.entries(OTHER).map(([app, rows]) => [app, build(rows, EVERY)])),
};

/** Every connector that has tools listed, Freshservice's own ones included. */
export const connectorApps = (): string[] => Object.keys(CATALOG);

/** Everything this connector can do. Empty for a connector with nothing listed. */
export const connectorItems = (app: string): ConnectorItem[] => CATALOG[app] ?? [];

/**
 * A workflow someone built in Workflow Automator shows up in this connector's list, unselected for every worker, so it can be ticked on.
 * Adding the same one again changes nothing.
 */
export function addConnectorItem(app: string, item: Omit<ConnectorItem, 'workers'>): ConnectorItem {
  const list = (CATALOG[app] ??= []);
  const existing = list.find((entry) => entry.id === item.id);
  if (existing) return existing;
  const added: ConnectorItem = { ...item, workers: [] };
  list.push(added);
  return added;
}

/**
 * Where "View" opens one Freshservice workflow, in a new tab. Only Freshservice workflows can be opened this way: the other
 * connectors' tools and MCP actions have no page of their own to open. The prototype lands on Freshservice's Settings;
 * point this at the real workflow address when there is one.
 */
export const workflowViewPath = (workflowId: string) => `/freshservice/settings?workflow=${encodeURIComponent(workflowId)}`;

/** What the list is called: workflows for Freshservice workflows, tools for everything else. */
export const itemNoun = (app: string) => (app === WORKFLOWS_APP ? { one: 'workflow', many: 'workflows', Many: 'Workflows' } : { one: 'tool', many: 'tools', Many: 'Tools' });

/** The ids a worker has from this connector: what it chose, or else what it starts with. */
export const workerHasConnector = (state: Pick<StudioState, 'connectorOn'>, worker: WorkerId, app: string): boolean => state.connectorOn?.[`${worker}:${app}`] !== false;

export function selectedIds(state: Pick<StudioState, 'connectorPicks' | 'connectorOn'>, worker: WorkerId, app: string): string[] {
  if (!workerHasConnector(state, worker, app)) return [];
  const picked = state.connectorPicks[`${worker}:${app}`];
  if (picked) return picked;
  return connectorItems(app).filter((item) => item.workers.includes(worker)).map((item) => item.id);
}

/** The items a worker has from this connector, in the connector's own order. */
export function selectedItems(state: Pick<StudioState, 'connectorPicks' | 'connectorOn'>, worker: WorkerId, app: string): ConnectorItem[] {
  const ids = new Set(selectedIds(state, worker, app));
  return connectorItems(app).filter((item) => ids.has(item.id));
}

/** For the whole-Studio view: every item some worker has, and which workers. */
export function selectedAcross(state: Pick<StudioState, 'connectorPicks' | 'connectorOn'>, app: string, workers: readonly WorkerId[]): { item: ConnectorItem; workers: WorkerId[] }[] {
  return connectorItems(app)
    .map((item) => ({ item, workers: workers.filter((worker) => selectedIds(state, worker, app).includes(item.id)) }))
    .filter((entry) => entry.workers.length > 0);
}

/**
 * Example data: which skills use a connected app, and the tool they call in it. A skill is tied to one app by its own tool,
 * but a third-party connector is chosen by the person, so these are the skills that call it once it is connected.
 */
const SKILL_USES: Record<string, Record<string, string>> = {
  Asana: {
    sh10: 'Create task from template',
    hh9: 'Get task',
    hh11: 'Create task from template',
    wc17: 'Add comment',
  },
};

/** The tool a skill calls in this connector, or null when it does not use it. */
export const skillUseOf = (app: string, skillId: string): string | null => SKILL_USES[app]?.[skillId] ?? null;

/** Whether this is a third-party connector, where a worker has every tool and there is nothing to pick. */
export const hasEveryTool = (app: string): boolean => app in OTHER;
