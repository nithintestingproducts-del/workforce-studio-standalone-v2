import { actorById, type Actor, type Story } from './stories';

export const LANE_HEIGHT = 108;

export type ParticipantLabel = 'Has it now' | 'Done' | 'Done for now · comes back' | 'Not yet';

export type Participant = {
  actor: Actor;
  state: 'now' | 'done' | 'wait';
  label: ParticipantLabel;
};

export type Handoff = {
  back: boolean;
  before: string;
  emphasis: string;
};

export type StatusTone = 'ok' | 'warn' | 'neutral' | 'progress';

export type Hop = {
  index: number;
  y1: number;
  y2: number;
  depth: number;
  back: boolean;
  current: boolean;
};

export function appearanceOrder(story: Story) {
  const ids: string[] = [];
  story.steps.forEach((item) => {
    if (!ids.includes(item.actor)) ids.push(item.actor);
  });
  return ids;
}

export function participants(story: Story, frame: number): Participant[] {
  return appearanceOrder(story).map((id) => {
    const actor = actorById(id);
    const visits = story.steps.flatMap((item, index) => (item.actor === id ? [index] : []));
    const doneCount = visits.filter((index) => index <= frame).length;
    const now = frame >= 0 && story.steps[frame]?.actor === id;
    if (now) return { actor, state: 'now' as const, label: 'Has it now' as const };
    if (doneCount > 0) {
      const comesBack = visits.length > 1 && doneCount < visits.length;
      return {
        actor,
        state: 'done' as const,
        label: comesBack ? 'Done for now · comes back' : 'Done',
      };
    }
    return { actor, state: 'wait' as const, label: 'Not yet' };
  });
}

export function isReturn(story: Story, index: number) {
  const actor = story.steps[index]?.actor;
  if (!actor || index <= 0) return false;
  return story.steps.slice(0, index).some((item) => item.actor === actor);
}

export function handoffAt(story: Story, index: number): Handoff | null {
  const step = story.steps[index];
  const previous = story.steps[index - 1];
  if (!step || !previous || previous.actor === step.actor) return null;
  const actor = actorById(step.actor);
  const from = actorById(previous.actor);
  if (isReturn(story, index)) return { back: true, before: '↩ Back to ', emphasis: actor.name };
  if (from.kind === 'emp') return { back: false, before: '→ Arrives at the ', emphasis: actor.name };
  if (actor.kind === 'lib') return { back: false, before: `→ ${from.name} checks the `, emphasis: 'Library' };
  return { back: false, before: `→ ${from.name} passes it to `, emphasis: actor.name };
}

export function tagsAt(story: Story, frame: number) {
  if (frame < 0) return [];
  return story.steps.slice(0, frame + 1).flatMap((item) => (item.tag ? [item.tag] : []));
}

export function statusAt(story: Story, frame: number) {
  const index = frame < 0 ? 0 : frame;
  return story.steps[index]?.status ?? '';
}

export function statusTone(status: string): StatusTone {
  if (/Closed|Resolved|Answered/.test(status)) return 'ok';
  if (/team/.test(status)) return 'warn';
  if (/New|Question/.test(status)) return 'neutral';
  return 'progress';
}

export function ticketTitle(title: string) {
  return title.replace(/[“”]/g, '');
}

export function hops(story: Story, frame: number): Hop[] {
  const order = appearanceOrder(story);
  const lane = (id: string) => order.indexOf(id);
  const items: Hop[] = [];
  for (let index = 1; index <= frame; index += 1) {
    const y1 = lane(story.steps[index - 1].actor) * LANE_HEIGHT + LANE_HEIGHT / 2;
    const y2 = lane(story.steps[index].actor) * LANE_HEIGHT + LANE_HEIGHT / 2;
    items.push({
      index,
      y1,
      y2,
      depth: 50 - ((index - 1) % 3) * 13,
      back: y2 < y1,
      current: index === frame,
    });
  }
  return items;
}

export function chainLine(story: Story, index: number) {
  const step = story.steps[index];
  const order = appearanceOrder(story);
  const to = actorById(step.actor).name;
  if (index === 0) return { from: '', back: false, to, action: step.action, detail: step.detail, start: true };
  const from = actorById(story.steps[index - 1].actor).name;
  const back = order.indexOf(step.actor) < order.indexOf(story.steps[index - 1].actor);
  return { from, back, to, action: step.action, detail: step.detail, start: false };
}

/* ---- Pacing -------------------------------------------------------------- */

/** How long the ticket takes to travel between two lanes. */
export const TRAVEL_MS = 720;

/** Seconds from a 'm:ss' (or 'h:mm:ss') label. Unparseable labels count as 0. */
export function secondsOf(time: string) {
  const parts = time.split(':').map(Number);
  if (parts.some((part) => !Number.isFinite(part))) return 0;
  return parts.reduce((total, part) => total * 60 + part, 0);
}

export function clockLabel(seconds: number) {
  const whole = Math.max(0, Math.round(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

/** Seconds of story time between step `index - 1` and step `index`. */
export function gapSeconds(story: Story, index: number) {
  if (index <= 0 || index >= story.steps.length) return 0;
  return Math.max(0, secondsOf(story.steps[index].time) - secondsOf(story.steps[index - 1].time));
}

/**
 * How long to wait before showing step `index`.
 * Real elapsed time sets the pace, on a square-root curve so a 41 second step
 * feels longer than a 2 second one without a 15 minute gap taking 15 minutes.
 */
export function dwellMs(story: Story, index: number) {
  const ms = 1300 + 150 * Math.sqrt(gapSeconds(story, index));
  return Math.round(Math.min(3000, Math.max(1400, ms)));
}

/** A label for a long wait, e.g. the email story's jump from 6:40 to 21:50. */
export function timeSkipLabel(story: Story, index: number) {
  const gap = gapSeconds(story, index);
  if (gap < 300) return null;
  return `${Math.round(gap / 60)} minutes later`;
}
