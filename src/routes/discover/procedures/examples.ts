import type { WorkerId } from '../../../lib/studio';
import { branchBlock, newId, step, tok, type Block, type Procedure, type UsedItem } from './model';

/*
  The example procedures. Every tag in them is one of three things: knowledge it reads, a connector's action it calls, or a Freshservice use case
  (a ticket property, a ticket field, a workflow, a service catalog item). Nothing else.
*/

/** Password reset after an identity check: the one the editor opens on, and the one the assistant builds for a sign-in problem. */
export const passwordBlocks = (): Block[] => [
  step(`Ask the employee for their work email ${tok('fs', 'Requester email')} and what happens when they try to sign in.`),
  step(`Confirm who they are with the identity check in ${tok('knowledge', 'Password reset and identity check')}: their manager's name and the last four digits of their employee ID.`),
  step('If they cannot answer both, do not reset anything. Explain that the service desk needs to confirm their identity in person or on a video call.', 1),
  step(`If the account is locked, unlock it ${tok('connector', 'Microsoft Entra ID · Account unlock')} and ask them to sign in again.`),
  branchBlock(`Decide how to finish, based on how urgent it is ${tok('fs', 'Priority')}`, [
    { kind: 'if', cond: { field: 'Priority', op: 'is', value: 'Urgent' }, html: `tell them it is done and stay on the chat until they are signed in, then add a note ${tok('connector', 'Freshservice · Add a note')}` },
    { kind: 'else', cond: null, html: `send the steps in ${tok('knowledge', 'Password reset and identity check')} and tell them how to reach the service desk if it does not work` },
  ]),
  step(`Close the ticket ${tok('connector', 'Freshservice · Close a ticket')} with a note of what was done.`),
];

/** A laptop or monitor request. */
export const hardwareBlocks = (): Block[] => [
  step(`Ask what they need and why: a new laptop, a monitor, or a replacement for something broken. Pick the item from the catalog ${tok('fs', 'Laptops')}.`),
  step(`Check what is already assigned to them ${tok('connector', 'Jamf Pro · Read a device')} so nobody gets a second device by mistake.`),
  step(`Read the rules for who qualifies in ${tok('knowledge', 'Request a laptop or monitor')} and tell them what applies to their role.`),
  branchBlock(`If it needs approval, check the department ${tok('fs', 'Department')}`, [
    { kind: 'if', cond: { field: 'Department', op: 'is', value: 'Engineering' }, html: `raise the request to the engineering manager for approval ${tok('fs', 'Look up service catalog item')}` },
    { kind: 'else', cond: null, html: `assign the ticket to the hardware team ${tok('connector', 'Freshservice · Assign a ticket')} with the item and the reason` },
  ]),
  step('Tell them what happens next and roughly how long it takes to arrive.'),
];

/** An approved-software request. */
export const softwareBlocks = (): Block[] => [
  step(`Ask which app they need and what it is for. Look it up in ${tok('knowledge', 'Install approved software')}.`),
  step('If it is on the approved list, tell them how to install it themselves and stop there.', 1),
  step(`If it needs a licence, add one ${tok('connector', 'Microsoft Entra ID · Add license to user')} and confirm to the employee when it is ready.`),
  branchBlock(`If the app is not on the list, check the category ${tok('fs', 'Category')}`, [
    { kind: 'if', cond: { field: 'Category', op: 'is', value: 'Software' }, html: `raise a review for the security team ${tok('connector', 'Jira · Create Jira issue')} and tell the employee it will take a few days` },
    { kind: 'else', cond: null, html: `assign the ticket to the service desk ${tok('connector', 'Freshservice · Assign a ticket')}` },
  ]),
];

/** A follow-up to the requester. */
export const followUpBlocks = (): Block[] => [
  step(`Find the requester ${tok('fs', 'Requester email')} and the ticket they asked about ${tok('fs', 'Subject')}.`),
  step('Write a short, friendly follow-up that says what was done and what happens next.'),
  step(`Send it in chat ${tok('connector', 'Microsoft Teams · Send chat message')} and add a note to the ticket ${tok('connector', 'Freshservice · Add a note')}.`),
];

