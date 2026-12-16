import { Icon } from './icons';
import type { Fact } from './types';

/** Three short facts, each with a 16px icon in a tinted square. */
export function FactList({ facts }: { facts: Fact[] }) {
  return (
    <ul className="ps-facts">
      {facts.map((fact) => (
        <li key={fact.title} className="ps-fact">
          <span className="ps-fact__icon">
            <Icon name={fact.icon} />
          </span>
          <b className="ps-fact__title">{fact.title}</b>
          <p className="ps-fact__body">{fact.body}</p>
        </li>
      ))}
    </ul>
  );
}
