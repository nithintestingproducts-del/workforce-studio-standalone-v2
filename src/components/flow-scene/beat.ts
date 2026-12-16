/** How long each beat lasts, in ms. One set for every flow, so every worker's story keeps the same pace. */
export const BEAT = {
  start: 450,        // the worker sleeps before anything arrives
  ping: 420,         // the source lights up
  lineIn: 650,       // source -> ticket line draws
  cardIn: 350,       // the ticket card fades in
  word: 45,          // between the words of the message
  person: 500,       // pause after the message is typed
  lineTicket: 480,   // ticket -> worker line draws
  wake: 450,         // the worker wakes before work starts
  stepGap: 380,      // between the step tags appearing
  stepRun: 560,      // how long a step stays running before it completes
  stepSettle: 450,   // the green glow settles after a step completes
  afterSteps: 200,   // pause once all steps are done
  lineOut: 650,      // worker -> ending line draws
  endHold: 600,      // pause on the ending
  back: 900,         // extra pause before a result travels back to Concierge
  signalIn: 600, signalMid: 450, signalOut: 600,   // the glowing signal on each connector
  signalPause1: 260, signalPause2: 320,            // pauses between connectors
  signalRepeat: 500, // pause between the two signal passes
  loopHold: 1400,    // hold the finished scene
  loopGap: 600,      // pause before it plays again
} as const;

/** The crew flow's own pace ("how digital workers work together"). */
export const CREW_BEAT = {
  handover: 1100, start: 450, ping: 420, lineIn: 650, word: 45, person: 450, lineTicket: 480, wake: 450, step: 500,
  lineOut: 650, work: 1000, back: 520, reply: 500, hold: 2400, loopGap: 600,
} as const;
