import { TextButton } from '@freshworks/dew-components';
import { Card } from '../../../../components/ui';
import { money } from '../../../../lib/roi/format';
import './after.css';

export type NudgeCardProps = {
  rank: number;
  /** Where it lives: Apps, Teams, Authority, Knowledge. */
  eyebrow: string;
  title: string;
  /** The evidence behind the suggestion. */
  evidence: string;
  /** Hours a month it would add. */
  hours: number;
  /** What those hours are worth a month, in dollars. */
  dollars: number;
  /** The one primary button's label. */
  cta: string;
  onAct: () => void;
};

/** One ranked suggestion: why, how much, and one button. */
export function NudgeCard({ rank, eyebrow, title, evidence, hours, dollars, cta, onAct }: NudgeCardProps) {
  return (
    <Card className="ovw-nudge">
      <span className="ovw-rank num" aria-label={`Number ${rank}`}>
        {rank}
      </span>
      <div className="ovw-nudge-copy">
        <span className="ovw-eyebrow">{eyebrow}</span>
        <b>{title}</b>
        <p>{evidence}</p>
        <span className="ovw-gain">
          +{hours} hrs a month · {money(dollars)}
        </span>
      </div>
      <TextButton variant="primary" size="mini" type="button" onClick={onAct}>
        {cta}
      </TextButton>
    </Card>
  );
}
