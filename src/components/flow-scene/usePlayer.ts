import { useCallback, useEffect, useRef, useState } from 'react';

/*
  The player behind every scripted scene in the Studio. A scene is three small things, and nothing here knows about any one of them:

    state    a plain object that says what is on screen right now
    script   an async function that walks that state through the story with `ctx.sleep` between beats
    final    the state once the story has finished: what reduced motion shows, and what a static preview shows

  The player runs one script at a time. Starting another, or leaving the page, cancels the one that is running: every `sleep` throws,
  the script unwinds, and nothing stale ever touches the screen. The picture is drawn from `state` alone, so the markup stays plain
  React and the motion stays in CSS transitions and keyframes.
*/

export type PlayContext<S> = {
  /** Change part of the state. */
  set: (patch: Partial<S> | ((current: S) => Partial<S>)) => void;
  /** The state right now. */
  get: () => S;
  /** Wait. Throws `Cancelled` if the scene was stopped or replaced meanwhile, which ends the script. */
  sleep: (ms: number) => Promise<void>;
};

export class Cancelled extends Error {
  constructor() { super('scene cancelled'); }
}

export type PlayerConfig<S, K extends string> = {
  /** The state at the very start of a scene. */
  initial: (key: K) => S;
  /** What happens, beat by beat. When it returns and `loop` is on, the same scene plays again. */
  script: (key: K, ctx: PlayContext<S>) => Promise<void>;
  /** The finished frame, shown at once when motion is reduced. */
  final: (key: K) => S;
  /** Show the finished frame and never move. */
  reduced?: boolean;
  /** Play the same scene again when it ends. */
  loop?: boolean;
  /** The scene to show before anything is played. */
  first: K;
};

export function usePlayer<S, K extends string>(config: PlayerConfig<S, K>) {
  const cfg = useRef(config);
  cfg.current = config;
  const [key, setKey] = useState<K>(config.first);
  const [state, setState] = useState<S>(() => (config.reduced ? config.final(config.first) : config.initial(config.first)));
  const live = useRef(state);
  const run = useRef(0);
  const timers = useRef(new Set<number>());
  const started = useRef(false);

  const commit = useCallback((next: S) => { live.current = next; setState(next); }, []);

  const stop = useCallback(() => {
    run.current += 1;
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current.clear();
  }, []);

  const play = useCallback((next: K) => {
    stop();
    started.current = true;
    const my = run.current;
    setKey(next);
    const { reduced, initial, final, script, loop } = cfg.current;
    if (reduced) { commit(final(next)); return; }
    commit(initial(next));
    const ctx: PlayContext<S> = {
      set: (patch) => { if (my === run.current) commit({ ...live.current, ...(typeof patch === 'function' ? patch(live.current) : patch) }); },
      get: () => live.current,
      sleep: (ms) => new Promise<void>((resolve, reject) => {
        const t = window.setTimeout(() => { timers.current.delete(t); if (my === run.current) resolve(); else reject(new Cancelled()); }, ms);
        timers.current.add(t);
      }),
    };
    void (async () => {
      try {
        await script(next, ctx);
        if (loop && my === run.current) play(next);
      } catch (error) {
        if (!(error instanceof Cancelled)) throw error;
      }
    })();
  }, [commit, stop]);

  // Motion turned on or off while the page is open: show the right thing for the scene that is up.
  useEffect(() => {
    if (config.reduced) { stop(); commit(config.final(key)); } else if (started.current) play(key);
  }, [config.reduced]);

  useEffect(() => stop, [stop]);

  return { key, state, play, stop };
}
