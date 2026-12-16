import { SetupEmpty } from './SetupEmpty';

/** Value before go-live: nothing to count yet, so one line says what starts and when. */
export function SetupValue({ goLive }: { goLive: () => void }) {
  return (
    <SetupEmpty title="Value" lede="How much capacity your Digits create." art="value" goLive={goLive}
      heading="Finish setup to start seeing value"
      body="Once your Digits are live, the hours they save and the work they handle will start appearing here." />
  );
}
