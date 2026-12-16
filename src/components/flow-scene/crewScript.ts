import type { PlayContext } from './usePlayer';
import { CREW_BEAT as B } from './beat';
import type { CrewConfig } from './crewTypes';
import { requestOf, type CrewState, type Member, type Stroke } from './crewState';

/*
  The story of one request through the crew: the employee asks, Concierge understands and routes it with the brief, the worker does the work,
  the answer travels back and Concierge replies in the same chat. If the worker cannot finish, the summary goes to your team instead.
  Every wait is a `ctx.sleep`, so another request, or leaving the page, unwinds it cleanly.
*/

type Ctx = PlayContext<CrewState>;

export async function playCrew(crew: CrewConfig, key: string, ctx: Ctx): Promise<void> {
  const r = requestOf(crew, key);
  const { set, sleep } = ctx;
  let comets = 0; let waves = 0; let chips = 0;
  const say = (caption: string) => set({ caption });
  const wave = (strength: number) => set({ wave: { strength, id: (waves += 1) } });
  const comet = (kind: Stroke, line: 0 | 1 | 2, dir: 'out' | 'back', ms: number) => set({ comet: { kind, line, dir, ms, id: (comets += 1) } });
  const member = (k: string, patch: Partial<Member>) => set((s) => ({ members: { ...s.members, [k]: { ...s.members[k]!, ...patch } } }));
  const setLine = (i: number, on: boolean) => set((s) => ({ lines: s.lines.map((v, j) => (j === i ? on : v)) as CrewState['lines'] }));
  const setStroke = (i: number, stroke: Stroke) => set((s) => ({ stroke: s.stroke.map((v, j) => (j === i ? stroke : v)) as CrewState['stroke'] }));
  const draw = async (i: 0 | 1 | 2, ms: number) => { setLine(i, true); comet('req', i, 'out', ms); await sleep(ms + 30); };
  /** Only one of Concierge's steps is shown at a time. */
  const showTag = (i: number) => set((s) => ({ tags: s.tags.map((_, j) => (j === i ? 'run' : 'off')) }));
  const stepDone = (i: number) => { set((s) => ({ tags: s.tags.map((m, j) => (j === i ? 'done' : m)) })); void sleep(600).then(() => set((s) => ({ tags: s.tags.map((m, j) => (j === i ? 'settle' : m)) }))).catch(() => undefined); };
  /** The same line turns green as the answer travels back along it. */
  const back = async (i: 0 | 1 | 2, ms: number) => { setStroke(i, 'ans'); comet('ans', i, 'back', ms); await sleep(ms); };

  await sleep(B.start);
  set((s) => ({ channelOn: true, ping: s.ping + 1, pingAnswer: false })); say(r.captions[0]);                 // the employee asks
  await sleep(B.ping);
  await draw(0, B.lineIn);
  set({ card: true });
  for (let i = 1; i <= r.text.split(' ').length; i += 1) { set({ words: i }); await sleep(B.word); }
  set({ person: true });
  await sleep(B.person);
  await draw(1, B.lineTicket);                                                                                   // to Concierge
  set({ digit: 'wake', cardLive: true }); wave(1);
  await sleep(B.wake);
  set({ digit: 'work' });
  showTag(0);                                                                                                    // Understands
  if (r.knowledge) member('knowledge', { mode: 'read', sub: 'Read now' });
  await sleep(B.step); stepDone(0);
  showTag(1); say(r.captions[1]);                                                                                // Routes
  await sleep(B.step); stepDone(1); wave(0.5);
  showTag(2);                                                                                                    // Hands off, with the brief
  await draw(2, B.lineOut); stepDone(2);
  member(r.worker, { mode: 'busy', sub: crew.working }); say(r.captions[2]);                                     // the worker works
  await sleep(B.work);

  if (r.team) {                                                                                                  // it cannot finish: handover to your team
    member(r.worker, { mode: 'stop', sub: crew.stopped });
    setStroke(2, 'hand');                                                                                        // the route to the worker pauses
    await sleep(350);
    set({ hand: true, chip: { id: (chips += 1), ms: B.handover } }); comet('hand', 0, 'out', B.handover);        // the summary travels to your team
    await sleep(B.handover + 40);
    member('team', { teamOn: true, sub: crew.teamGot }); say(r.captions[3]);
    for (let i = 1; i <= (r.summary?.length ?? 0); i += 1) { await sleep(i === 1 ? 200 : 220); set({ summary: i }); }
    await sleep(B.back * 2.4);
  } else {
    member(r.worker, { mode: 'done', sub: crew.handedBack });
    await back(2, B.back);                                                                                       // from the worker
  }
  await back(1, B.back * 0.8);
  showTag(3);                                                                                                    // Replies
  await back(0, B.back);
  set((s) => ({ ping: s.ping + 1, pingAnswer: true })); stepDone(3);
  set({ reply: true }); wave(0.9);
  if (!r.team) say(r.captions[3]);
  await sleep(B.hold);

  // Wind down: everything leaves, Concierge goes back to sleep, and the request is ready to play again.
  set({ digit: 'sleep', card: false, person: false, reply: false, words: 0, tags: crew.steps.map(() => 'off'), cardLive: false, hand: false, channelOn: false, summary: 0, lines: [false, false, false], stroke: ['req', 'req', 'req'], caption: crew.idle });
  set((s) => ({ members: Object.fromEntries(Object.entries(s.members).map(([k]) => [k, { mode: 'rest', sub: crew.crew.find((c) => c.key === k)!.sub, teamOn: false }])) }));
  await sleep(B.loopGap);
}
