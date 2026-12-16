export type TicketCategory = {
  name: string;
  tickets: number;
  minutes: number;
  workerId: 'resolver' | null;
};

export type DryRunTicket = {
  id: string;
  title: string;
  note: string;
  outcome: 'Would handle' | 'Hands to a person' | 'Not covered';
};

export type TicketAnalysis = {
  categories: TicketCategory[];
  totalTickets: number;
  totalHours: number;
  coveredTickets: number;
  coveredHours: number;
  coveredShare: number;
  coveredTimeShare: number;
  hardwareTimeShare: number;
  coveredNames: string;
  dryRun: DryRunTicket[];
  dryRunHandled: number;
};

function hours(category: TicketCategory) {
  return (category.tickets * category.minutes) / 60;
}

/** Example Freshservice history. Swap this for a live read later. */
export function getTicketAnalysis(): TicketAnalysis {
  const categories: TicketCategory[] = [
    { name: 'Password & access', tickets: 1204, minutes: 8, workerId: 'resolver' },
    { name: 'Software & licences', tickets: 428, minutes: 14, workerId: 'resolver' },
    { name: 'Policy questions', tickets: 318, minutes: 11, workerId: 'resolver' },
    { name: 'Hardware failure', tickets: 1840, minutes: 34, workerId: null },
    { name: 'Expenses', tickets: 203, minutes: 19, workerId: null },
  ];
  const totalTickets = categories.reduce((sum, category) => sum + category.tickets, 0);
  const totalHours = categories.reduce((sum, category) => sum + hours(category), 0);
  const covered = categories.filter((category) => category.workerId);
  const coveredTickets = covered.reduce((sum, category) => sum + category.tickets, 0);
  const coveredHours = covered.reduce((sum, category) => sum + hours(category), 0);
  const hardware = categories[3];
  const dryRun: DryRunTicket[] = [
    {
      id: '#4821',
      title: 'Locked out of my account',
      note: 'Resets the password and drafts the reply',
      outcome: 'Would handle',
    },
    {
      id: '#4822',
      title: 'Need a Figma licence',
      note: 'Grants one from a spare seat',
      outcome: 'Would handle',
    },
    {
      id: '#4823',
      title: 'How much parental leave do I get?',
      note: 'Answers from the HR policy',
      outcome: 'Would handle',
    },
    {
      id: '#4824',
      title: 'Please reset my MFA',
      note: 'Never done alone. Hands it to IT Support with a brief',
      outcome: 'Hands to a person',
    },
    {
      id: '#4825',
      title: 'My laptop screen is cracked',
      note: 'No worker takes hardware failures yet',
      outcome: 'Not covered',
    },
  ];

  return {
    categories,
    totalTickets,
    totalHours,
    coveredTickets,
    coveredHours,
    coveredShare: Math.round((coveredTickets / totalTickets) * 100),
    coveredTimeShare: Math.round((coveredHours / totalHours) * 100),
    hardwareTimeShare: Math.round((hours(hardware) / totalHours) * 100),
    coveredNames: covered.map((category) => category.name.toLowerCase()).join(', '),
    dryRun,
    dryRunHandled: dryRun.filter((ticket) => ticket.outcome === 'Would handle').length,
  };
}

export function formatCount(value: number) {
  return Math.round(value).toLocaleString('en-US');
}

export function categoryHours(category: TicketCategory) {
  return hours(category);
}
