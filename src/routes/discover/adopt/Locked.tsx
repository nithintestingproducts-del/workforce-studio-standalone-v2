import type { ReactNode } from 'react';
import { Tip } from '../../../components/ui/Tip';
import './adopt.css';

/** A control that is off for now, with why on hover and focus (Dew's tooltip). Used where DW Opt-in / Opt-out locks running workers. */
export function Locked({ tip, children }: { tip: string; children: ReactNode }) {
  return <Tip label={tip}><span className="adopt-locked" tabIndex={0} aria-label={tip}>{children}</span></Tip>;
}