export const genericBlocks = (prompt: string): Block[] => {
  const parts = prompt.split(/(?<=[.!?])\s+/).map((p) => p.trim()).filter(Boolean).slice(0, 4);
  const lines = parts.length ? parts : ['Ask the employee what they need.'];
  return [...lines.map((line) => step(line)), step(`If you cannot finish, assign the ticket to the service desk ${tok('connector', 'Freshservice · Assign a ticket')} with what you found.`)];
};

const use = (kind: UsedItem['kind'], app: string, by = 'Priya Nair', at = 'Last week'): UsedItem => ({ kind, app, by, at });
const withUses = (p: Procedure, uses: UsedItem[]): Procedure => ({ ...p, uses });
const custom = (id: string, worker: WorkerId, job: string, name: string, trigger: string, blocks: Block[], status: 'draft' | 'active', updated: string): Procedure => ({ id, worker, job, name, trigger, blocks, status, kind: 'custom', updated });

/** An account that is locked after too many wrong passwords. */
const unlockBlocks = (): Block[] => [
  step(`Find the employee ${tok('fs', 'Requester email')} and check the sign-in log ${tok('connector', 'Microsoft Entra ID · Read a user')} for the reason it locked.`),
  step(`If it was many wrong passwords in a row, unlock it ${tok('connector', 'Microsoft Entra ID · Account unlock')} and ask them to sign in again.`),
  step(`If the sign-in came from a country they are not in, do not unlock. Raise a security ticket ${tok('connector', 'Freshservice · Assign a ticket')} and tell the employee someone will call them.`, 1),
  step(`Add a note with what was done ${tok('connector', 'Freshservice · Add a note')} and close the ticket ${tok('connector', 'Freshservice · Close a ticket')}.`),
];

/** A VPN that keeps dropping. */
const vpnBlocks = (): Block[] => [
  step(`Ask when it started and whether it happens at home, in the office, or both. Look up the usual causes in ${tok('knowledge', 'Fix a VPN that keeps dropping')}.`),
  step('Walk them through the first fix: sign out of the VPN client, restart it, and reconnect.'),
  branchBlock(`If it still drops, check what kind of network it is ${tok('fs', 'Source')}`, [
    { kind: 'if', cond: { field: 'Source', op: 'is', value: 'Portal' }, html: 'ask them to try a wired or mobile hotspot connection for ten minutes and tell you what happens' },
    { kind: 'else', cond: null, html: `assign the ticket to network operations ${tok('connector', 'Freshservice · Assign a ticket')} with the times it dropped` },
  ]),
  step(`Add a note with what you tried ${tok('connector', 'Freshservice · Add a note')}.`),
];

/** Re-enrolling multi-factor authentication on a new phone. */
const mfaBlocks = (): Block[] => [
  step(`Confirm who they are with the identity check in ${tok('knowledge', 'Password reset and identity check')}.`),
  step('If they cannot answer, do not touch their sign-in methods. Ask them to contact the service desk on a video call.', 1),
  step(`Remove the old phone from their sign-in methods ${tok('connector', 'Microsoft Entra ID · Reset MFA')} and tell them to open the sign-in page on the new phone.`),
  step(`Send the steps to set up the authenticator app ${tok('knowledge', 'Set up multi-factor authentication')} and stay in the chat until they are signed in.`),
  step(`Close the ticket ${tok('connector', 'Freshservice · Close a ticket')} with a note of what was done.`),
];

/** A licence for a standard design or office app. */
const licenceBlocks = (): Block[] => [
  step(`Ask which app they need and for what. Check it against ${tok('knowledge', 'Install approved software')}.`),
  branchBlock(`Check whether they already have a seat ${tok('connector', 'Microsoft Entra ID · Read a user')}`, [
    { kind: 'if', cond: { field: 'Department', op: 'is', value: 'Design' }, html: `add a licence ${tok('connector', 'Microsoft Entra ID · Add license to user')} and tell them it is ready` },
    { kind: 'else', cond: null, html: `raise the request to their manager for approval ${tok('fs', 'Look up service catalog item')}` },
  ]),
  step('Tell them how long it takes to appear and how to sign in.'),
];

