// Rebuilds reading order and structure from the loose pieces of text in a PDF.
// Input coordinates are PDF points, with y growing upwards.

import { looksLikeVerse } from '../text/units.js';

const BULLET = /^(?:[•●○▪▫◦‣–*-]|\(?\d{1,3}[.)]|\(?[a-zA-Z][.)])\s+/;
const NUMBERED_HEADING = /^(?:\d+(?:\.\d+)+\.?\s+\p{Lu}|(?:chapter|section|part|book|act|scene|canto)\s+(?:\d+|[ivxlc]+)\b|(?:preface|foreword|prologue|epilogue|introduction|contents)$|Q\d+[.:\s]|question\s*\d+[.:\s])/iu;
const PAGE_MARK = /^(?:page\s+)?(?:\d+|[ivxlc]+)(?:\s*(?:of|\/|\|)\s*\d+)?$|^[-–—]\s*\d+\s*[-–—]$/i;
// Words that keep their hyphen when a line breaks there: three-week, self-made.
const KEEPS_HYPHEN = /(?:^|[^\p{L}])(?:one|two|three|four|five|six|seven|eight|nine|ten|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|self|well|half)$/iu;
const MATHS = /[=<>≤≥≈≠∑∏∫∂∇√∈→∞±×÷]/;
const MATHS_WORD = /^(?:log|exp|sin|cos|tan|max|min|lim|arg|det|var|cov|argmax|argmin|softmax)$/i;
const NOTICE = /copyright|all rights reserved|©|^(?:https?:\/\/|www\.)\S+$|^confidential$/i;

const median = (numbers) => {
  const sorted = [...numbers].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? 0;
};

export function layoutPage({ items, width, height, repeated = new Set() }) {
  const pieces = items
    .filter((it) => it.text.trim() && Math.abs(it.angle ?? 0) < 0.1)
    .map((it) => ({ ...it, x2: it.x + it.width }));
  if (!pieces.length) return [];

  const [text, notes] = notesBesideCode(pieces);
  const lines = columnsInOrder(text, width).flatMap((column, region) =>
    linesFrom(column).map((line) => ({ ...line, region })));
  for (const note of notes.sort((a, b) => a.y - b.y)) {
    // A note is read after the code it sits beside.
    let at = lines.findIndex((line) => line.y <= note.y + note.size);
    if (at < 0) at = lines.length;
    while (lines[at]?.code) at += 1;
    lines.splice(at, 0, ...linesFrom(note.pieces).map((line) => ({ ...line, region: note })));
  }
  const prose = lines.filter((line) => !line.code);
  const size = bodySize(prose.length ? prose : lines);
  const content = lines.filter((line) => !isMargin(line, size, height, repeated));
  return blocksFrom(content, size);
}

// Programming books often print remarks to the right of the code.
function notesBesideCode(pieces) {
  const code = pieces.filter((p) => p.mono);
  const taken = new Set();
  const notes = [];
  const sameRow = (a, b) => Math.abs(a.y - b.y) < Math.max(a.size, b.size) * 0.7;
  for (const piece of pieces) {
    if (piece.mono || taken.has(piece)) continue;
    const row = pieces.filter((p) => p !== piece && sameRow(p, piece) && p.x < piece.x);
    const beside = row.length && row.every((p) => p.mono) && row.every((p) => piece.x - p.x2 > piece.size * 1.5);
    if (!beside) continue;
    const note = [piece];
    taken.add(piece);
    for (let grew = true; grew;) {
      grew = false;
      for (const p of pieces) {
        if (p.mono || taken.has(p) || p.x < piece.x - 3) continue;
        const near = note.some((n) => sameRow(n, p) || (Math.abs(p.x - piece.x) < 3 && Math.abs(n.y - p.y) < p.size * 1.8));
        if (near) { note.push(p); taken.add(p); grew = true; }
      }
    }
    notes.push({ pieces: note, y: Math.max(...note.map((p) => p.y)), size: piece.size });
  }
  return code.length ? [pieces.filter((p) => !taken.has(p)), notes] : [pieces, []];
}

// Finds an empty vertical gap down the middle of the page. Anything that
// crosses it, such as a title, separates the columns above from those below.
function columnsInOrder(pieces, width) {
  const gutter = findGutter(pieces, width);
  if (gutter === null) return [pieces];
  const sorted = [...pieces].sort((a, b) => b.y - a.y);
  const regions = [];
  let left = [];
  let right = [];
  let full = [];
  const flushColumns = () => {
    if (left.length) regions.push(left);
    if (right.length) regions.push(right);
    left = [];
    right = [];
  };
  for (const piece of sorted) {
    if (piece.x < gutter && piece.x2 > gutter) {
      flushColumns();
      full.push(piece);
    } else {
      const sameLineAsFull = full.length && Math.abs(full.at(-1).y - piece.y) < 2;
      if (sameLineAsFull) { full.push(piece); continue; }
      if (full.length) { regions.push(full); full = []; }
      (piece.x2 <= gutter ? left : right).push(piece);
    }
  }
  if (full.length) regions.push(full);
  flushColumns();
  return regions;
}

