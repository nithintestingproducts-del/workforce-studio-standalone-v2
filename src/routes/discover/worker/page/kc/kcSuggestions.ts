/*
  The Knowledge Curator suggestions, as the base product shows them (digitskb.deploygenie.org/knowledge-base/kc-suggestions).
  Same articles, same words, so a card here and the suggestion there are the same thing. The ticket counts on new and updated
  articles are example figures: the base product does not state them. AI readiness is left out on purpose.
*/
export const BASE = 'https://digitskb.deploygenie.org/knowledge-base';

export type SuggestedArticle = { title: string; blurb: string; date: string; folder: string; href: string | null; tickets: number; summary: string[] };

export const NEW_ARTICLES: SuggestedArticle[] = [
  {
    "title": "Reset MFA after changing phones",
    "blurb": "Steps to move your authenticator to a new phone. Covers removing the old device and registering the new one from Security info.",
    "date": "Oct 19, 2026",
    "folder": "IT",
    "href": "/knowledge-base/article/reset-mfa",
    "tickets": 22,
    "summary": [
      "Turn the steps into a numbered list, so people can keep their place.",
      "Name the exact path to Security info: My Sign-ins › Security info.",
      "Add a short description of the screenshot for screen readers."
    ]
  },
  {
    "title": "Laptop dock not detected",
    "blurb": "What to try when a laptop doesn't recognise its dock or external monitors. Covers cables, driver updates and a firmware reset.",
    "date": "Oct 17, 2026",
    "folder": "Hybrid",
    "href": null,
    "tickets": 9,
    "summary": []
  },
  {
    "title": "Install approved software",
    "blurb": "How to find and install company-approved apps from the software centre, and how to request one that isn't listed.",
    "date": "Oct 14, 2026",
    "folder": "IT",
    "href": null,
    "tickets": 14,
    "summary": [
      "Name the software centre. People searched for the old app store."
    ]
  },
  {
    "title": "Troubleshoot slow home Wi-Fi",
    "blurb": "Quick checks for slow or dropping home Wi-Fi: restart the router, switch to the 5 GHz band and test your speed.",
    "date": "Oct 2, 2026",
    "folder": "Remote",
    "href": null,
    "tickets": 17,
    "summary": [
      "Add the router restart step. It fixed most of the recent tickets.",
      "Explain the 5 GHz band. People stayed on the slow one."
    ]
  },
  {
    "title": "Printer setup on macOS",
    "blurb": "How to add an office printer on a Mac, pick the right driver and print a test page.",
    "date": "Sep 26, 2026",
    "folder": "In-office",
    "href": null,
    "tickets": 8,
    "summary": []
  }
];

export const UPDATED_ARTICLES: SuggestedArticle[] = [
  {
    "title": "Troubleshooting Network Connectivity Issues in Office Bays",
    "blurb": "Step-by-step checks for office bays with no or slow network. Two steps no longer help and the macOS driver path is missing.",
    "date": "Oct 21, 2026",
    "folder": "In-office",
    "href": "/knowledge-base/article/network-connectivity",
    "tickets": 14,
    "summary": [
      "Remove the Wi-Fi range step. None of the 14 tickets came down to range.",
      "Remove the network-adapter step. It isn’t what agents fixed.",
      "Add the macOS driver path. Agents kept writing it into tickets.",
      "Add the interference checks. They aren’t in the article today.",
      "Shorten the introduction to one sentence.",
      "Add a short heading to each group of steps."
    ]
  },
  {
    "title": "Outlook keeps asking for a password",
    "blurb": "What to do when Outlook keeps prompting for a password after the latest update, including the credential reset.",
    "date": "Oct 18, 2026",
    "folder": "IT",
    "href": null,
    "tickets": 36,
    "summary": [
      "Drop the “re-enter your password” step. It hasn’t fixed a single ticket since the Outlook update.",
      "Add the credential reset. That’s what agents did in most of the 36 tickets.",
      "Explain the new sign-in window. People keep asking what it is.",
      "Number the steps so they’re easier to follow.",
      "Add a line for Mac users. A few people got stuck there."
    ]
  },
  {
    "title": "Request access to a shared drive",
    "blurb": "How to request access to a team drive and who approves it. The approval step is out of date.",
    "date": "Oct 15, 2026",
    "folder": "Workplace",
    "href": null,
    "tickets": 19,
    "summary": [
      "Move the approval step to the top. Requests stalled there in 11 of the last 19 tickets.",
      "Add the manager’s name field. Agents kept asking for it.",
      "Name the exact drive path. People pasted the wrong link."
    ]
  },
  {
    "title": "Book a desk in the office",
    "blurb": "How to reserve a desk or room for an office day. The booking link and the cancellation rule need fixing.",
    "date": "Oct 9, 2026",
    "folder": "In-office",
    "href": null,
    "tickets": 12,
    "summary": [
      "Update the floor list. Floor 4 can’t be booked any more.",
      "Add how to cancel a booking. It was the second most common question."
    ]
  },
  {
    "title": "Set up email on a mobile device",
    "blurb": "Adding your work email on iOS and Android. The Android steps use screens that no longer exist.",
    "date": "Oct 8, 2026",
    "folder": "General",
    "href": null,
    "tickets": 22,
    "summary": [
      "Replace the old app name. It was renamed in September.",
      "Add the Android steps. Only iPhone steps are covered today.",
      "Explain the sign-in code prompt. People think it’s an error.",
      "Drop the manual server settings. Autodiscover handles them now.",
      "Number the steps so they’re easier to follow.",
      "Add a line for personal devices. A few people asked about it."
    ]
  },
  {
    "title": "Reset a forgotten Windows password",
    "blurb": "Getting back into a Windows laptop when you forget your password. The self-service route isn’t mentioned.",
    "date": "Sep 28, 2026",
    "folder": "IT",
    "href": null,
    "tickets": 28,
    "summary": [
      "Add the self-service reset link. It fixed most of the 28 tickets.",
      "Drop the “call the help desk” step. It’s no longer needed.",
      "Explain the lock-out time. People wait the wrong amount of time.",
      "Add a line for remote employees. They can’t use the office reset kiosk."
    ]
  }
];

