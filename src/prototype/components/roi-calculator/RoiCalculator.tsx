import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Segmented } from '../ui';
import { REQUEST_TYPES, type RequestType } from '../../lib/roi/mock';
import { CalcNote } from './CalcNote';
import { CalcResults } from './CalcResults';
import { toRows, type CalcMode } from './calc';
import { useCalculator } from './useCalculator';
import './calculator.css';

export type RoiCalculatorProps = {
  /** Where it starts. With `allowModeSwitch` the reader can change it. */
  mode: CalcMode;
  allowModeSwitch?: boolean;
  /** Last month's request kinds for data mode. Defaults to the onboarding data. */
  requestTypes?: RequestType[];
  /** Hourly cost and hours in a month. Defaults to the saved assumptions. Never written back. */
  seed?: { rate: number; hoursPerMonth: number };
  /** `page` is the public page; `compact` stacks the results in 2 columns (a sheet or a card). */
  layout: 'page' | 'compact';
  /** "Use my own data". Without it, the button switches to data mode (when switching is allowed). */
  onUseOwnData?: () => void;
  /** Hides "See it after launch" in data mode. */
  hideAfterLaunchCta?: boolean;
};

const MODES = [
  { id: 'estimate', label: 'Estimate' },
  { id: 'data', label: 'From your data' },
];

export function RoiCalculator({
  mode: initialMode, allowModeSwitch = false, requestTypes = REQUEST_TYPES, seed, layout, onUseOwnData, hideAfterLaunchCta = false,
}: RoiCalculatorProps) {
  const [picked, setPicked] = useState<CalcMode>(initialMode);
  const mode = allowModeSwitch ? picked : initialMode;
  const navigate = useNavigate();
  const rows = useMemo(() => toRows(requestTypes), [requestTypes]);
  const run = useCalculator(mode, rows, seed);
  const useOwn = onUseOwnData ?? (allowModeSwitch ? () => setPicked('data') : undefined);

  return (
    <div className={`rc is-${layout}`}>
      {allowModeSwitch ? <Segmented label="Calculator mode" options={MODES} value={mode} onChange={(id) => setPicked(id === 'data' ? 'data' : 'estimate')} /> : null}
      <div className="rc-results">
        <CalcResults run={run} />
        <CalcNote
          mode={mode}
          onUseOwnData={useOwn}
          onAfterLaunch={hideAfterLaunchCta ? undefined : () => navigate('/discover/economics')}
        />
      </div>
    </div>
  );
}
