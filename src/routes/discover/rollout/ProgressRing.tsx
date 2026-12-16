/** A small ring with the percentage inside. `value` is 0 to 1. */
export function ProgressRing({ value, label }: { value: number; label: string }) {
  const r = 22;
  const c = 2 * Math.PI * r;
  const pct = Math.round(value * 100);
  return (
    <svg className="ro-ring" viewBox="0 0 52 52" role="img" aria-label={`${label}: ${pct}%`}>
      <circle className="ro-ring-track" cx="26" cy="26" r={r} />
      <circle className="ro-ring-bar" cx="26" cy="26" r={r} strokeDasharray={c} strokeDashoffset={c * (1 - value)} transform="rotate(-90 26 26)" />
      <text x="26" y="30" textAnchor="middle" className="ro-ring-text">{pct}%</text>
    </svg>
  );
}
