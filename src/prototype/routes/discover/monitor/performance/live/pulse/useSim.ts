import { useMemo, useRef } from 'react'
import type { WorkerId } from '../../overview/data'
import type { LiveWorker } from '../data'
import { createWorld, snapshot, step } from './sim'

/** The page opens with half an hour already simulated, so the trend and the activity feed have history. */
const WARM_UP = 60
/** The trend line keeps 12 points, one every 5 steps (2.5 simulated minutes), so it covers 30 minutes. */
const SAMPLE_EVERY = 5, SERIES = 12
/** One update is 5 minutes of 30 s steps. */
const STEPS_PER_UPDATE = 10

/**
 * Every update (`rev` from the LiveProvider, every 5 minutes or on Refresh) moves the simulation on
 * 5 minutes. Paused or down Workers do not move. In Live, each `beat` moves it one step more, so open work ticks slowly.
 */
export function useSim(scope: WorkerId[], workers: LiveWorker[], rev: number, win: number, beat = 0) {
  const stopped = workers.filter((w) => w.st === 'paused' || w.st === 'down').map((w) => w.id)
  const world = useRef<ReturnType<typeof createWorld> | null>(null)
  const lastRev = useRef<number | null>(null)
  const steps = useRef(0)
  const lastBeat = useRef(beat)
  const series = useRef<number[]>([])
  const key = scope.join()
  const advance = (n: number) => {
    for (let i = 0; i < n; i++) {
      step(world.current!, stopped)
      if (++steps.current % SAMPLE_EVERY === 0) series.current = [...series.current, snapshot(world.current!, scope, win).held.length].slice(-SERIES)
    }
  }

  if (!world.current) { world.current = createWorld(); advance(WARM_UP); lastRev.current = rev }
  if (lastRev.current !== rev) { advance(STEPS_PER_UPDATE); lastRev.current = rev }
  if (lastBeat.current !== beat) { advance(1); lastBeat.current = beat }
  const s = useMemo(() => snapshot(world.current!, scope, win), [rev, key, win, beat]) // eslint-disable-line react-hooks/exhaustive-deps
  return { s, series: series.current }
}
