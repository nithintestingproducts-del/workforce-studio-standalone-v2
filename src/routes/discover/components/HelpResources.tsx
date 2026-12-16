import { freddyNew, helpBadge, helpMedia } from '../data';
import type { HelpResource } from '../worker/overviewVisual';

export default function HelpResources({ resources }: { resources: HelpResource[] }) {
  return (
    <section className="dsc-help dsc-reveal" style={{ animationDelay: '240ms' }} aria-labelledby="help-title">
      <h2 id="help-title" className="dsc-help-title">
        Help & Resources
      </h2>
      <div className="dsc-help-grid">
        {resources.map((card) => (
          <article key={card.id} className="dsc-help-card">
            {card.kind === 'photo' ? (
              <div className="dsc-help-media">
                <img src={helpMedia} alt="" />
                <img className="dsc-help-badge" src={helpBadge} alt="" />
              </div>
            ) : (
              <div className="dsc-help-sop" aria-hidden="true">
                <div className="dsc-help-sop-card is-top">
                  <img src={freddyNew} alt="" width={23} height={23} />
                  <div className="dsc-help-sop-lines">
                    <span />
                    <span />
                    <span />
                  </div>
                </div>
                <div className="dsc-help-sop-card is-bottom">
                  <img src={freddyNew} alt="" width={23} height={23} />
                  <div className="dsc-help-sop-lines">
                    <span />
                    <span />
                    <span />
                  </div>
                </div>
              </div>
            )}
            <h3 className="dsc-help-card-title">{card.title}</h3>
            <p className="dsc-help-card-body">{card.body}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
