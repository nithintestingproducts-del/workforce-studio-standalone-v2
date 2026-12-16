import { SetupEmpty } from './SetupEmpty';

/** Service Quality before go-live: nothing has been scored yet, so one line says what appears and when. */
export function SetupServiceQuality({ goLive }: { goLive: () => void }) {
  return (
    <SetupEmpty title="Service Quality" lede="Check how well your Digits serve people, scored against your rubrics." art="monitor" goLive={goLive}
      heading="Finish setup to start measuring quality"
      body="Once your Digits are live, their service quality scores will start appearing here." />
  );
}
