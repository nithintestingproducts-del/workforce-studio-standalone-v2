/** Live status dots next to a worker (running, slowed, paused). Example data from the dashboard's starting state. */
const BASE_STATUS: Record<string, { glyph: string; label: string; tone: 'ok' | 'warn' | 'muted' | 'bad' }> = {
  wc: { glyph: '●', label: 'Running', tone: 'ok' },
  tr: { glyph: '●', label: 'Running', tone: 'ok' },
  sh: { glyph: '◐', label: 'Slowed', tone: 'warn' },
  hh: { glyph: '●', label: 'Running', tone: 'ok' },
  kc: { glyph: '❚❚', label: 'Paused', tone: 'muted' },
};

/** In the Issue story Ticket Resolver is slowed. */
export const liveStatusFor = (scenario: 'live' | 'issue'): typeof BASE_STATUS => (scenario === 'issue' ? { ...BASE_STATUS, tr: { glyph: '\u25D0', label: 'Slowed', tone: 'warn' } } : BASE_STATUS);
