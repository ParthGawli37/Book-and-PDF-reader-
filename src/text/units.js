// The shared model for every file type.
//
// A block is one heading, paragraph, list item or verse:
//   { type: 'heading' | 'speaker' | 'direction' | 'paragraph' | 'list' | 'verse' | 'code' | 'formula',
//     text, level?, lines? }
// A unit is one thing the narrator says before pausing: a sentence, or one
// line of a poem.

import { splitSentences } from './sentences.js';
import { toSpeech } from './speech.js';

// Read out letter by letter these make no sense, so the listener is told what
// is on the page and can look.
const INSTEAD = { code: 'There is some code here.', formula: 'There is a formula here.' };

export function pauseAfter(unit, isLastInBlock) {
  const text = unit.text;
  if (unit.type === 'heading') return isLastInBlock ? 650 : 300;
  if (unit.type === 'speaker') return 250;
  if (unit.type === 'direction') return 500;
  if (unit.type === 'verse') {
    if (isLastInBlock) return 600;
    if (/[.!?;:]["”’')\]]*$/.test(text)) return 300;
    if (/[,—–-]$/.test(text)) return 180;
    return 90; // the thought runs on into the next line
  }
  // Text that stops mid-sentence carries on in the next block or page.
  if (isLastInBlock && unit.type === 'paragraph' && !/[.!?:…।]["”’')\]]*$/u.test(text)) return 60;
  if (isLastInBlock) return unit.type === 'list' || unit.type === 'row' ? 350 : 450;
  if (/[!?]["”’')\]]*$/.test(text)) return 260;
  return 200;
}

export function unitsFromBlock(block, blockIndex) {
  if (INSTEAD[block.type]) {
    const unit = { blockIndex, type: block.type, start: 0, end: block.text.length, text: block.text };
    return [{ ...unit, speech: INSTEAD[block.type], pause: 500 }];
  }
  const spans = block.type === 'verse' && block.lines
    ? versesFromLines(block.lines)
    : splitSentences(block.text);
  return spans.map((span, i) => {
    const unit = { blockIndex, type: block.type, start: span.start, end: span.end, text: span.text };
    unit.speech = toSpeech(span.text);
    unit.pause = pauseAfter(unit, i === spans.length - 1);
    return unit;
  }).filter((unit) => unit.speech);
}

function versesFromLines(lines) {
  let offset = 0;
  const spans = [];
  for (const line of lines) {
    if (/[\p{L}\p{N}]/u.test(line)) spans.push({ start: offset, end: offset + line.length, text: line });
    offset += line.length + 1;
  }
  return spans;
}

export function unitsFromBlocks(blocks) {
  const units = blocks.flatMap((block, i) => unitsFromBlock(block, i));
  units.forEach((unit, i) => { unit.index = i; });
  return units;
}

// Splits a play into who speaks, what they say and the stage directions, so
// each gets its own pace. Returns null for anything else.
const DIRECTION = /^[[(].{2,200}[\])]\.?$|^(?:Enter|Exit|Exeunt|Re-enter)\b[^“”"]{0,120}\.?$/;
const SPEAKER = /^(\p{Lu}[\p{Lu}.'’ -]{1,28}?)(?:[.:]\s*|\s*(?=[[(]))(.*)$/su;

export function playBlocks(lines) {
  const text = lines.join(' ');
  if (DIRECTION.test(text)) return [{ type: 'direction', text }];
  const speech = SPEAKER.exec(lines.join('\n'));
  const name = speech?.[1].trim();
  // Someone's initials, "NASA:" in an article and "WARNING." are not enough alone,
  // so the caller only uses this when the whole text looks like a play.
  if (!name || name.replace(/[^\p{Lu}]/gu, '').length < 2) return null;
  const said = speech[2].split('\n').map((l) => l.trim()).filter(Boolean);
  const words = !said.length ? [] : looksLikeVerse(said) || said.length === 2
    ? [{ type: 'verse', text: said.join('\n'), lines: said }]
    : [{ type: 'paragraph', text: said.join(' ') }];
  return [{ type: 'speaker', text: name }, ...words];
}

// Two or more people who each speak at least twice, or an act or scene heading.
export function looksLikePlay(parts) {
  const turns = new Map();
  for (const lines of parts) {
    const found = playBlocks(lines);
    if (found?.[0].type === 'speaker') turns.set(found[0].text, (turns.get(found[0].text) ?? 0) + 1);
  }
  const total = [...turns.values()].reduce((a, b) => a + b, 0);
  const staged = parts.some((lines) => /^(?:act|scene)\s+(?:\d+|[ivxlc]+)\b/i.test(lines[0] ?? ''));
  return turns.size >= 2 && total >= parts.length * 0.25 && (staged || total >= 4);
}

// Short lines that mostly do not end sentences are a poem, not prose.
export function looksLikeVerse(lines) {
  const real = lines.map((l) => l.trim()).filter(Boolean);
  if (real.length < 3) return false;
  // A sentence that starts partway along a line is prose, not a poem.
  if (real.filter((l) => /\p{L}[.!?]["”’']? ["“‘']?\p{Lu}/u.test(l)).length > real.length * 0.2) return false;
  // Neither is a run of people talking.
  if (real.filter((l) => /^[“"‘]/.test(l)).length > real.length * 0.4) return false;
  const short = real.filter((l) => l.length <= 60).length / real.length;
  const capitals = real.filter((l) => /^["“‘'(]?\p{Lu}/u.test(l)).length / real.length;
  const average = real.reduce((sum, l) => sum + l.length, 0) / real.length;
  const longest = Math.max(...real.map((l) => l.length));
  // Wrapped prose fills its lines, so all but the last are about equally long.
  const body = real.slice(0, -1);
  const filled = body.filter((l) => l.length > longest * 0.85).length / body.length;
  return short >= 0.9 && average < 50 && capitals >= (real.length < 5 ? 1 : 0.6) && filled < 0.8;
}
