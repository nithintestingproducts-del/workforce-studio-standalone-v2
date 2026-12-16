/** The human agent: a person with a headset, in the same squircle tile the workers use. Warm, so it reads as "a person" next to the workers' cool art. */
export function HumanAgentIcon({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" role="img" aria-label="Human agents" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="ha-agent-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFB86B" />
          <stop offset="1" stopColor="#F2603C" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="10" fill="url(#ha-agent-bg)" />
      <circle cx="16" cy="12.6" r="4.2" fill="#fff" />
      <path d="M7.8 26c.7-4.6 4-7 8.2-7s7.5 2.4 8.2 7z" fill="#fff" />
      <path d="M10.4 13.2v-1.4a5.6 5.6 0 0 1 11.2 0v1.4" fill="none" stroke="#7A2A12" strokeWidth="1.6" strokeLinecap="round" />
      <rect x="8.9" y="12.4" width="2.6" height="4.4" rx="1.3" fill="#7A2A12" />
      <rect x="20.5" y="12.4" width="2.6" height="4.4" rx="1.3" fill="#7A2A12" />
      <path d="M21.8 16.8c0 2-1.6 3-3.6 3" fill="none" stroke="#7A2A12" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="17.9" cy="19.8" r="1" fill="#7A2A12" />
    </svg>
  );
}
