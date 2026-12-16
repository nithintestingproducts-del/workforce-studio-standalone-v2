/** Example data: "Replay last month". An estimate. Nothing is created or sent. */
import type { KcReplay } from '../kcTypes';

export const KC_REPLAY: KcReplay = {
  windowLabel: 'Last month',
  ticketsAnalysed: 986,
  topicsFound: 46,
  totals: { newDrafts: 23, refreshes: 17, findings: 9 },
  drafts: [
    { id: 'rd-1', article: 'Connect to the VPN from a hotel network', job: 'create', evidence: 58, why: 'Recurring issue with no article' },
    { id: 'rd-2', article: 'Set up Outlook on a new phone', job: 'create', evidence: 36, why: 'Asked again and again, no matching article' },
    { id: 'rd-3', article: 'Fix "Your account is locked" after several attempts', job: 'create', evidence: 44, why: 'The same fix was used in every resolved ticket' },
    { id: 'rd-4', article: 'Request a software licence from Self Service', job: 'create', evidence: 27, why: 'New process, nothing written down yet' },
    { id: 'rd-5', article: 'Add a shared printer on a Mac', job: 'create', evidence: 21, why: 'Only a Windows article exists' },
    { id: 'rd-6', article: 'Get access to a shared mailbox', job: 'create', evidence: 19, why: 'Recurring request with no article' },
    { id: 'rd-7', article: 'KB-204 SSO sign-in', job: 'edit', evidence: 71, why: 'The steps changed after the new sign-in went live' },
    { id: 'rd-8', article: 'KB-131 Request VPN access', job: 'edit', evidence: 33, why: 'Missing the approval step' },
    { id: 'rd-9', article: 'KB-212 Set up MFA with an authenticator app', job: 'edit', evidence: 29, why: 'Screenshots no longer match the app' },
    { id: 'rd-10', article: 'KB-087 Connect to the office printer', job: 'edit', evidence: 17, why: 'Mentions a printer that has been retired' },
  ],
  findings: [
    { id: 'rf-1', cluster: 'VPN setup (3 articles)', recommendation: 'Merge', evidence: 28 },
    { id: 'rf-2', cluster: 'MFA reset (2 articles)', recommendation: 'Merge', evidence: 12 },
    { id: 'rf-3', cluster: 'Printer setup for Windows and Mac (1 long article)', recommendation: 'Split', evidence: 9 },
    { id: 'rf-4', cluster: 'Password reset steps (2 articles)', recommendation: 'Update', evidence: 15 },
    { id: 'rf-5', cluster: 'Old guest Wi-Fi guide (replaced)', recommendation: 'Retire', evidence: 6 },
    { id: 'rf-6', cluster: 'Software install requests (2 articles)', recommendation: 'Merge', evidence: 11 },
  ],
  estimateLabel: 'estimate',
  safetyNote: 'Nothing is created or sent',
};
