export type WorkerBio = {
  id: 'concierge' | 'resolver' | 'curator';
  role: string;
  does: string[];
  never: string[];
  begin: string[];
  forYou?: string;
};

export const workerBios: Record<WorkerBio['id'], WorkerBio> = {
  concierge: {
    id: 'concierge',
    role: 'The first point of contact. Your people ask it for help in Slack or Teams, and it answers or finds the right person.',
    does: [
      'Works out what someone needs, even in their own words',
      'Answers everyday questions straight away from your approved knowledge',
      'Keeps the person updated while the request is handled',
      'Hands anything it can’t solve to the right worker or person, with the context',
    ],
    never: ['Guess. It answers only from your knowledge and approved fixes.'],
    begin: ['Connect Slack or Microsoft Teams', 'Point it at your knowledge base'],
    forYou: 'Catches the simple questions in chat before they turn into tickets.',
  },
  resolver: {
    id: 'resolver',
    role: 'Works your ticket queue from first look to final check, following your playbooks.',
    does: [
      'Reads every new ticket, sorts it and sets its priority',
      'Writes the reply to the requester',
      'Works out the likely cause, then fixes it or grants access when it’s safe',
      'Checks the fix held, and hands what it can’t solve to a person with a short brief',
    ],
    never: [
      'Touch Critical or High priority tickets',
      'Reset multi-factor authentication or change roles and permissions',
      'Change anything in production',
    ],
    begin: [
      'Connect Freshservice',
      'Choose the ticket types it should take, starting with one',
      'Assign the playbooks it should follow',
    ],
  },
  curator: {
    id: 'curator',
    role: 'Keeps your knowledge base accurate, so the other two workers always have good answers to give.',
    does: [
      'Writes new articles from problems your team has just solved',
      'Spots questions that keep coming up with no good answer',
      'Refreshes articles that are out of date',
      'Retires duplicates and content nobody should read any more',
    ],
    never: ['Publish or remove an article without a person approving it first'],
    begin: ['Connect the place your knowledge lives', 'Choose who approves its articles'],
    forYou: 'Works best once a few tickets are closed, so she has something to learn from.',
  },
};

export const teamWorkerIds = ['concierge', 'resolver', 'curator'] as const;
