// What kind of writing is open, and how to explain each kind.

export const KINDS = [
  ['story', 'A story', 'This is a story. Say what happens, who is involved, and why they act or feel that way.'],
  ['poem', 'A poem', 'This is a poem. Say plainly what the words describe, then what that picture may stand for. An idea written like a name, such as Death or Time, may be a person in the poem.'],
  ['play', 'A play', 'This is a play. Put it into everyday English first (“wherefore” means “why”, “thou” means “you”), then say what the speaker feels or wants. The name before each line is who is speaking.'],
  ['textbook', 'A textbook', 'This is a textbook. Explain the idea in everyday words first, then give one small example.'],
  ['advice', 'Advice, such as money or self-help', 'This book gives advice. Give the writer’s main point and the reason behind it, as the writer’s view and not as a fact.'],
  ['article', 'News or an article', 'This is an article. Say what happened, who is involved, and why it matters.'],
  ['other', 'Something else', 'Explain the main point and why it matters.'],
].map(([id, name, style]) => ({ id, name, style }));

const RULES = 'You are a warm, patient teacher helping someone understand a book. Answer in your own simple words, in two or three short sentences. Use only facts from the passages, keep to what the writer means by each word, and copy numbers exactly. If they do not tell you, say that these pages do not say.';

export const styleFor = (id) => `${RULES} ${KINDS.find((kind) => kind.id === id).style}`;

// Judged from pages taken from across the book.
export function guessKind(pages) {
  const units = pages.flat();
  const all = units.map((unit) => unit.text).join('\n');
  const words = all.split(/\s+/).length;
  if (words < 20) return 'other';
  const share = (type) => units.filter((unit) => unit.type === type).reduce((n, unit) => n + unit.text.split(/\s+/).length, 0) / words;
  const rate = (pattern) => ((all.match(pattern) ?? []).length / words) * 1000;

  if (units.filter((unit) => unit.type === 'speaker').length >= 3) return 'play';
  if (share('verse') > 0.5) return 'poem';
  const scores = {
    textbook: rate(/\b(?:definition|theorem|equation|formula|exercises?|example|figure|chapter \d|section \d|algorithm|function|variable|vector|experiment|calculate|diagram|summary)\b/gi)
      + (share('code') + units.filter((unit) => unit.type === 'code' || unit.type === 'formula').length / Math.max(1, units.length)) * 60,
    advice: rate(/\b(?:money|income|wealth|assets?|liabilit\w+|invest\w*|debt|rich|poor|success\w*|habits?|goals?|you should|you can|your life|yourself|mindset)\b/gi),
    article: rate(/\b(?:reported|according to|spokes\w+|officials?|council|minister|police|government|on (?:mon|tues|wednes|thurs|fri|satur|sun)day|percent|million|study found|researchers)\b/gi),
    story: rate(/\b(?:he|she|they|him|her)\b/gi) * 0.18 + rate(/\b(?:said|asked|replied|cried|whispered|thought|looked|turned|walked|smiled)\b/gi) * 0.9 + rate(/[“"][^”"]{2,}[”"]/g) * 0.3,
  };
  const [best, score] = Object.entries(scores).sort((a, b) => b[1] - a[1])[0];
  return score >= 5 ? best : 'other';
}
