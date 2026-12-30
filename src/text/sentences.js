// Splits a paragraph into sentences and keeps each one's position in the
// original text, so the reader can highlight exactly what is being spoken.

const TITLE = /^(?:mrs|mr|ms|dr|prof|rev|gen|sgt|capt|lt|st|mt)\.$/i;
const ABBREVIATION = /^(?:e\.g|i\.e|etc|vs|approx|dept|eqs?|secs?|figs?|nos?|vols?|pp?|ch|inc|ltd|co|ph\.d|m\.d|a\.m|p\.m)\.$/i;
const NUMBERED = /^(?:figs?|eqs?|secs?|nos?|vols?|pp?|ch)\.$/i;
const LIST_NUMBER = /^\(?(?:\d{1,3}|[a-zA-Z])[.)]$/;
const SPEECH_VERB = /^(?:said|asked|replied|shouted|whispered|screamed|cried|called|answered|muttered|exclaimed|added|continued)\b/i;
const OPENERS = /^["“‘'«([{]+/;
const ENDING = /([.!?…।؟]+)(["”’'»\])}]*)$/u;

function endsSentence(word, next, afterNext) {
  word = word.replace(/(?<=[.!?"”])\[\d{1,3}\]$/, ""); // a note number after the stop: "it did.[1]"
  const match = word.match(ENDING);
  if (!match) return false;
  if (!next) return true;

  if (/^\.+$/.test(word)) return false; // a spaced ellipsis: ". . ."
  const bare = word.replace(OPENERS, '');
  const nextBare = next.replace(OPENERS, '');
  if (TITLE.test(bare)) return false;
  if (NUMBERED.test(bare) && /^\d/.test(nextBare)) return false;
  if (/^(?:\p{Lu}\.)+$/u.test(bare) && bare !== 'I.' && /^\p{Lu}/u.test(nextBare)) return false;
  // Lowercase after the stop means the sentence carries on: "e.g. this", "Wait… what?"
  if (/^\p{Ll}/u.test(nextBare)) {
    return !(ABBREVIATION.test(bare) || /[.…]$/u.test(bare) || match[2] || SPEECH_VERB.test(nextBare));
  }
  // "Run!" Tom shouted. The quote and who said it belong together.
  if (match[2] && /["”’'»]/.test(match[2]) && afterNext && SPEECH_VERB.test(afterNext)) return false;
  return true;
}

export function splitSentences(text) {
  const words = [...text.matchAll(/\S+/g)].map((m) => ({ text: m[0], start: m.index, end: m.index + m[0].length }));
  const sentences = [];
  let start = null;
  words.forEach((word, i) => {
    if (start === null) start = word.start;
    const next = words[i + 1]?.text;
    // "1. Heat the oven" is one thing to say.
    if (next && start === word.start && sentences.length === 0 && LIST_NUMBER.test(word.text)) return;
    if (!next || endsSentence(word.text, next, words[i + 2]?.text)) {
      const sentence = text.slice(start, word.end);
      if (/[\p{L}\p{N}]/u.test(sentence)) sentences.push({ start, end: word.end, text: sentence });
      start = null;
    }
  });
  return sentences;
}
