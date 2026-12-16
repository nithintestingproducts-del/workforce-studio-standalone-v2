import { TextButton } from '@freshworks/dew-components';
import { Card } from '../../../components/ui';

/** How to read the numbers. */
export function ReadingNotes({ onExplain }: { onExplain: () => void }) {
  return (
    <Card aria-labelledby="val-notes-title">
      <h3 id="val-notes-title" className="val-notes-title">How to read these numbers</h3>
      <ul className="val-notes">
        <li><b>Solved</b> means the person confirmed it, or didn’t reply for 24 hours. Reopened requests are not counted.</li>
        <li>
          <b>Each worker is credited for the work it did,</b> not for the whole request. The total for a request never goes above what your team would have spent.
        </li>
        <li><b>Saved</b> counts your team’s time only. Employees waiting less is extra.</li>
        <li>
          Change any assumption in{' '}
          <TextButton variant="link" size="default" type="button" onClick={onExplain}>How we calculate this</TextButton>
          . Past months recalculate, and the change is logged.
        </li>
      </ul>
    </Card>
  );
}
