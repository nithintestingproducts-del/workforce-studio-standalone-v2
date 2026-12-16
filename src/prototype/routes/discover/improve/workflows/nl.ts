/*
  Editing the SOP in plain words. A small pattern matcher stands in for the language model the
  real product would call: add, remove, move and change a step, by number or by what it says.
  It returns the new list, the step to highlight and a sentence saying what happened.
*/

type NlResult = { steps: string[]; highlight: number; message: string } | { error: string };

const cap = (text: string) => {
  const t = text.trim().replace(/[.!]+$/, '');
  return t.charAt(0).toUpperCase() + t.slice(1);
};

const NUM = '(\\d+|first|last|the last)';

function position(word: string, count: number) {
  const w = word.toLowerCase();
  if (w === 'first' || w === 'top' || w === 'start') return 0;
  if (w === 'last' || w === 'bottom' || w === 'end' || w === 'the last') return count - 1;
  const n = parseInt(w, 10);
  return Number.isNaN(n) ? -1 : n - 1;
}

function find(steps: string[], words: string) {
  const w = words.toLowerCase().replace(/\b(the|a|an|step|section|one|thing)\b/g, '').trim();
  if (!w) return -1;
  const whole = steps.findIndex((step) => step.toLowerCase().includes(w));
  if (whole >= 0) return whole;
  const parts = w.split(/\s+/).filter((part) => part.length > 3);
  return steps.findIndex((step) => parts.length > 0 && parts.every((part) => step.toLowerCase().includes(part)));
}

export function editSop(steps: string[], input: string, noun: 'step' | 'section'): NlResult {
  const text = input.trim().replace(/\s+/g, ' ');
  const count = steps.length;
  const out = steps.slice();
  let m: RegExpMatchArray | null;

  if ((m = text.match(new RegExp(`^(?:remove|delete|drop|get rid of)\\s+(?:the\\s+)?(?:${noun}\\s+)?${NUM}(?:\\s+${noun})?$`, 'i')))) {
    const at = position(m[1]!, count);
    if (at < 0 || at >= count) return { error: `There is no ${noun} ${m[1]}. There are ${count}.` };
    const gone = out.splice(at, 1)[0];
    return { steps: out, highlight: -1, message: `Removed ${noun} ${at + 1}: “${gone}”.` };
  }
  if ((m = text.match(/^(?:remove|delete|drop|get rid of)\s+(?:the\s+)?(.+?)(?:\s+(?:step|section))?$/i))) {
    const at = find(out, m[1]!);
    if (at < 0) return { error: `I could not find a ${noun} about “${m[1]}”. Try the number, for example “remove ${noun} 2”.` };
    const gone = out.splice(at, 1)[0];
    return { steps: out, highlight: -1, message: `Removed ${noun} ${at + 1}: “${gone}”.` };
  }
  if ((m = text.match(new RegExp(`^(?:change|replace|rename|edit|rewrite|update)\\s+(?:the\\s+)?(?:${noun}\\s+)?${NUM}\\s+(?:to|with|so it says|to say|to read)\\s+(.+)$`, 'i')))) {
    const at = position(m[1]!, count);
    if (at < 0 || at >= count) return { error: `There is no ${noun} ${m[1]}.` };
    out[at] = cap(m[2]!);
    return { steps: out, highlight: at, message: `Changed ${noun} ${at + 1}.` };
  }
  if ((m = text.match(/^(?:change|replace|rename)\s+(.+?)\s+(?:to|with)\s+(.+)$/i))) {
    const at = find(out, m[1]!);
    if (at < 0) return { error: `I could not find a ${noun} about “${m[1]}”.` };
    out[at] = cap(m[2]!);
    return { steps: out, highlight: at, message: `Changed ${noun} ${at + 1}.` };
  }
  if ((m = text.match(new RegExp(`^move\\s+(?:the\\s+)?(?:${noun}\\s+)?${NUM}(?:\\s+${noun})?\\s+(.+)$`, 'i')))) {
    const from = position(m[1]!, count);
    if (from < 0 || from >= count) return { error: `There is no ${noun} ${m[1]}.` };
    const dest = m[2]!.toLowerCase().replace(/^to\s+/, '');
    let to: number;
    let d: RegExpMatchArray | null;
    if (/^(up|earlier)$/.test(dest)) to = from - 1;
    else if (/^(down|later)$/.test(dest)) to = from + 1;
    else if ((d = dest.match(/^(?:the\s+)?(top|start|bottom|end|first|last)\b/))) to = position(d[1]!, count);
    else if ((d = dest.match(new RegExp(`^(before|after)\\s+(?:${noun}\\s+)?${NUM}`)))) {
      const ref = position(d[2]!, count);
      to = d[1] === 'before' ? (ref > from ? ref - 1 : ref) : ref > from ? ref : ref + 1;
    } else if ((d = dest.match(new RegExp(`^(?:${noun}\\s+)?(\\d+)$`)))) to = parseInt(d[1]!, 10) - 1;
    else return { error: `I did not follow where to move it. Try “move ${noun} 3 to the top” or “move ${noun} 2 after ${noun} 4”.` };
    if (to < 0 || to >= count) return { error: 'That would move it outside the list.' };
    const [item] = out.splice(from, 1);
    out.splice(to, 0, item!);
    return { steps: out, highlight: to, message: `Moved ${noun} ${from + 1} to position ${to + 1}.` };
  }

  // Anything else is an addition: "add …", "ask the manager to approve before step 3", …
  let body = text.replace(/^(?:please\s+)?(?:add|insert|include|put in|create)\s+(?:a\s+|an\s+|the\s+)?(?:new\s+)?(?:step|section)?\s*(?:to\s+|that\s+|for\s+)?/i, '');
  let at = count;
  let mm: RegExpMatchArray | null;
  if ((mm = body.match(new RegExp(`^(.*?)\\s+(?:at\\s+the\\s+)?(before|after)\\s+(?:the\\s+)?(?:${noun}\\s+)?${NUM}(?:\\s+${noun})?$`, 'i'))) && mm[1]) {
    const ref = position(mm[3]!, count);
    if (ref < 0 || ref >= count) return { error: `There is no ${noun} ${mm[3]}.` };
    at = mm[2]!.toLowerCase() === 'before' ? ref : ref + 1;
    body = mm[1];
  } else if ((mm = body.match(/^(.*?)\s+(?:at\s+the\s+)?(?:end|bottom)$/i)) && mm[1]) {
    body = mm[1];
  } else if ((mm = body.match(/^(.*?)\s+(?:at\s+the\s+)?(?:top|start|beginning)$/i)) && mm[1]) {
    body = mm[1];
    at = 0;
  } else if (noun === 'step' && /reply|resolve/i.test(out[count - 1] ?? '')) at = count - 1;
  body = body.replace(/^(?:a\s+|an\s+)?(?:step|section)\s+(?:to\s+|that\s+|on\s+|about\s+)?/i, '');
  if (body.length < 4 || body.split(' ').length < 2) return { error: `Tell me what to change, for example “ask the manager to approve before ${noun} 3”.` };
  const added = cap(body);
  out.splice(at, 0, added);
  return { steps: out, highlight: at, message: `Added “${added}” as ${noun} ${at + 1}.` };
}