export type GroupArticle = {
  name: string; folder: string; keep: boolean; lines: string[]; status?: string; match?: number; updated: string;
};
export type ArticleGroup = { id: string; kind: 'conflict' | 'duplicate'; title: string; summary: string; tickets: number; articles: GroupArticle[] };

export const GROUPS: ArticleGroup[] = [
  {
    id: 'laptop', kind: 'conflict', title: 'Laptop refresh rules don’t line up', tickets: 23,
    summary: '23 resolved tickets show people getting different answers about laptop refreshes. The 2026 policy says every 5 years and that the IT asset team approves. The 2023 policy and the hardware FAQ still say 4 years and manager approval.',
    articles: [
      { name: 'Laptop refresh policy (2026)', folder: 'IT › Hardware', keep: true, updated: 'Mar 12', lines: ['Laptops are replaced every 5 years.', 'The IT asset team approves requests.'] },
      { name: 'Lost or stolen laptop policy', folder: 'IT › Hardware', keep: true, updated: 'Feb 2', lines: ['Replacements follow the same 5-year cycle.'] },
      { name: 'Laptop refresh policy (2023)', folder: 'IT › Hardware', keep: false, updated: 'Aug 3, 2023', lines: ['Says laptops are replaced every 4 years.', 'Says your manager approves requests.'] },
      { name: 'Hardware upgrade FAQ', folder: 'General', keep: false, updated: 'Nov 14, 2023', lines: ['Says laptops are replaced every 4 years.'] },
    ],
  },
  {
    id: 'vpn', kind: 'conflict', title: 'People are being sent to two different VPN apps', tickets: 31,
    summary: '31 resolved tickets show people installing the wrong VPN app. VPN setup for remote employees points to GlobalProtect, while the Remote access guide still points to Cisco AnyConnect.',
    articles: [
      { name: 'VPN setup for remote employees', folder: 'Remote', keep: true, updated: 'Mar 12', lines: ['Tells people to install GlobalProtect from Self Service.'] },
      { name: 'Remote access guide', folder: 'Remote', keep: false, updated: 'Jun 9, 2023', lines: ['Tells people to install Cisco AnyConnect.'] },
    ],
  },
  {
    id: 'password-reset', kind: 'duplicate', title: 'Password reset is explained in 5 articles', tickets: 17,
    summary: '17 resolved tickets show people finding different password reset guides for the same question. Two of the articles repeat the same steps almost word for word, and two more give the same answer in different words.',
    articles: [
      { name: 'Reset your password', folder: 'IT › Accounts', keep: true, updated: 'Oct 3, 2026', status: 'Most complete version', lines: ['Covers the self-service reset, the MFA prompt and what to do if the email never arrives.'] },
      { name: 'Forgot password? Reset it yourself', folder: 'IT › Accounts', keep: false, updated: 'Jul 21, 2025', status: 'Repeats the same steps', match: 94, lines: ['9 of its 10 steps match Reset your password word for word.', 'Adds the fix for a reset email that never arrives.'] },
      { name: 'Self-service password reset steps', folder: 'IT › Accounts', keep: false, updated: 'Apr 8, 2025', status: 'Repeats part of the steps', match: 68, lines: ['6 of its 9 steps overlap with Reset your password.', 'Adds that the reset link expires after 15 minutes.'] },
      { name: 'I can’t log in, what should I do?', folder: 'General', keep: false, updated: 'Jan 30, 2025', status: 'Same answer, different wording', match: 72, lines: ['Tells people to reset their password, in a short paragraph instead of steps.'] },
      { name: 'Unlock your account after too many attempts', folder: 'IT › Accounts', keep: true, updated: 'Sep 11, 2026', status: 'Same fix, different situation', lines: ['Also ends with a password reset, but starts from a locked account.', 'Has unlock steps the other articles don’t cover.'] },
    ],
  },
];
