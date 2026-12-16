import { Kinetic, QuietField } from '../components/Kinetic';
import { openingType } from '../story.config';
import type { SceneProps } from './types';

/*
  Scene 0. Kinetic type, centred: "Every request finds its way home." set with
  the UI pieces of the product in among the words. Ref: Image references/19ce7630.
*/
export function Cold({ scene, progress }: SceneProps) {
  return (
    <div className="scene">
      <QuietField />
      <Kinetic lines={openingType} caption={scene.caption} sub={scene.sub} progress={progress} sceneMs={scene.durationMs} startMs={250} />
    </div>
  );
}