/** Taking software off a laptop. */
const removeSoftwareBlocks = (): Block[] => [
  step(`Find the app and the laptop ${tok('connector', 'Jamf Pro · Read a device')} it is installed on.`),
  step('Ask the employee to confirm they no longer need it, and warn them about any files stored inside the app.'),
  step(`Remove the app ${tok('connector', 'Jamf Pro · Run a command')} and take the licence back ${tok('connector', 'Microsoft Entra ID · Remove license from user')}.`),
  step(`Add a note ${tok('connector', 'Freshservice · Add a note')} and close the ticket.`),
];

/** An app that is not on the approved list. */
const reviewAppBlocks = (): Block[] => [
  step(`Ask what the app is for, who will use it, and what data it will touch. Check the rules in ${tok('knowledge', 'Install approved software')}.`),
  step(`Raise a review for the security team ${tok('connector', 'Jira · Create Jira issue')} with the answers.`),
  step('Tell the employee it will take a few days, and that you will update them when the review is done.'),
  step(`Link the review to the ticket ${tok('connector', 'Freshservice · Add a note')} so nothing is lost.`),
];

/** A damaged or broken device. */
const replaceDeviceBlocks = (): Block[] => [
  step('Ask what is wrong and when it happened. Ask for a photo if the damage is physical.'),
  step(`Find the device ${tok('connector', 'Jamf Pro · Read a device')} and check its warranty.`),
  branchBlock(`Decide how to replace it, based on the cause ${tok('fs', 'Category')}`, [
    { kind: 'if', cond: { field: 'Category', op: 'is', value: 'Hardware' }, html: `reserve a loan device and book a swap with the IT bay ${tok('connector', 'Freshservice · Assign a ticket')}` },
    { kind: 'else', cond: null, html: 'explain the replacement rules and ask their manager to confirm' },
  ]),
  step('Tell them when and where to collect it, and to back up their files first.'),
];

/** Headsets, keyboards, mice and other small items. */
const peripheralsBlocks = (): Block[] => [
  step(`Ask which item they need. Pick it from the catalog ${tok('fs', 'Peripherals')}.`),
  step(`Check what they already have ${tok('connector', 'Jamf Pro · Read a device')} and the rules in ${tok('knowledge', 'Request a laptop or monitor')}.`),
  step(`If it is a standard item, order it and assign the ticket to the hardware team ${tok('connector', 'Freshservice · Assign a ticket')}.`),
  step('Tell them how long it takes to arrive and where to collect it.'),
];

/** Getting equipment back when someone leaves. */
const returnBlocks = (): Block[] => [
  step(`Find everything assigned to them ${tok('connector', 'Jamf Pro · Read a device')}.`),
  step('Send the leaver and their manager the list, with a date and a place to hand it in.'),
  step(`When it arrives, mark each item returned ${tok('connector', 'Jamf Pro · Run a command')} and wipe the device.`),
  step(`Close the ticket ${tok('connector', 'Freshservice · Close a ticket')} with the list of what came back.`),
];

/** A rule that applies whichever job is running: requests from the leadership team go to a person first. */
const vipBlocks = (): Block[] => [
  step(`Find who is asking ${tok('fs', 'Requester email')} and check whether they are on the leadership list in ${tok('knowledge', 'Priority handling for leaders')}.`),
  step('If they are, do not try to fix it alone. Tell them you are bringing in the service desk now.', 1),
  step(`Assign the ticket to the service desk ${tok('connector', 'Freshservice · Assign a ticket')} with the priority raised ${tok('fs', 'Priority')}, and stay on the chat until someone joins.`),
];

