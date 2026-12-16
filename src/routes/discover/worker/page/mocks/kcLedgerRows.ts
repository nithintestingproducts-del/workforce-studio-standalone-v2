/**
 * Example data: the 52 proposals Knowledge Curator made in the last 30 days (Acme Corp, day 60).
 * Newest first. The rows are built to tie to the section 8 numbers; kcInvariants proves it.
 */
import type { KcLedgerRow } from '../kcTypes';

type R = Omit<KcLedgerRow, 'id'>;

const rows: R[] = [
  // Week 1 (0 to 6 days ago): 15
  { job: 'create', article: 'Connect to the new VPN client', status: 'waiting', daysAgo: 0, evidence: 64, expiresInDays: 30 },
  { job: 'conflicts', article: 'MFA reset (2 articles)', status: 'waiting', daysAgo: 0, evidence: 14, recommendation: 'Merge', expiresInDays: 30 },
  { job: 'edit', article: 'KB-204 SSO sign-in', status: 'waiting', daysAgo: 1, evidence: 79, expiresInDays: 29 },
  { job: 'create', article: 'Reset a password', status: 'published', daysAgo: 2, evidence: 51, approvedBy: 'Priya S.', edit: 'asIs' },
  { job: 'edit', article: 'KB-131 Request VPN access', status: 'published', daysAgo: 2, evidence: 36, approvedBy: 'Priya S.', edit: 'minor' },
  { job: 'create', article: 'Set up a shared mailbox in Outlook', status: 'accepted', daysAgo: 3, evidence: 18, approvedBy: 'Marcus T.', edit: 'minor' },
  { job: 'edit', article: 'KB-087 Connect to the office printer', status: 'published', daysAgo: 3, evidence: 24, approvedBy: 'Marcus T.', edit: 'asIs' },
  { job: 'conflicts', article: 'VPN setup (3 articles)', status: 'waiting', daysAgo: 3, evidence: 31, recommendation: 'Merge', expiresInDays: 27, needsReview: true },
  { job: 'edit', article: 'Install Acrobat Pro', status: 'dismissed', daysAgo: 4, evidence: 8, reason: 'Already covered elsewhere' },
  { job: 'create', article: 'Fix "printer offline" on the third floor printers', status: 'waiting', daysAgo: 5, evidence: 22, expiresInDays: 25 },
  { job: 'create', article: 'Enrol a new laptop in Intune', status: 'published', daysAgo: 5, evidence: 33, approvedBy: 'Ana R.', edit: 'major' },
  { job: 'edit', article: 'KB-052 Map a shared drive on Windows', status: 'published', daysAgo: 5, evidence: 15, approvedBy: 'Daniel K.', edit: 'asIs' },
  { job: 'create', article: 'Connect to office Wi-Fi on a personal phone', status: 'published', daysAgo: 6, evidence: 27, approvedBy: 'Priya S.', edit: 'asIs' },
  { job: 'edit', article: 'KB-176 Enrol your phone for email', status: 'published', daysAgo: 6, evidence: 28, approvedBy: 'Ana R.', edit: 'major' },
  { job: 'conflicts', article: 'Printer setup for Windows and Mac (1 long article)', status: 'waiting', daysAgo: 6, evidence: 9, recommendation: 'Split', expiresInDays: 24 },
  // Week 2 (7 to 13 days ago): 12
  { job: 'create', article: 'Request access to a shared drive', status: 'published', daysAgo: 8, evidence: 19, approvedBy: 'Daniel K.', edit: 'asIs' },
  { job: 'edit', article: 'KB-143 Fix a slow laptop', status: 'published', daysAgo: 8, evidence: 20, approvedBy: 'Ana R.', edit: 'asIs' },
  { job: 'edit', article: 'KB-099 Request a new monitor', status: 'waiting', daysAgo: 9, evidence: 13, expiresInDays: 21, needsReview: true },
  { job: 'create', article: 'Fix one user’s Outlook rule after a mailbox migration', status: 'dismissed', daysAgo: 10, evidence: 5, reason: 'Too specific to one case' },
  { job: 'conflicts', article: 'Password reset steps (2 articles)', status: 'waiting', daysAgo: 10, evidence: 18, recommendation: 'Update', expiresInDays: 20 },
  { job: 'create', article: 'Install a software package from Self Service', status: 'published', daysAgo: 11, evidence: 41, approvedBy: 'Marcus T.', edit: 'minor' },
  { job: 'edit', article: 'KB-066 Update your screen lock timeout', status: 'dismissed', daysAgo: 11, evidence: 6, reason: 'Not accurate' },
  { job: 'bootstrap', article: 'Book a meeting room and its display', status: 'published', daysAgo: 12, evidence: 14, approvedBy: 'Daniel K.', edit: 'asIs' },
  { job: 'bootstrap', article: 'Report a faulty door badge reader', status: 'accepted', daysAgo: 12, evidence: 9, approvedBy: 'Ana R.', edit: 'minor' },
  { job: 'bootstrap', article: 'Set up a hot desk dock and monitors', status: 'accepted', daysAgo: 12, evidence: 11, approvedBy: 'Marcus T.', edit: 'major' },
  { job: 'bootstrap', article: 'Set up a desk phone', status: 'waiting', daysAgo: 12, evidence: 7, expiresInDays: 18, needsReview: true },
  { job: 'edit', article: 'KB-158 Connect to Wi-Fi on a Mac', status: 'published', daysAgo: 12, evidence: 17, approvedBy: 'Priya S.', edit: 'asIs' },
  // Week 3 (14 to 20 days ago): 14
  { job: 'create', article: 'Set up multi-factor sign-in on a new phone', status: 'published', daysAgo: 14, evidence: 47, approvedBy: 'Ana R.', edit: 'asIs' },
  { job: 'edit', article: 'KB-212 Set up MFA with an authenticator app', status: 'published', daysAgo: 14, evidence: 44, approvedBy: 'Marcus T.', edit: 'minor' },
  { job: 'create', article: 'Order a replacement laptop charger', status: 'published', daysAgo: 15, evidence: 12, approvedBy: 'Daniel K.', edit: 'asIs' },
  { job: 'edit', article: 'KB-190 Reset a forgotten password', status: 'accepted', daysAgo: 15, evidence: 32, approvedBy: 'Daniel K.', edit: 'minor' },
  { job: 'conflicts', article: 'Old guest Wi-Fi guide (replaced)', status: 'waiting', daysAgo: 15, evidence: 7, recommendation: 'Retire', expiresInDays: 15 },
  { job: 'create', article: 'Join a video meeting from a meeting room screen', status: 'waiting', daysAgo: 16, evidence: 16, expiresInDays: 14, needsReview: true },
  { job: 'create', article: 'Unlock a locked Windows account', status: 'dismissed', daysAgo: 17, evidence: 26, reason: 'Already covered elsewhere' },
  { job: 'edit', article: 'KB-121 Order a replacement keyboard', status: 'published', daysAgo: 17, evidence: 10, approvedBy: 'Ana R.', edit: 'asIs' },
  { job: 'create', article: 'Request a software licence', status: 'published', daysAgo: 18, evidence: 21, approvedBy: 'Priya S.', edit: 'minor' },
  { job: 'edit', article: 'KB-074 Share a calendar', status: 'dismissed', daysAgo: 18, evidence: 9, reason: 'Already covered elsewhere' },
  { job: 'edit', article: 'KB-165 Install the VPN client on Windows', status: 'published', daysAgo: 19, evidence: 38, approvedBy: 'Priya S.', edit: 'major' },
  { job: 'conflicts', article: 'Software install requests (2 articles)', status: 'waiting', daysAgo: 19, evidence: 12, recommendation: 'Merge', expiresInDays: 11, needsReview: true },
  { job: 'create', article: 'Set up a work email signature', status: 'accepted', daysAgo: 20, evidence: 14, approvedBy: 'Marcus T.', edit: 'asIs' },
  { job: 'edit', article: 'KB-110 Request a software licence for a contractor', status: 'dismissed', daysAgo: 20, evidence: 5, reason: 'Out of scope' },
  // Week 4 (21 to 29 days ago): 11
  { job: 'create', article: 'Connect a headset to your laptop', status: 'published', daysAgo: 21, evidence: 9, approvedBy: 'Ana R.', edit: 'asIs' },
  { job: 'create', article: 'Request a new starter laptop', status: 'published', daysAgo: 22, evidence: 31, approvedBy: 'Daniel K.', edit: 'major' },
  { job: 'conflicts', article: 'Acrobat install (2 articles)', status: 'waiting', daysAgo: 22, evidence: 8, recommendation: 'Merge', expiresInDays: 8 },
  { job: 'create', article: 'Set up VPN on a personal tablet', status: 'dismissed', daysAgo: 24, evidence: 7, reason: 'Not accurate' },
  { job: 'conflicts', article: 'Laptop refresh policy (2 articles)', status: 'waiting', daysAgo: 24, evidence: 10, recommendation: 'Update', expiresInDays: 6 },
  { job: 'edit', article: 'KB-139 Remove a device from Intune', status: 'waiting', daysAgo: 25, evidence: 12, expiresInDays: 5 },
  { job: 'create', article: 'Map a network drive on a Mac', status: 'waiting', daysAgo: 26, evidence: 11, expiresInDays: 4 },
  { job: 'edit', article: 'KB-094 Fix Outlook not syncing', status: 'published', daysAgo: 26, evidence: 23, approvedBy: 'Marcus T.', edit: 'minor' },
  { job: 'create', article: 'Onboarding checklist for new starters', status: 'published', daysAgo: 27, evidence: 38, approvedBy: 'Priya S.', edit: 'major' },
  { job: 'create', article: 'Unlock your account with self-service', status: 'published', daysAgo: 28, evidence: 29, approvedBy: 'Ana R.', edit: 'asIs' },
  { job: 'edit', article: 'KB-183 Change your MFA phone number', status: 'published', daysAgo: 29, evidence: 18, approvedBy: 'Daniel K.', edit: 'asIs' },
];

export const KC_LEDGER: KcLedgerRow[] = rows.map((row, i) => ({ id: `KCP-${3001 + i}`, ...row }));
