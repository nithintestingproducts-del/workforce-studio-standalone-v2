import { Fragment } from 'react';
import { Icon, TextButton } from '@freshworks/dew-components';
import type { IconName } from '@freshworks/dew-components';
import { Card } from '../../../../components/ui';
import './before.css';

export type FitItem = {
  id: string;
  title: string;
  body: string;
  /** Help article opened by "Read how it works". */
  helpId: number;
};

export type HowItFitsTogetherProps = {
  items: readonly FitItem[];
  onRead: (helpId: number) => void;
};

const ICONS: Record<string, IconName> = {
  know: 'Library',
  flow: 'Route',
  hand: 'Handshake',
};

/** Three things that decide what workers do. Stacks at 980px. */
export function HowItFitsTogether({ items, onRead }: HowItFitsTogetherProps) {
  return (
    <section className="ovw-section" aria-labelledby="ovw-fit-title">
      <div className="ovw-section-head">
        <div>
          <h3 id="ovw-fit-title">How it fits together</h3>
          <p>Three things decide what your workers do. You set each one once, and every worker uses it.</p>
        </div>
      </div>
      <div className="ovw-fit">
        {items.map((item, i) => (
          <Fragment key={item.id}>
            <Card as="div" className="ovw-fit-card">
              <span className="ovw-logo" aria-hidden="true">
                <Icon name={ICONS[item.id] ?? 'Library'} size="md" color="var(--color-fill-brand)" />
              </span>
              <b>{item.title}</b>
              <p>{item.body}</p>
              <TextButton variant="secondary" size="mini" type="button" onClick={() => onRead(item.helpId)}>
                Read how it works
              </TextButton>
            </Card>
            {i < items.length - 1 ? (
              <span className="ovw-fit-plus" aria-hidden="true">
                +
              </span>
            ) : null}
          </Fragment>
        ))}
      </div>
    </section>
  );
}
