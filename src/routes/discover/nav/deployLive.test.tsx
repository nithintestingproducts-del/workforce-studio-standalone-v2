import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { dispatchStudio, getStudioState, workerLive } from '../../../lib/studio';
import { useCrewSplit } from './useNavLive';

const Split = () => { const s = useCrewSplit(); return <p>{`live:${s.live.join()} off:${s.notLive.join()}`}</p>; };
const read = () => renderToStaticMarkup(<Split />).replace(/<[^>]+>/g, '');

afterEach(() => dispatchStudio({ type: 'reset' }));

describe('a worker is live when it has been deployed', () => {
  it('the Live demo leaves its switched-off workers off in the Studio, and deploying one turns it on everywhere', () => {
    dispatchStudio({ type: 'loadLive', notLive: ['tr', 'sh', 'hh'] });
    expect(['tr', 'sh', 'hh'].some((id) => workerLive(getStudioState(), id as 'tr'))).toBe(false);
    expect(workerLive(getStudioState(), 'wc')).toBe(true);
    expect(read()).toContain('off:tr,sh,hh');

    dispatchStudio({ type: 'goLive', worker: 'tr', on: true });
    expect(workerLive(getStudioState(), 'tr')).toBe(true);
    expect(read()).toContain('off:sh,hh');
    expect(read()).toMatch(/live:wc,tr,/);

    dispatchStudio({ type: 'goLive', worker: 'tr', on: false });
    expect(workerLive(getStudioState(), 'tr')).toBe(false);
  });
});