/** The procedures that exist before anyone writes one, so every worker has something real to show. Procedures are always custom: live or draft. */
export const seedProcedures = (): Procedure[] => [
  withUses(custom('reset-password', 'tr', 'Incident Resolution', 'Reset a password after an identity check', 'When an employee cannot sign in or has forgotten their password', passwordBlocks(), 'draft', 'Just now'), [use('connector', 'Freshservice workflows'), use('knowledge', 'Freshservice')]),
  withUses(custom('seed-tr-vpn', 'tr', 'Incident Diagnosis', 'Fix a VPN that keeps dropping', 'When an employee says the VPN disconnects or will not connect', vpnBlocks(), 'active', '2 days ago'), [use('knowledge', 'Freshservice')]),
  withUses(custom('seed-tr-unlock', 'tr', 'Incident Resolution', 'Unlock an account after failed sign-ins', 'When an account is locked after too many wrong passwords', unlockBlocks(), 'active', '4 days ago'), [use('connector', 'Microsoft Entra ID'), use('connector', 'Freshservice workflows')]),
  withUses(custom('seed-tr-vip', 'tr', 'All jobs', 'Bring in a person for leadership requests', 'When the request comes from someone on the leadership list', vipBlocks(), 'active', 'Today'), [use('connector', 'Freshservice workflows'), use('knowledge', 'Files', 'Marcus Lee', 'Yesterday')]),
  withUses(custom('seed-tr-mfa', 'tr', 'Incident Resolution', 'Re-enrol MFA on a new phone', 'When an employee has a new phone and cannot approve sign-ins', mfaBlocks(), 'draft', 'Yesterday'), [use('connector', 'Microsoft Entra ID'), use('knowledge', 'Files', 'Marcus Lee', 'Yesterday')]),

  custom('seed-sh-licence', 'sh', 'Fulfillment Execution', 'Give a design or office app licence', 'When an employee asks for a licence for an approved app', licenceBlocks(), 'active', '3 days ago'),
  custom('seed-sh-install', 'sh', 'Fulfillment Execution', 'Install approved software', 'When an employee asks for an app or a licence', softwareBlocks(), 'active', 'Last week'),
  custom('seed-sh-remove', 'sh', 'Fulfillment Execution', 'Remove software that is no longer needed', 'When an employee or a manager asks to take an app off a laptop', removeSoftwareBlocks(), 'draft', 'Yesterday'),
  custom('seed-sh-review', 'sh', 'Request Validation', 'Review an app that is not on the list', 'When an employee asks for an app that is not approved', reviewAppBlocks(), 'draft', '2 days ago'),

  custom('seed-hh-laptop', 'hh', 'Fulfillment Planning', 'Request a laptop or monitor', 'When an employee asks for a laptop, a monitor or other equipment', hardwareBlocks(), 'active', '3 days ago'),
  custom('seed-hh-replace', 'hh', 'Fulfillment Execution', 'Replace a damaged device', 'When a laptop or phone is broken, lost or stolen', replaceDeviceBlocks(), 'active', 'Last week'),
  custom('seed-hh-peripherals', 'hh', 'Fulfillment Planning', 'Order a headset, keyboard or mouse', 'When an employee needs a small item for their desk', peripheralsBlocks(), 'draft', 'Yesterday'),
  custom('seed-hh-return', 'hh', 'Fulfillment Verification', 'Collect equipment when someone leaves', 'When an employee is leaving and their equipment has to come back', returnBlocks(), 'draft', '2 days ago'),
];

export const START_CHIPS: { label: string; prompt: string; blocks: () => Block[]; name: string; trigger: string }[] = [
  { label: 'Password reset', name: 'Reset a password after an identity check', trigger: 'When an employee cannot sign in or has forgotten their password', blocks: passwordBlocks, prompt: 'When an employee cannot sign in, ask for their work email and confirm who they are with the identity check. If the account is locked, unlock it. If it is urgent, stay with them until they are signed in. Then close the ticket with a note.' },
  { label: 'Laptop or monitor request', name: 'Request a laptop or monitor', trigger: 'When an employee asks for a laptop, a monitor or other equipment', blocks: hardwareBlocks, prompt: 'When an employee asks for equipment, find out what they need, check what they already have, and read the rules for their role. Engineering requests need their manager to approve. Others go to the hardware team.' },
  { label: 'Software request', name: 'Install approved software', trigger: 'When an employee asks for an app or a licence', blocks: softwareBlocks, prompt: 'When an employee asks for software, check whether it is on the approved list. If it is, tell them how to install it. If it needs a licence, add one. If it is not on the list, raise a security review.' },
  { label: 'Follow-up message', name: 'Send a follow-up to the requester', trigger: 'When an agent asks for a follow-up to the requester', blocks: followUpBlocks, prompt: 'After a ticket is updated, write a short follow-up to the requester that says what was done and what happens next. Send it in chat and add a note to the ticket.' },
];

export { newId };
