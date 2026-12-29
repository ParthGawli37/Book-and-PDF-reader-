import { looksLikeVerse } from '../text/units.js';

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
  return parts.flatMap((part) => {
    const lines = part.split('\n').map((l) => l.trim()).filter(Boolean);
    if (!lines.length || !/[\p{L}\p{N}]/u.test(part)) return [];
    const joined = lines.join(' ').replace(/\s+/g, ' ');
    if (lines.length <= 2 && CHAPTER.test(joined)) return [{ type: 'heading', level: 2, text: joined }];
    if (looksLikeVerse(lines)) return [{ type: 'verse', text: lines.join('\n'), lines }];
    if (lines.length > 1 && lines.every((l) => /^(?:[•●*-]|\d{1,3}[.)])\s+/.test(l))) {
      return lines.map((l) => ({ type: 'list', text: l }));
    }
    return [{ type: 'paragraph', text: joined }];
  });
}

function averageLine(chunk) {
  const lines = chunk.split('\n').filter((l) => l.trim());
  return lines.length > 1 ? lines.reduce((n, l) => n + l.length, 0) / lines.length : Infinity;
}
