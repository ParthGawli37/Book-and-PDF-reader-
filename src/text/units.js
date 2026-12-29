// The shared model for every file type.
//
// A block is one heading, paragraph, list item or verse:
//   { type: 'heading' | 'paragraph' | 'list' | 'verse' | 'code' | 'formula',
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
  if (unit.type === 'heading') return 650;
  if (unit.type === 'verse') {
    if (isLastInBlock) return 600;
    if (/[.!?;:]["”’')\]]*$/.test(text)) return 300;
    if (/[,—–-]$/.test(text)) return 180;
    return 90; // the thought runs on into the next line
  }
  // Text that stops mid-sentence carries on in the next block or page.
  if (isLastInBlock && unit.type === 'paragraph' && !/[.!?:…।]["”’')\]]*$/u.test(text)) return 60;
  if (isLastInBlock) return unit.type === 'list' ? 350 : 450;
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
