const RADIUS = 24;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** Share of setup steps done. Brand blue while in progress, green at 100%. */
export function ProgressRing({ pct, size = 58 }: { pct: number; size?: number }) {
  const clamped = Math.max(0, Math.min(100, pct));
  return (
    <svg
      className={`ovw-ring${clamped === 100 ? ' is-done' : ''}`}
      viewBox="0 0 58 58"
      width={size}
      height={size}
      role="img"
      aria-label={`${clamped}% of setup steps done`}
    >
      <circle className="ovw-ring-track" cx="29" cy="29" r={RADIUS} />
      <circle
        className="ovw-ring-bar"
        cx="29"
        cy="29"
        r={RADIUS}
        strokeDasharray={CIRCUMFERENCE}
        strokeDashoffset={CIRCUMFERENCE * (1 - clamped / 100)}
        transform="rotate(-90 29 29)"
      />
      <text className="ovw-ring-text" x="29" y="34" textAnchor="middle">
        {clamped}%
      </text>
    </svg>
  );
}
