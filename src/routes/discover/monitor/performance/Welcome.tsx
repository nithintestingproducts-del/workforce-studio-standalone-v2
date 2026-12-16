import { Icon, InlineMessage, TextButton } from '@freshworks/dew-components';
import { useNavigate } from 'react-router-dom';
import { monitorUrl } from '../shared';
import { firstRunSpan, runSchedule, runVolume, useScope } from './hooks';
import { dayLabel, RUN_TIME, sinceLabel } from './logic';

function ScopeLink() {
  const go = useNavigate();
  return (
    <a
      href={monitorUrl.rubricsScope}
      onClick={(e) => {
        e.preventDefault();
        go(monitorUrl.rubricsScope);
      }}
    >
      Rubric builder {'›'} Data scope
    </a>
  );
}

/** The build's `Jbe`: the first-run welcome screen. */
export function FirstRunWelcome({ first, onEnter }: { first?: string; onEnter: () => void }) {
  const scope = useScope();
  const run = runSchedule(scope);
  const count = runVolume(scope);
  const span = firstRunSpan(scope, first ?? new Date().toISOString());
  return (
    <div className="po-welcome">
      <section className="po-welcome-card" aria-labelledby="po-welcome-h">
        <span className="po-welcome-ic" aria-hidden="true">
          <Icon name="Check" />
        </span>
        <h2 id="po-welcome-h">Your first performance run happened today</h2>
        <p className="po-welcome-lede">
          We scored <b className="num">{count.toLocaleString()}</b> resolved and closed tickets from {span.n} (<b>{span.r}</b>) with your rubric
          {first ? ` on ${dayLabel(new Date(first))}` : ''}.
        </p>
        <dl className="po-welcome-facts">
          <div>
            <dt>Period scored</dt>
            <dd>{span.r}</dd>
          </div>
          <div>
            <dt>Frequency</dt>
            <dd>
              {run.every}, {run.when}
            </dd>
          </div>
          <div>
            <dt>Time</dt>
            <dd>{RUN_TIME}</dd>
          </div>
          <div>
            <dt>Next run</dt>
            <dd>{run.next ? dayLabel(run.next) : 'None, custom dates run once'}</dd>
          </div>
        </dl>
        <p className="po-welcome-hint">
          You can change how often it runs in <ScopeLink />.
        </p>
        <TextButton variant="primary" type="button" onClick={onEnter}>
          Take me to Performance
        </TextButton>
      </section>
    </div>
  );
}

/** The build's `Xbe`: the dismissible banner after the welcome. */
export function FirstRunBanner({ first, onClose }: { first: string; onClose: () => void }) {
  const scope = useScope();
  const run = runSchedule(scope);
  const span = firstRunSpan(scope, first);
  return (
    <div className="po-runmsg">
      <InlineMessage variant="info" onDismiss={onClose} dismissLabel="Close">
        Your first performance run happened <b>{sinceLabel(first)}</b>, and scored {span.n} (<b>{span.r}</b>). It runs{' '}
        <b>
          {run.when} at {RUN_TIME}
        </b>
        {run.next ? (
          <>
            ; next run <b>{dayLabel(run.next)}</b>
          </>
        ) : null}
        . Change the frequency in <ScopeLink />.
      </InlineMessage>
    </div>
  );
}
