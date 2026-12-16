import { TOOLS, type ToolId } from './catalog';

/** The tool's letter mark. Greyed out while the tool is not connected. */
export function ToolMark({ tool, off }: { tool: ToolId; off?: boolean }) {
  const t = TOOLS[tool];
  return <i className={`jp-av${off ? ' is-off' : ''}`} style={{ background: t.bg, color: t.fg }} aria-hidden="true">{t.letter}</i>;
}
