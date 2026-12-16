import { ButtonTabs } from '@freshworks/dew-components';
import { useState } from 'react';
import { FlowScene, type FlowConfig } from '../../../components/flow-scene';
import './how-it-works.css';

/*
  How it works, for a worker that has a flow: the "Test a request" Dew ButtonTabs, and the flow as the picture. The buttons are the
  same ones every worker's How it works has (same classes, same look); only the animated picture is the shared flow-scene component.
*/
export function FlowHowItWorks({ flow }: { flow: FlowConfig }) {
  const [scene, setScene] = useState<string>(flow.scenes[0]!.key);
  return (
    <div className="hw">
      <div className="hw-try">
        <span className="hw-try-k">Try a request</span>
        <ButtonTabs value={scene} onValueChange={setScene}>
          <ButtonTabs.List aria-label="Example requests">
            {flow.scenes.map((item) => <ButtonTabs.Trigger key={item.key} value={item.key}>{item.tab}</ButtonTabs.Trigger>)}
          </ButtonTabs.List>
        </ButtonTabs>
      </div>
      <FlowScene flow={flow} scene={scene} />
    </div>
  );
}
