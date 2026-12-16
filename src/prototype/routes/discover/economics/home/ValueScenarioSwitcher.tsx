import { Portal } from '../../monitor/performance/ui/kit';
import { MTTR_SCENARIOS, useMttrScenario, type MttrScenario } from './mttrScenario';
import '../../monitor/performance/performance.css';

/** Bottom right of Value, the same control as Service Quality's: picks the demo scenario for the MTTR card. */
export function ValueScenarioSwitcher() {
  const [scenario, setScenario] = useMttrScenario();
  return (
    <Portal>
      <div className="pf-switcher pf-switcher-row">
        <label className="pf-switcher-btn"><span>Scenario</span>
          <select aria-label="Scenario" value={scenario} onChange={(e) => setScenario(e.target.value as MttrScenario)}>
            {MTTR_SCENARIOS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </label>
      </div>
    </Portal>
  );
}
