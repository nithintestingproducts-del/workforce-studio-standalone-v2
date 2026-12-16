/** The four groups Human assist sorts its capabilities into. They are also the four jobs of Freshworker, in the order a ticket needs them. */
export type AssistGroupId = 'respond' | 'context' | 'busywork' | 'content';

export const ASSIST_GROUPS: { id: AssistGroupId; /** The job's name, short enough for a picture. */ name: string; title: string; short: string }[] = [
  { id: 'context', name: 'Get context', title: 'Get context faster', short: 'Summarises the ticket and finds similar tickets, changes and what fixed them.' },
  { id: 'respond', name: 'Respond better', title: 'Respond better with less effort', short: 'Suggests replies, polishes the writing and translates, inside the ticket.' },
  { id: 'busywork', name: 'Cut the busywork', title: 'Eliminate the busywork', short: 'Writes resolution notes and incident reports, and fills in ticket fields.' },
  { id: 'content', name: 'Create content', title: 'Create content from existing knowledge', short: 'Recommends articles to link and drafts help articles from what you already know.' },
];

/** Which group each Freshservice AI capability belongs to, by name. Anything not listed is busywork. */
export const GROUP_OF: Record<string, AssistGroupId> = {
  'Writing assistant': 'respond', 'Reply suggester': 'respond', 'Multilingual reply suggester': 'respond', Translator: 'respond',
  'Ticket summariser': 'context', 'Similar ticket suggester': 'context', 'Resolution insights': 'context', 'Intelligent related changes': 'context',
  'Resolution notes generator': 'busywork', 'Post incident report generator': 'busywork', 'Test case generator': 'busywork', 'Field autofill suggester': 'busywork',
  'Knowledge content recommendations': 'content', 'Help article generator': 'content',
};
