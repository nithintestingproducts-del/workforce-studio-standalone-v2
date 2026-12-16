/**
 * PostCSS plugin for the CSS copied from Digits_All into src/prototype.
 *
 * Every rule is scoped under `.proto` (the wrapper around each prototype page and its portals), so the
 * prototype's styles reach only the prototype views and never this app's own pages or shell.
 * - `:root`/`html`/`body` stay in front: `:root[data-theme=dark] .x` becomes `:root[data-theme=dark] .proto .x`.
 *   A bare `:root { --tokens }` is kept global (the source token layer only adds new names).
 * - Selectors that style the shell around a prototype page (`.dsc-center-inner:has(.eco-page)`) are kept as is.
 * - Keyframe steps are left alone.
 */
import type { Plugin, Rule } from 'postcss';

const SCOPE = '.proto';
const ROOT = /^(:root|html|body)(?![\w-])((?:\[[^\]]*\]|:[\w-]+(?:\([^)]*\))?|\.[\w-]+)*)/;

function splitTopLevel(selector: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < selector.length; i += 1) {
    const ch = selector[i];
    if (ch === '(' || ch === '[') depth += 1;
    else if (ch === ')' || ch === ']') depth -= 1;
    else if (ch === ',' && depth === 0) {
      parts.push(selector.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(selector.slice(start));
  return parts.map((part) => part.trim()).filter(Boolean);
}

function scopeOne(selector: string, keepRoot: boolean): string {
  if (selector.startsWith(SCOPE) && /^\.proto(?![\w-])/.test(selector)) return selector;
  if (/^\.dsc-center-inner:has\(/.test(selector)) return selector;
  const root = ROOT.exec(selector);
  if (root) {
    const rest = selector.slice(root[0].length).trim();
    if (!rest) return keepRoot ? selector : `${selector} ${SCOPE}`;
    return `${root[0]} ${SCOPE} ${rest}`;
  }
  return `${SCOPE} ${selector}`;
}

function inKeyframes(rule: Rule): boolean {
  for (let node: { type: string; parent?: unknown } | undefined = rule.parent; node; node = node.parent as typeof node) {
    if (node.type === 'atrule' && /keyframes$/i.test((node as unknown as { name: string }).name)) return true;
  }
  return false;
}

export function scopePrototypeCss(): Plugin {
  return {
    postcssPlugin: 'scope-prototype-css',
    Once(root, { result }) {
      const from = (result.opts.from ?? '').replace(/\\/g, '/').split('?')[0];
      if (!from.includes('/src/prototype/') || !from.endsWith('.css')) return;
      const isTokenLayer = from.endsWith('/src/prototype/styles/system.css');
      root.walkRules((rule) => {
        if (inKeyframes(rule)) return;
        rule.selectors = splitTopLevel(rule.selector).map((sel) => scopeOne(sel, isTokenLayer));
      });
    },
  };
}
