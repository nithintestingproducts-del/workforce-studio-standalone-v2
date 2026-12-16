import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CrewFlow } from './CrewFlow';
import { FlowScene } from './FlowScene';
import { crewFlow } from './flows/crew';
import { FLOWS } from './flows';
import { playFlow } from './flowScript';
import { finalState, initialState, type FlowState } from './flowState';
import type { FlowConfig } from './flowTypes';
import { Cancelled, type PlayContext } from './usePlayer';

/** A scripted context that never waits: it records every state the script puts on screen, and every wait it asks for. */
function record(flow: FlowConfig, key: string, cancelAfter = Infinity) {
  let state = initialState(flow, key);
  const seen: FlowState[] = [state];
  const waits: number[] = [];
  const ctx: PlayContext<FlowState> = {
    get: () => state,
    set: (patch) => { state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) }; seen.push(state); },
    sleep: async (ms) => { waits.push(ms); if (waits.length > cancelAfter) throw new Cancelled(); },
  };
  return { seen, waits, run: () => playFlow(flow, key, ctx), end: () => state };
}

const all = Object.values(FLOWS);
const dashes = (value: unknown) => JSON.stringify(value).includes('—');

describe('the flows, as data', () => {
  it('has a flow for every worker', () => {
    expect(Object.keys(FLOWS).sort()).toEqual(['aa', 'hh', 'if', 'kc', 'mc', 'sh', 'tr', 'wc']);
  });
  it('every scene points at a source and an ending that exist, and skips only steps that exist', () => {
    for (const flow of all) {
      expect(flow.scenes.length).toBeGreaterThan(0);
      for (const scene of flow.scenes) {
        expect(flow.sources.map((s) => s.key)).toContain(scene.source);
        expect(flow.endings.map((e) => e.key)).toContain(scene.ending);
        for (const i of scene.skip ?? []) expect(i).toBeLessThan(flow.steps.length);
        expect((scene.skip ?? []).length).toBeLessThan(flow.steps.length);
      }
    }
  });
  it('has no em-dashes and never says bot', () => {
    for (const flow of [...all, crewFlow]) {
      expect(dashes(flow)).toBe(false);
      expect(JSON.stringify(flow)).not.toMatch(/\bbots?\b/i);
    }
  });
  it('the crew flow has four captions per request and a known worker for each', () => {
    for (const request of crewFlow.requests) {
      expect(request.captions).toHaveLength(4);
      expect(crewFlow.crew.map((c) => c.key)).toContain(request.worker);
    }
  });
});

describe('the story', () => {
  it('plays every scene to its final frame, and the last frame is the one reduced motion shows', async () => {
    for (const flow of all) {
      for (const scene of flow.scenes) {
        const r = record(flow, scene.key);
        await r.run();
        expect(r.seen.map((x) => x.caption)).toContain(finalState(flow, scene.key).caption);
        expect(r.waits.length).toBeGreaterThan(5);
      }
    }
  });
  it('a scene with a handoff ending reveals what it becomes', () => {
    for (const flow of all) {
      for (const scene of flow.scenes) {
        const ending = flow.endings.find((e) => e.key === scene.ending)!;
        if (ending.becomes) expect(finalState(flow, scene.key).revealed).toBeTruthy();
      }
    }
  });
  it('stops cleanly when cancelled part-way', async () => {
    const flow = FLOWS.wc;
    const r = record(flow, flow.scenes[0]!.key, 3);
    await expect(r.run()).rejects.toBeInstanceOf(Cancelled);
    expect(r.waits).toHaveLength(4);
  });
});

describe('the markup', () => {
  it('draws every worker before anything plays, hidden from assistive tech', () => {
    for (const flow of all) {
      const html = renderToStaticMarkup(<FlowScene flow={flow} />);
      expect(html).toContain('aria-hidden="true"');
      for (const step of flow.steps) expect(html).toContain(step);
      for (const source of flow.sources) expect(html).toContain(source.label);
      expect(html).not.toContain('NaN');
    }
  });
  it('draws the crew flow with its channels and legend', () => {
    const html = renderToStaticMarkup(<CrewFlow crew={crewFlow} />);
    for (const channel of crewFlow.channels) expect(html).toContain(channel.label);
    expect(html).not.toContain('NaN');
  });
});

describe('the stylesheets', () => {
  it('use Dew tokens, not hex colours', () => {
    for (const file of ['digits-flow.css', 'crew-flow.css']) {
      const css = readFileSync(new URL(`./${file}`, import.meta.url), 'utf8');
      // Only the pointer-glow masks use #000, which is an alpha mask, not a colour.
      expect(css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/#000\b/g, '')).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    }
  });
});
