import { ButtonTabs } from '@freshworks/dew-components';
import { useState } from 'react';
import { CrewFlow, crewFlow } from '../../../../components/flow-scene';

/**
 * How digital workers work together: the request going out and the answer coming back, played. The picture is the shared crew flow
 * (components/flow-scene); this adds the heading and the example picker. `hand` is the team's own name, when the Studio has one.
 */
export function LaunchMap({ hand }: { hand: string | null }) {
  const [scene, setScene] = useState(crewFlow.requests[0]!.key);
  return (
    <div className="lc-map">
      <div className="lc-map-head">
        <div>
          <h2 id="lc-how-h" className="lc-h2">{crewFlow.title}</h2>
          <p className="lc-lead">Every request goes out and comes back. Your team steps in only when needed.</p>
        </div>
        <ButtonTabs value={scene} onValueChange={setScene}>
          <ButtonTabs.List aria-label="Example request">
            {crewFlow.requests.map((item) => <ButtonTabs.Trigger key={item.key} value={item.key}>{item.tab}</ButtonTabs.Trigger>)}
          </ButtonTabs.List>
        </ButtonTabs>
      </div>
      <CrewFlow crew={crewFlow} scene={scene} teamName={hand ?? undefined} />
    </div>
  );
}
