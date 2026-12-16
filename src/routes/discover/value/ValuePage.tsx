import { LiveGate } from '../components/LiveGate';
import { ValueGate } from './ValueGate';
import { ValueLive } from './ValueLive';
import { PrototypeEconomicsPage, PrototypeValueHome } from '../../../prototype';
import { VALUE_LANDING } from '../landing';
import { SetupValue } from '../setup/SetupValue';

/** Value, rebuilt from the deployed prototype: crew capacity, worker cards, and how the hours were earned. */
export function ValuePageData() {
  return (
    <ValueGate>
      <ValueLive />
    </ValueGate>
  );
}

/** Setup shows what to expect on day one; Live shows the Economics page from the Digits_All prototype. */
export default function ValuePage() {
  return (
    <LiveGate title="Value" setup={({ goLive }) => <SetupValue goLive={goLive} />}>
      {VALUE_LANDING ? <PrototypeValueHome /> : <PrototypeEconomicsPage />}
    </LiveGate>
  );
}