function findGutter(pieces, width) {
  if (pieces.length < 12) return null;
  let best = null;
  for (let x = width * 0.35; x <= width * 0.65; x += 3) {
    const crossing = pieces.filter((p) => p.x < x + 4 && p.x2 > x - 4).length;
    if (best === null || crossing < best.crossing) best = { x, crossing };
  }
  if (best.crossing > pieces.length * 0.08) return null;
  // Both sides must be real columns: wide lines over a good part of the page.
  const columnLines = (side) => linesFrom(side).filter((l) => l.x2 - l.x > width * 0.2);
  const leftLines = columnLines(pieces.filter((p) => p.x2 <= best.x));
  const rightLines = columnLines(pieces.filter((p) => p.x >= best.x));
  if (leftLines.length < 5 || rightLines.length < 5) return null;
  // Columns start at a shared left edge. A table or a gap in prose does not.
  const edge = median(rightLines.map((l) => l.x));
  const aligned = rightLines.filter((l) => Math.abs(l.x - edge) < 20).length;
  return aligned >= rightLines.length * 0.7 ? best.x : null;
}

function linesFrom(pieces) {
  const sorted = [...pieces].sort((a, b) => b.y - a.y || a.x - b.x);
  const groups = [];
  for (const piece of sorted) {
    const last = groups.at(-1);
    if (last && Math.abs(last.y - piece.y) <= Math.min(last.size, piece.size) * 0.4 + 1) {
      // Some PDFs draw text twice to make it look bold.
      const drawnTwice = last.pieces.some((p) => p.text === piece.text && Math.abs(p.x - piece.x) < 2);
      if (!drawnTwice) last.pieces.push(piece);
      last.size = Math.max(last.size, piece.size);
    } else {
      groups.push({ y: piece.y, size: piece.size, pieces: [piece] });
    }
  }
  return groups.map(({ y, pieces: group }) => {
    group.sort((a, b) => a.x - b.x);
    const chars = [];
    let previous = null;
    for (const piece of group) {
      const gap = previous ? piece.x - previous.x2 : 0;
      const spaced = !chars.length || chars.at(-1).char === ' ' || piece.text.startsWith(' ');
      if (previous && !spaced && gap > piece.size * 0.12) chars.push({ char: ' ', x: previous.x2, x2: piece.x });
      const step = piece.width / piece.text.length;
      for (let i = 0; i < piece.text.length; i += 1) {
        chars.push({ char: piece.text[i], x: piece.x + step * i, x2: piece.x + step * (i + 1) });
      }
      previous = piece;
    }
    while (chars.length && !chars[0].char.trim()) chars.shift();
    while (chars.length && !chars.at(-1).char.trim()) chars.pop();
    const letters = group.reduce((n, p) => n + p.text.trim().length, 0);
    const main = group.reduce((a, b) => (b.text.length > a.text.length ? b : a));
    return {
      y,
      chars,
      text: chars.map((c) => c.char).join(''),
      size: main.size,
      code: group.filter((p) => p.mono).reduce((n, p) => n + p.text.trim().length, 0) > letters * 0.5,
      bold: group.filter((p) => p.bold).reduce((n, p) => n + p.text.trim().length, 0) > letters * 0.8,
      x: chars[0]?.x ?? 0,
      x2: chars.at(-1)?.x2 ?? 0,
    };
  }).filter((line) => line.text);
}

// The size most of the letters are set in, so a page of headings is not
// mistaken for body text.
function bodySize(lines) {
  const letters = new Map();
  for (const line of lines) {
    const size = Math.round(line.size * 2) / 2;
    letters.set(size, (letters.get(size) ?? 0) + line.text.length);
  }
  return [...letters].sort((a, b) => b[1] - a[1])[0][0];
}

export const marginKey = (text) => text.toLowerCase().replace(/\d+/g, '#').replace(/\s+/g, ' ').trim();

export const inMargin = (y, height) => y >= height * 0.9 || y <= height * 0.1;

// Page numbers and running headers are left out. Real text that happens to sit
// near the edge is kept, because skipping a line of a story is the worse mistake.
function isMargin(line, size, height, repeated) {
  if (!inMargin(line.y, height)) return false;
  if (PAGE_MARK.test(line.text) || repeated.has(marginKey(line.text))) return true;
  return NOTICE.test(line.text) && line.size <= size;
}

