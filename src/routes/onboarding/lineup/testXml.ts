import { vi } from 'vitest';

/* Vitest runs in node, which has no DOMParser. SVGLoader.parse only needs a tiny element tree
   (nodeType, nodeName, attributes, childNodes), so this stub parses the flat Digit SVGs. */
type El = {
  nodeType: 1;
  nodeName: string;
  childNodes: El[];
  hasAttribute(name: string): boolean;
  getAttribute(name: string): string | null;
};

function parseXml(text: string): El {
  const root: El = element('#root', {});
  const stack: El[] = [root];
  for (const m of text.matchAll(/<(\/?)([a-zA-Z][\w:-]*)([^>]*?)(\/?)>/g)) {
    const [, closing, name, rawAttrs, selfClose] = m;
    if (closing) {
      stack.pop();
      continue;
    }
    const attrs: Record<string, string> = {};
    for (const a of rawAttrs.matchAll(/([\w:-]+)="([^"]*)"/g)) attrs[a[1]] = a[2];
    const el = element(name, attrs);
    stack[stack.length - 1].childNodes.push(el);
    if (!selfClose) stack.push(el);
  }
  return root.childNodes[0];
}

function element(nodeName: string, attrs: Record<string, string>): El {
  return {
    nodeType: 1,
    nodeName,
    childNodes: [],
    hasAttribute: (k) => k in attrs,
    getAttribute: (k) => attrs[k] ?? null,
  };
}

export function stubDomParser(): void {
  vi.stubGlobal(
    'DOMParser',
    class {
      parseFromString(text: string) {
        return { documentElement: parseXml(text) };
      }
    },
  );
}

