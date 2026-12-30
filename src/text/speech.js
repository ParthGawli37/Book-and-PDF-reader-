// Turns written text into text that a voice can say. It edits the original
// string in place, so accents, dashes and other scripts are never lost.

const TITLES = {
  mr: 'Mister', mrs: 'Missus', dr: 'Doctor', prof: 'Professor', rev: 'Reverend',
  gen: 'General', sgt: 'Sergeant', capt: 'Captain', lt: 'Lieutenant', st: 'Saint', mt: 'Mount',
};

const UNITS = {
  km: 'kilometres', cm: 'centimetres', mm: 'millimetres', kg: 'kilograms', mg: 'milligrams',
};

const CURRENCY = { $: ['dollar', 'cent'], '£': ['pound', 'pence'], '€': ['euro', 'cent'], '₹': ['rupee', 'paise'] };

const REFERENCES = { Fig: 'Figure', Eq: 'Equation', Ch: 'Chapter', Sec: 'Section', Vol: 'Volume', No: 'Number' };
const SIGNS = { '½': [1, 2], '¼': [1, 4], '¾': [3, 4], '⅓': [1, 3], '⅔': [2, 3], '⅛': [1, 8] };
const PARTS = { 2: 'half', 3: 'third', 4: 'quarter', 5: 'fifth', 8: 'eighth' };

// Only fractions people write in recipes and measurements. 7/4 may be a date.
function sayFraction(whole, top, bottom) {
  const part = PARTS[bottom];
  if (!part || Number(top) >= Number(bottom)) return null;
  const said = part === 'half' ? (whole ? 'a half' : 'half a') : `${['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'][top]} ${part}${Number(top) > 1 ? 's' : ''}`;
  return whole ? `${whole} and ${said}` : said;
}

function sayMoney(symbol, whole, part) {
  const [major, minor] = CURRENCY[symbol];
  const majorWord = whole === '1' ? major : `${major}s`;
  if (!part || Number(part) === 0) return `${whole} ${majorWord}`;
  const amount = Number(part);
  const minorWord = minor === 'cent' && amount !== 1 ? 'cents' : minor;
  return `${whole} ${majorWord} and ${amount} ${minorWord}`;
}

export function toSpeech(text) {
  return text
    .replace(/\u00ad/g, '')
    .replace(/(?<=[\p{L}.,;:!?”"’)])\[\d{1,3}(?:[,–-]\s?\d{1,3})*\]/gu, '') // [1]: a note number
    .replace(/(\d)\s*°\s*C\b/g, '$1 degrees Celsius').replace(/(\d)\s*°\s*F\b/g, '$1 degrees Fahrenheit').replace(/(\d)\s*°/g, '$1 degrees')
    .replace(/(?:(\d+)\s+)?(?<![\d/])\b([1-9])\/([2-9])\b(?![\d/])/g, (m, whole, top, bottom) => sayFraction(whole, top, bottom) ?? m)
    .replace(/(?:(\d+)\s*)?([½¼¾⅓⅔⅛])/g, (m, whole, sign) => sayFraction(whole, ...SIGNS[sign]))
    .replace(/(?<=[\p{L}\d)])²/gu, ' squared').replace(/(?<=[\p{L}\d)])³/gu, ' cubed')
    .replace(/\b(Fig|Eq|Ch|Sec|Vol|No)s?\.\s*(?=\(?\d)/g, (m, word) => `${REFERENCES[word]} `)
    // Titles are only expanded before a name, so "Main St." stays as it is.
    .replace(/\b(Mr|Mrs|Dr|Prof|Rev|Gen|Sgt|Capt|Lt|St|Mt)\.?(?=\s+\p{Lu})/gu, (m, t) =>
      m.endsWith('.') ? TITLES[t.toLowerCase()] : m)
    .replace(/\be\.g\.,?/gi, 'for example,')
    .replace(/\bi\.e\.,?/gi, 'that is,')
    .replace(/\betc\.(?=\s*$)/i, 'et cetera.')
    .replace(/\betc\./gi, 'et cetera')
    .replace(/\bvs\./gi, 'versus')
    .replace(/\b(\d{1,2}(?::\d{2})?)\s*([ap])\.?m\b(\.?)(?=(\s*\S)?)/gi, (m, time, half, stop, more) =>
      `${time} ${half.toUpperCase()}M${more ? '' : stop}`)
    .replace(/([$£€₹])(\d[\d,]*)(?:\.(\d{2}))?(?![\d,.]*\d|\.\d|\s*(?:million|billion|trillion|thousand))/gi,
      (m, symbol, whole, part) => sayMoney(symbol, whole, part))
    .replace(/([$£€₹])(\d[\d,.]*)\s*(million|billion|trillion|thousand)/gi,
      (m, symbol, amount, scale) => `${amount} ${scale} ${CURRENCY[symbol][0]}s`)
    .replace(/(\d)\s*(km|cm|mm|kg|mg)\b/g, (m, digit, unit) => `${digit} ${UNITS[unit]}`)
    .replace(/(\d)\s*[–-]\s*(?=\d)/g, '$1 to ')
    .replace(/^\s*[•●○▪▫◦‣*]\s+/, '')
    .replace(/_{2,}|\*{2,}/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
