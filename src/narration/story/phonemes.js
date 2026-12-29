// Turns English text into the sounds the storyteller voice was trained on.
// eSpeak works out how each word is said; the marks between words are kept,
// because the voice uses them for its rise, fall and pauses.

const MARKS = /([;:,.!?—…“”"()]+)/;

// The voice writes some sounds with one letter where eSpeak uses two.
const SHARED = [
  [/aɪ/g, 'I'], [/aʊ/g, 'W'], [/dʒ/g, 'ʤ'], [/eɪ/g, 'A'], [/tʃ/g, 'ʧ'], [/ɔɪ/g, 'Y'],
  [/ʲ/g, ''], [/ɚ/g, 'əɹ'], [/r/g, 'ɹ'], [/[xç]/g, 'k'], [/ɐ/g, 'ə'], [/ɬ/g, 'l'], [/[\u0303\u0329]/g, ''],
];
const AMERICAN = [[/oʊ/g, 'O'], [/ɜːɹ/g, 'ɜɹ'], [/ɜː/g, 'ɜɹ'], [/ɪə/g, 'iə'], [/ː/g, ''], [/ɾ/g, 'T'], [/ʔ/g, 't']];
const BRITISH = [[/eə/g, 'ɛː'], [/iə/g, 'ɪə'], [/əʊ/g, 'Q'], [/oʊ/g, 'Q'], [/e(?![ːə])/g, 'ɛ']];

const VOCABULARY = {};
const add = (first, letters) => [...letters].forEach((letter, i) => { VOCABULARY[letter] = first + i; });
[[1, ';:,.!?'], [9, '—…"()“” \u0303ʣʥʦʨᵝꭧAI'], [31, 'O'], [33, 'Q'], [35, 'ST'], [39, 'W'], [41, 'Yᵊabcdef'], [50, 'hijklmnopqrstuvwxyzɑɐɒæ'],
  [75, 'βɔɕç'], [80, 'ɖðʤə'], [85, 'ɚɛɜ'], [90, 'ɟ'], [92, 'ɡ'], [99, 'ɥ'], [101, 'ɨɪʝ'], [110, 'ɯɰŋɳɲɴø'], [118, 'ɸθœ'],
  [123, 'ɹ'], [125, 'ɾɻ'], [128, 'ʁɽʂʃʈʧ'], [135, 'ʊʋ'], [138, 'ʌɣɤ'], [142, 'χʎ'], [147, 'ʒʔ'], [156, 'ˈˌː'], [162, 'ʰ'], [164, 'ʲ'],
  [169, '↓'], [171, '→↗↘'], [177, 'ᵻ']].forEach(([first, letters]) => add(first, letters));

export const tokens = (sounds) => [...sounds].map((sound) => VOCABULARY[sound]).filter((id) => id !== undefined);

const sayYear = (match, century, rest) => {
  if (rest === '00') return `${century} hundred`;
  return rest[0] === '0' ? `${century} oh ${rest[1]}` : `${century} ${rest}`;
};

export function prepare(text) {
  return text
    .replace(/[‘’]/g, "'")
    .replace(/[«»„]/g, '"')
    .replace(/[[{]/g, '(').replace(/[\]}]/g, ')')
    .replace(/\.{3,}|(?:\. ){2,}\./g, '…')
    .replace(/\s+[-–]\s+|–|--+/g, '—')
    .replace(/(?<![\d,.$£€₹])(1[1-9])(\d\d)(?=s?\b)(?![,.]\d)/g, sayYear)
    .replace(/(\d),(?=\d{3})/g, '$1')
    .replace(/\b(\d{1,2}):([0-5]\d)\b/g, (match, hour, minute) =>
      (minute === '00' ? `${hour} o'clock` : `${hour} ${minute[0] === '0' ? `oh ${minute[1]}` : minute}`))
    .replace(/(\d)\.(\d+)/g, (match, whole, part) => `${whole} point ${[...part].join(' ')}`)
    .replace(/\s+/g, ' ')
    .trim();
}

export async function toSounds(text, british, phonemize) {
  const pieces = prepare(text).split(MARKS);
  const said = await Promise.all(pieces.map(async (piece, i) => {
    if (i % 2 || !/[\p{L}\p{N}]/u.test(piece)) return piece;
    let sounds = (await phonemize(piece, british ? 'en' : 'en-us')).join(' ').trim();
    for (const [from, to] of [...SHARED, ...(british ? BRITISH : AMERICAN)]) sounds = sounds.replace(from, to);
    return `${/^\s/.test(piece) ? ' ' : ''}${sounds}${/\s$/.test(piece) ? ' ' : ''}`;
  }));
  return said.join('').trim();
}
