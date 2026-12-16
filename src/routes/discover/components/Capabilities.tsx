import type { CapabilityItem } from '../worker/overviewVisual';

export default function Capabilities({ items }: { items: CapabilityItem[] }) {
  return (
    <section className="dsc-capabilities dsc-reveal" style={{ animationDelay: '180ms' }} aria-labelledby="capabilities-title">
      <h2 id="capabilities-title" className="dsc-capabilities-kicker">
        What it can do
      </h2>
      <div className="dsc-capabilities-grid">
        {items.map((item) => (
          <article key={item.title} className="dsc-capability">
            <h3 className="dsc-capability-title">{item.title}</h3>
            <p className="dsc-capability-detail">{item.detail}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
