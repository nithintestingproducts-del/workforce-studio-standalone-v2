import type { DigitId } from './data';

/** The Digits as they introduce themselves in the Freddy pane. Same copy as the step 3 rows. */
export type DigitIntro = { id: DigitId; name: string; intro: string; can: string[]; wont: string[]; wontReply: string; enabled: string; handoff: string; fallback: string };
export const INTRO: Record<string, DigitIntro> = {
  concierge: {
    id: 'concierge', name: 'Employee Concierge',
    intro: "I'm the front door. Every employee request on Slack, Teams or the portal comes to me first.",
    can: ['Answer how-to questions from your articles, on the spot', 'Work out what each request needs and route it to the right Digit', 'Raise the ticket with the details already filled in'],
    wont: ["I won't change accounts, devices or permissions", "I hand off anything I'm unsure about to your team"],
    wontReply: "I won't change accounts, devices or permissions. When I don't know the answer, I tell the employee I'm passing it on, then hand it to Ticket Resolver or your team with everything I've learned.",
    enabled: "I'm enabled. I'll greet every employee request first, answer what I can and hand the rest to the right Digit. I start in test mode, so nothing reaches employees yet.",
    handoff: "I read each request and work out what it needs. Access, password and VPN fixes go to Ticket Resolver, and I pass on what the employee already told me. Anything that needs a person goes to your team with the full context.",
    fallback: "I can show you on a real example. Want me to test on ticket #4821, where I hand a VPN issue to Ticket Resolver?",
  },
  resolver: {
    id: 'resolver', name: 'Ticket Resolver',
    intro: 'I take the tickets Employee Concierge hands over and resolve them end to end, following your SOPs.',
    can: ['Reset passwords and unlock accounts', 'Fix VPN and access issues, step by step', 'Write the resolution back to the ticket'],
    wont: ["I won't change admin permissions", "I won't act on high-risk requests without your approval", "I hand off anything I'm unsure about"],
    wontReply: "I won't change admin permissions, and I won't act on high-risk requests without your approval. Hardware repairs and anything that needs a person on site go to your team with the diagnosis already written up.",
    enabled: "I'm enabled. I'll take the tickets Concierge hands over and resolve access, password and VPN issues end to end, in test mode on your past tickets first.",
    handoff: "I take tickets from Employee Concierge with the details already filled in. If a fix needs an article, I ask Knowledge Curator for it. Anything high-risk or unsure goes to your team with my diagnosis and a draft reply.",
    fallback: "I can show you on a real example. Want me to test on ticket #4821, a VPN sign-in that Employee Concierge hands to me?",
  },
  curator: {
    id: 'curator', name: 'Knowledge Curator',
    intro: 'I keep your answers current, so every Digit answers from what is true today.',
    can: ['Draft articles where tickets have no answer', 'Flag articles that are stale or contradict each other', 'Hand the right article to the Digit working a ticket'],
    wont: ["I won't publish anything without your approval", "I won't edit sources you haven't connected"],
    wontReply: "I won't publish anything without your approval, and I won't edit sources you haven't connected. Every draft waits in Approvals for you.",
    enabled: "I'm enabled. I'll draft the missing articles and flag stale ones, and nothing is published until you approve it.",
    handoff: "When Ticket Resolver needs an answer that isn't written down yet, I hand over the closest article or draft a new one. New drafts wait in Approvals until you approve them.",
    fallback: "I can show you on a real example. Want me to test on ticket #4821, where I give Ticket Resolver the VPN setup article?",
  },
};

export const TICKET = { id: '#4821', title: "Can't connect to VPN after macOS update", from: 'Priya Raman, Marketing', body: "Since this morning's macOS update the VPN won't connect. It says authentication failed. I have a client call at 11." };
export const TEST_PROMPT = 'Test on ticket ' + TICKET.id;
export const WONT_PROMPT = "What won't you do?";
export const HANDOFF_PROMPT = 'How do you hand off?';