function blocksFrom(lines, size) {
  const gaps = lines.slice(1)
    .map((line, i) => (line.region === lines[i].region ? lines[i].y - line.y : 0))
    .filter((gap) => gap > 0 && gap < size * 3);
  // The gap between lines of one paragraph, not between paragraphs.
  const leading = [...gaps].sort((a, b) => a - b)[Math.floor(gaps.length * 0.3)] || size * 1.2;
  const leftEdge = new Map();
  for (const line of lines) leftEdge.set(line.region, [...(leftEdge.get(line.region) ?? []), line.x]);
  for (const [region, xs] of leftEdge) leftEdge.set(region, median(xs));

  const formulas = formulaLines(lines, size);

  const kind = (line, above) => {
    if (line.code) return 'code';
    if (formulas.has(line)) return 'formula';
    const short = line.text.length < 90;
    const ends = /[.!?,;]["”’']?$/.test(line.text);
    if (line.size >= size * 1.2 && short) return 'heading';
    if (short && line.text.length < 70 && NUMBERED_HEADING.test(line.text) && !/[.,;]$/.test(line.text)) return 'heading';
    if (line.bold && short && !ends) return 'heading';
    const apart = !above || above.region !== line.region || above.y - line.y > leading * 1.45;
    if (line.size >= size * 1.08 && apart && line.text.length < 70 && !ends) return 'heading';
    if (BULLET.test(line.text)) return 'list';
    return 'text';
  };

  const groups = [];
  lines.forEach((line, i) => {
    const previous = lines[i - 1];
    const type = kind(line, previous);
    const group = groups.at(-1);
    let starts = !previous || type === 'list' || type !== (group.type === 'list' ? 'text' : group.type);
    const byNote = previous && previous.region !== line.region && (previous.region.pieces || line.region.pieces);
    if (type === 'code' || type === 'formula') {
      starts = type !== group?.type; // a listing is one thing, blank lines and all
    } else if (!starts && type === 'heading') {
      starts = Math.abs(previous.size - line.size) > 1 || previous.y - line.y > line.size * 2.2;
    } else if (!starts && previous.region === line.region) {
      const indented = line.x - leftEdge.get(line.region) > size * 0.8 && line.x - leftEdge.get(line.region) < size * 5;
      const previousIndented = previous.x - leftEdge.get(line.region) > size * 0.8;
      const ended = /[.!?:…]["”’')\]]*$/.test(previous.text);
      starts = previous.y - line.y > leading * 1.45 || (group.type !== 'list' && indented && ended && (!previousIndented || /^[“"‘]/.test(line.text) || /[”"’]$/.test(previous.text)));
    }
    if (starts || byNote) groups.push({ type, lines: [line] });
    else group.lines.push(line);
  });

  return groups.map((group) => {
    if (group.type === 'code' || group.type === 'formula') return joinLines(group.lines, group.type);
    // Large print that runs on in full sentences is text, not a heading.
    const words = group.lines.map((l) => l.text).join(' ');
    if (group.type === 'heading' && words.length > 80 && /[.!?]$/.test(words)) return joinLines(group.lines, 'paragraph');
    if (group.type === 'text' && looksLikeVerse(group.lines.map((l) => l.text))) return joinLines(group.lines, 'verse');
    return joinLines(group.lines, group.type === 'text' ? 'paragraph' : group.type);
  });
}

// Lines set apart as mathematics: symbols and hardly a real word. The small
// pieces around them, such as limits above a sum, belong to them.
function formulaLines(lines, size) {
  // Italic letters used as mathematical names are not words.
  const words = (line) => line.text.replace(/[\u{1d400}-\u{1d7ff}]/gu, ' ').match(/\p{L}{3,}/gu)?.filter((w) => !MATHS_WORD.test(w)).length ?? 0;
  const found = new Set(lines.filter((line) => !line.code && MATHS.test(line.text)
    && words(line) <= (/\(\d+(?:\.\d+)+\)$/.test(line.text) ? 3 : 0)));
  const scrap = (line) => line.text.length < 16 && !words(line) && !/^["“‘]|\p{L}[.!?]["”’]?$/u.test(line.text);
  for (const list of [lines, [...lines].reverse()]) {
    list.forEach((line, i) => {
      const before = list[i - 1];
      if (before && found.has(before) && scrap(line) && Math.abs(before.y - line.y) < size * 2.5) found.add(line);
    });
  }
  return found;
}

// Joins lines into running text while remembering where each letter was drawn.
function joinLines(lines, type) {
  const chars = [];
  lines.forEach((line, i) => {
    const place = (c) => ({ ...c, line });
    if (i > 0) {
      const last = chars.at(-1);
      const kept = type === 'verse' || type === 'code';
      const wrapped = !kept && /[-\u00ad]/.test(last.char) && /\p{Ll}/u.test(chars.at(-2)?.char ?? '') && /^\p{Ll}/u.test(line.text);
      const keeps = wrapped && last.char === '-' && KEEPS_HYPHEN.test(chars.slice(-14, -1).map((c) => c.char).join(''));
      if (wrapped && !keeps) chars.pop();
      else if (!wrapped) chars.push(place({ char: kept ? '\n' : ' ', x: last.x2, x2: last.x2 }));
    }
    chars.push(...line.chars.map(place));
  });
  const block = { type, text: chars.map((c) => c.char).join(''), chars };
  if (type === 'verse') block.lines = lines.map((l) => l.text);
  return block;
}

// The areas of the page that a stretch of a block's text covers, one per line.
export function rectsFor(block, start, end) {
  const byLine = new Map();
  for (const char of block.chars.slice(start, end)) {
    if (!char.char.trim()) continue;
    const rect = byLine.get(char.line);
    if (rect) rect.x2 = Math.max(rect.x2, char.x2);
    else byLine.set(char.line, { x: char.x, x2: char.x2, y: char.line.y, size: char.line.size });
  }
  return [...byLine.values()];
}
