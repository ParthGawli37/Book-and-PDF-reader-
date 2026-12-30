import { looksLikePlay, looksLikeVerse, playBlocks } from '../text/units.js';

const CHAPTER = /^(?:(?:chapter|part|book|act|scene|canto)\s+(?:\d+|[ivxlc]+|one|two|three|four|five|six|seven|eight|nine|ten)\b.{0,60}|prologue|epilogue|preface|introduction)$/i;

export function decodeText(bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder('utf-16be').decode(bytes);
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}

export function blocksFromText(text) {
  const chunks = text.replace(/\r\n?/g, '\n').split(/\n[ \t]*\n+/);
  // With no blank lines at all, each line is its own paragraph.
  const single = chunks.filter((c) => c.trim()).length === 1 && !looksLikeVerse(chunks[0].split('\n'));
  const wrapped = single && averageLine(chunks[0]) < 90;
  const parts = single && !wrapped ? chunks[0].split('\n') : chunks;
  const linesOf = (part) => part.split('\n').map((l) => l.trim()).filter(Boolean);
  const all = parts.map(linesOf).filter((lines) => lines.length);
  const play = looksLikePlay(all);
  const poem = !play && looksLikePoem(all);
  return parts.flatMap((part, at) => {
    const lines = linesOf(part);
    if (!lines.length || !/[\p{L}\p{N}]/u.test(part)) return [];
    const joined = lines.join(' ').replace(/\s+/g, ' ');
    if (lines.length <= 2 && CHAPTER.test(joined)) return [{ type: 'heading', level: 2, text: joined }];
    const staged = play && playBlocks(lines);
    if (staged) return staged;
    if (isTitle(joined, lines, parts.slice(at + 1))) return [{ type: 'heading', level: at ? 3 : 2, text: joined }];
    if ((poem && lines.length > 1) || looksLikeVerse(lines)) return [{ type: 'verse', text: lines.join('\n'), lines }];
    if (lines.length > 1 && lines.every((l) => /^(?:[•●*-]|\d{1,3}[.)])\s+/.test(l))) {
      return lines.map((l) => ({ type: 'list', text: l }));
    }
    return [{ type: 'paragraph', text: joined }];
  });
}

// Most of a poem is short lines in small groups, whatever the capitals are.
function looksLikePoem(parts) {
  const stanzas = parts.filter((lines) => lines.length > 1);
  const lines = stanzas.flat();
  if (stanzas.length < 2 || stanzas.length < parts.length * 0.6) return false;
  if (lines.some((l) => /^(?:[•●*-]|\d{1,3}[.)])\s+/.test(l))) return false;
  return lines.every((l) => l.length <= 60) && lines.reduce((n, l) => n + l.length, 0) / lines.length < 38;
}

// A short line alone that does not end like a sentence, with real text after it.
function isTitle(text, lines, rest) {
  return lines.length === 1 && text.length <= 70 && /^["“‘]?[\p{Lu}\d]/u.test(text) && !/[.,;:!?…”"’)\]]$/.test(text)
    && !/^(?:by|from|dear|to)\s/i.test(text) && !/^(?:\d{1,3}[.)]|[•●*-])\s/.test(text)
    && rest.some((part) => part.trim().length > text.length);
}

function averageLine(chunk) {
  const lines = chunk.split('\n').filter((l) => l.trim());
  return lines.length > 1 ? lines.reduce((n, l) => n + l.length, 0) / lines.length : Infinity;
}
