import { useNavigate } from 'react-router-dom';
import { TextButton } from '@freshworks/dew-components';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Locked } from '../adopt/Locked';
import './setup.css';

type Art = 'value' | 'monitor' | 'improve';

/** Two small line illustrations in the brand colour: a clock on a coin, time turned into value, for Value, a pulse on a screen for Monitor. */
function Illustration({ kind }: { kind: Art }) {
  return (
    <svg className="su-art" viewBox="0 0 160 120" fill="none" aria-hidden="true">
      <circle cx="80" cy="62" r="52" className="su-art-bg" />
      {kind === 'value' ? (
        <>
          <circle cx="80" cy="62" r="30" className="su-art-screen" />
          <circle cx="80" cy="62" r="22" className="su-art-soft" />
          <path d="M80 48 V62 L90 68" className="su-art-line" />
          <path d="M46 40 L52 34 M114 40 L108 34 M80 22 V28" className="su-art-line" />
          <path d="M104 96 L116 84 L124 90 L140 72" className="su-art-line" />
          <path d="M132 72 H140 V80" className="su-art-line" />
        </>
      ) : kind === 'improve' ? (
        <>
          <rect x="34" y="30" width="92" height="64" rx="10" className="su-art-screen" />
          <path d="M50 78 L66 62 L78 70 L110 46" className="su-art-line" />
          <path d="M100 46 H110 V56" className="su-art-line" />
          <circle cx="50" cy="78" r="4" className="su-art-bold" />
          <path d="M70 104 H90" className="su-art-line" />
        </>
      ) : (
        <>
          <rect x="34" y="34" width="92" height="60" rx="10" className="su-art-screen" />
          <path d="M44 66 H62 L70 48 L82 82 L92 58 H116" className="su-art-line" />
          <path d="M70 102 H90" className="su-art-line" />
        </>
      )}
    </svg>
  );
}

/** What Value and Monitor say before go-live: there is nothing to show yet, here is the one step that changes that. */
export function SetupEmpty({ title, lede, art, heading, body, cta = 'Continue setup', to = '/discover/overview', lockTip }: { title: string; lede: string; art: Art; heading: string; body: string; goLive?: () => void; cta?: string; to?: string; /** The button waits, and this says why. */ lockTip?: string }) {
  const navigate = useNavigate();
  return (
    <div className="ui-page su-page">
      <PageHeader title={title} lede={lede} />
      <div className="su-empty-page">
        <Illustration kind={art} />
        <h2>{heading}</h2>
        <p className="su-note">{body}</p>
        <div className="su-actions">
          {lockTip
            ? <Locked tip={lockTip}><TextButton variant="primary" type="button" disabled>{cta}</TextButton></Locked>
            : <TextButton variant="primary" type="button" onClick={() => navigate(to)}>{cta}</TextButton>}
        </div>
      </div>
    </div>
  );
}
