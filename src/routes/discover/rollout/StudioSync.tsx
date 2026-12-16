import { useEffect, useRef } from 'react';
import { dispatchStudio, useStudio } from '../../../lib/studio';
import { useDiscover } from '../DiscoverShell';
import { useDemoNotLive } from '../nav/useNavLive';

/**
 * Keeps the Studio's state in step with the Display state switch. Choosing Live loads a fully deployed example;
 * going back to Setup starts again. A real deploy sets Live itself, so it is left alone.
 */
export function StudioSync() {
  const { home } = useDiscover();
  const studio = useStudio();
  const previous = useRef(home.mode);
  // The workers the Live demo leaves switched off. They are off in the Studio's own state too, so deploying one turns it on everywhere.
  const off = useDemoNotLive();
  const offKey = off.join();
  const loadedFor = useRef('');

  useEffect(() => {
    const was = previous.current;
    previous.current = home.mode;
    if (home.mode === 'live' && (!studio.deployed || (was === 'live' && loadedFor.current && loadedFor.current !== offKey))) {
      loadedFor.current = offKey;
      dispatchStudio({ type: 'loadLive', notLive: off });
    }
    if (home.mode !== 'live') loadedFor.current = '';
    if (home.mode === 'pre' && was === 'live' && studio.deployed) dispatchStudio({ type: 'reset' });
  }, [home.mode, studio.deployed, offKey]); // eslint-disable-line react-hooks/exhaustive-deps

  return null;
}
