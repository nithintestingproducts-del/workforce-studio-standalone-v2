import { allIds, CAPS, jobOf, kindOf, skillOf, TOOLS, WORKERS, type ToolId, type WorkerKey } from './catalog';
import type { JobsState } from './store';

export type Issue = { kind: 'warn' | 'bad'; text: string };

export const toolsOf = (s: JobsState, id: string): ToolId[] => {
  const cfg = s.cfg[id];
  return cfg ? [cfg.tool, ...cfg.extra] : [];
};

/** Something the person has to do before this skill can work. */
export function issueOf(s: JobsState, id: string): Issue | null {
  const missing = toolsOf(s, id).filter((tool) => !s.conn[tool]);
  if (missing.length) return { kind: 'warn', text: `${TOOLS[missing[0]!].name} not connected` };
  if (s.fail[id]) return { kind: 'bad', text: 'Failing' };
  return null;
}

export type Attention = { key: string; kind: 'warn' | 'bad'; title: string; sub: string; cta: string; panel: { type: 'tool'; tool: ToolId } | { type: 'skill'; id: string } };

export function attention(s: JobsState, worker: WorkerKey): Attention[] {
  const byTool = new Map<ToolId, string[]>();
  const out: Attention[] = [];
  for (const id of allIds(worker)) {
    if (skillOf(id).locked) continue;
    for (const tool of toolsOf(s, id)) if (!s.conn[tool]) byTool.set(tool, [...(byTool.get(tool) ?? []), id]);
  }
  for (const [tool, ids] of byTool) {
    out.push({
      key: `tool-${tool}`, kind: 'warn', title: `Connect ${TOOLS[tool].name}`,
      sub: `${ids.length} skill${ids.length > 1 ? 's wait' : ' waits'} for it: ${ids.map((id) => skillOf(id).name).join(', ')}.`, cta: 'Connect', panel: { type: 'tool', tool },
    });
  }
  for (const id of allIds(worker)) {
    const fail = s.fail[id];
    if (fail && !toolsOf(s, id).some((tool) => !s.conn[tool])) {
      out.push({ key: `fail-${id}`, kind: 'bad', title: `${skillOf(id).name} is failing`, sub: `${fail.n} failed this week · ${jobOf(id).name}`, cta: 'Fix', panel: { type: 'skill', id } });
    }
  }
  return out;
}

const hash = (text: string) => { let h = 7; for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) % 9973; return h; };

/** Example numbers that stay the same on every load. */
export function metricsOf(s: JobsState, id: string) {
  const h = hash(id);
  const waiting = toolsOf(s, id).some((tool) => !s.conn[tool]);
  const runs = waiting ? 0 : 60 + (h % 880);
  const fail = s.fail[id];
  const success = fail ? Math.max(60, Math.round((100 * (runs - fail.n * 4)) / Math.max(runs, 1))) : 92 + (h % 8);
  return { h, runs, success, waiting };
}

export const toolCount = (s: JobsState, worker: WorkerKey) => {
  const counts = new Map<ToolId, number>();
  for (const id of allIds(worker)) if (!skillOf(id).locked) for (const tool of toolsOf(s, id)) counts.set(tool, (counts.get(tool) ?? 0) + 1);
  return counts;
};

export const readyCount = (worker: WorkerKey) => allIds(worker).filter((id) => !skillOf(id).locked).length;
export const kindText = (id: string) => kindOf(skillOf(id));
export const capName = (id: string) => { const skill = skillOf(id); return skill.cap ? CAPS[skill.cap].name : ''; };
export const workerName = (worker: WorkerKey) => WORKERS[worker].name;
