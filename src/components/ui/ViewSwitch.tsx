import './view-switch.css';
import { Tip } from './Tip';

/** Rows or cards: two icon buttons in one small frame, the same on every page that lists insights both ways. */
export function ViewSwitch({ value, onChange, label = 'View' }: { value: 'rows' | 'cards'; onChange: (next: 'rows' | 'cards') => void; label?: string }) {
  return (
    <div className="vs" role="group" aria-label={label}>
      <Tip label="Rows"><button type="button" aria-pressed={value === 'rows'} aria-label="Rows" onClick={() => onChange('rows')}>
        <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true"><rect x="2.5" y="2.5" width="11" height="4" rx="1" /><rect x="2.5" y="9.5" width="11" height="4" rx="1" /></svg>
      </button></Tip>
      <Tip label="Cards"><button type="button" aria-pressed={value === 'cards'} aria-label="Cards" onClick={() => onChange('cards')}>
        <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true"><rect x="2.5" y="2.5" width="4.5" height="4.5" rx="1" /><rect x="9" y="2.5" width="4.5" height="4.5" rx="1" /><rect x="2.5" y="9" width="4.5" height="4.5" rx="1" /><rect x="9" y="9" width="4.5" height="4.5" rx="1" /></svg>
      </button></Tip>
    </div>
  );
}
