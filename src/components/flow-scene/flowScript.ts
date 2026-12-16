import type { PlayContext } from './usePlayer';
import { BEAT } from './beat';
import type { FlowConfig } from './flowTypes';
import { sceneOf, type FlowState } from './flowState';

/*
  The story of one request, beat by beat: it arrives from a source, a ticket is opened, the worker wakes and works through its steps, and
  the request ends. If another worker finished it, the result then travels back to Concierge. Every wait is a `ctx.sleep`, so stopping the
  scene (another request tapped, the page left) unwinds it cleanly. Timings come from BEAT; the words come from the flow's scene.
  Nothing here belongs to one worker.
*/

type Ctx = PlayContext<FlowState>;
const LINE_MS = [BEAT.lineIn, BEAT.lineTicket, BEAT.lineOut] as const;
const EASE = 'cubic-bezier(.4,0,.2,1)';

export async function playFlow(flow: FlowConfig, key: string, ctx: Ctx): Promise<void> {
  const scene = sceneOf(flow, key);
  const ending = flow.endings.find((item) => item.key === scene.ending)!;
  const { set, sleep } = ctx;
  let comets = 0;
  let ripples = 0;
  const comet = (line: 0 | 1 | 2, ms: number, ease = EASE, dir: 'out' | 'back' = 'out') => set({ comet: { line, ms, ease, dir, id: (comets += 1) } });
  const ripple = (strength: number) => set({ ripple: { strength, id: (ripples += 1) } });
  const say = (caption: string) => set({ caption });
  const setDot = (i: number) => set((s) => ({ dots: s.dots.map((on, j) => (j === i ? true : on)) as FlowState['dots'] }));
  /** A connector draws itself, with a signal running along it, then its end dot appears. */
  const draw = async (line: 0 | 1 | 2) => {
    const ms = LINE_MS[line];
    setDot(line * 2);
    set((s) => ({ lines: s.lines.map((on, j) => (j === line ? true : on)) as FlowState['lines'] }));
    comet(line, ms);
    await sleep(ms + 30);
    setDot(line * 2 + 1);
  };
  /** One pass of the signal along the whole route: source, ticket, worker, ending. */
  const flowPass = async () => {
    comet(0, BEAT.signalIn, 'linear'); await sleep(BEAT.signalIn + 40);
    await sleep(BEAT.signalPause1);
    comet(1, BEAT.signalMid, 'linear'); await sleep(BEAT.signalMid + 30);
    await sleep(BEAT.signalPause2);
    comet(2, BEAT.signalOut, 'linear'); await sleep(BEAT.signalOut + 40);
  };
  const setTag = (i: number, mode: FlowState['tags'][number]) => set((s) => ({ tags: s.tags.map((m, j) => (j === i ? mode : m)) }));

  await sleep(BEAT.start);                                        // the worker is asleep
  set((s) => ({ sourceOn: true, ping: s.ping + 1 })); say(scene.arrive);   // the request arrives
  await sleep(BEAT.ping);
  await draw(0);                                                  // source to ticket
  set({ card: true });
  await sleep(BEAT.cardIn);
  for (let i = 1; i <= scene.text.split(' ').length; i += 1) { set({ words: i }); await sleep(BEAT.word); }
  set({ person: true });
  await sleep(BEAT.person);
  await draw(1);                                                  // ticket to worker
  set({ digit: 'wake', cardLive: true }); ripple(1);              // the worker reacts
  const take = scene.take ?? flow.copy.take;
  if (take) say(take);
  await sleep(BEAT.wake);
  set({ digit: 'work' });

  // The steps arrive one by one: running, then complete. A step this request does not need passes dim.
  const finishing: Promise<void>[] = [];
  for (let i = 0; i < flow.steps.length; i += 1) {
    if (scene.skip?.includes(i)) { setTag(i, 'skip'); await sleep(BEAT.stepGap * 0.6); continue; }
    setTag(i, 'run');
    const line = scene.steps?.[i];
    if (line) say(line);
    finishing.push(sleep(BEAT.stepRun).then(async () => {
      setTag(i, 'done'); ripple(0.5);
      await sleep(BEAT.stepSettle);
      setTag(i, 'settle');
    }));
    await sleep(line ? BEAT.stepGap * 1.3 : BEAT.stepGap);
  }
  await Promise.all(finishing);
  await sleep(BEAT.afterSteps);
  set({ digit: 'idle' });                                         // done working
  await draw(2);                                                  // worker to ending
  if (ending.becomes) set((s) => ({ revealed: true, pop: s.pop + 1 }));   // handed on: show the worker that took it
  set({ endOn: true }); say(scene.end); ripple(0.9);
  if (scene.back) {                                               // the result comes back to Concierge
    await sleep(BEAT.endHold + BEAT.back);
    comet(2, BEAT.signalOut, 'linear', 'back'); await sleep(BEAT.signalOut + 40);
    comet(1, BEAT.signalMid, 'linear', 'back'); await sleep(BEAT.signalMid + 30);
    comet(0, BEAT.signalIn, 'linear', 'back');
    set((s) => ({ ping: s.ping + 1 })); say(scene.back); ripple(0.6);
    await sleep(BEAT.signalIn + 600);
  }
  await sleep(BEAT.endHold);
  await flowPass();
  await sleep(BEAT.signalRepeat);
  await flowPass();
  await sleep(BEAT.loopHold);

  // Wind down: everything leaves, the worker goes back to sleep, and the scene is ready to play again.
  set({ card: false, person: false, endOn: false, revealed: false, sourceOn: false, cardLive: false, digit: 'sleep', lines: [false, false, false], dots: [false, false, false, false, false, false], tags: flow.steps.map(() => 'off'), words: 0, caption: flow.copy.idle });
  await sleep(BEAT.loopGap);
}
