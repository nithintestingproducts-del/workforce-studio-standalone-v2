import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { RecCard } from '../page/kc/KcInsights';
import { kcRecs, type Rec } from '../page/kc/kcRecs';
import { workerPath } from '../../../../lib/studio';

/**
 * The three insights hand-picked for the Knowledge Curator's Overview, drawn exactly as on its Recommendations page
 * ("Curated Insights for you"). The article buttons open the base product; anything that needs a slider (why, assign)
 * opens on the Recommendations page, where all of them live.
 */
export function KcPicks() {
  const navigate = useNavigate();
  const [gone, setGone] = useState<Set<string>>(new Set());
  const picks = kcRecs().filter((rec) => rec.curated && !gone.has(rec.id)).slice(0, 3);
  const toPage = () => navigate(workerPath('kc', 'improve'));
  const open = (rec: Rec) => window.open(rec.url, '_blank', 'noopener,noreferrer');
  if (!picks.length) return null;
  return (
    <div className="kr-page wlo-picks">
      <ul className="kr-grid">
        {picks.map((rec) => <RecCard key={rec.id} rec={rec} onAct={open} onWhy={toPage} onAssign={toPage} onTicket={toPage} onDismiss={(r) => setGone((n) => new Set(n).add(r.id))} assigned={{}} />)}
      </ul>
    </div>
  );
}
