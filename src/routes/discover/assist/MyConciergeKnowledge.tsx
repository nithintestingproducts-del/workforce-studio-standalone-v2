import { kbAmount } from '../../../lib/studio';
import { AppMark } from '../jobs/AppMark';
import './assist.css';

/** Freshworker's knowledge, for now just how much there is: the Freshservice knowledge base it draws its replies and articles from. */
export default function MyConciergeKnowledge() {
  const { articles, sensitive } = kbAmount();
  return (
    <div className="ha-page">
      <section className="ha-kb" aria-labelledby="ha-kb-h">
        <AppMark app="Freshservice" />
        <div className="ha-kb-text">
          <h2 id="ha-kb-h">Freshservice knowledge base</h2>
          <p className="ha-kb-n"><b>{articles.toLocaleString('en-US')}</b> articles</p>
          <p className="ha-kb-s">{sensitive.toLocaleString('en-US')} of them are Security, HR and Finance articles, which are kept out.</p>
        </div>
      </section>
      {/* "Weak articles give weaker replies. Knowledge Curator keeps them current." is hidden, like the same line on every Knowledge page. */}
    </div>
  );
}
