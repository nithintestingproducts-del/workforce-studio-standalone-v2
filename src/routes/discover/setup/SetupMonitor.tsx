import { SetupEmpty } from './SetupEmpty';

/** Monitor before go-live: nothing is running yet, so one line says what appears and when. */
export function SetupMonitor({ goLive }: { goLive: () => void }) {
  return (
    <SetupEmpty title="Monitor" lede="Watch your Digits work, and check how well they do it." art="monitor" goLive={goLive}
      heading="Finish setup to start monitoring"
      body="Once your Digits are live, their activity and quality scores will start appearing here." />
  );
}
