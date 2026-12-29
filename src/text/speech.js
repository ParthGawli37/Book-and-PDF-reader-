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
    .replace(/([$£€₹])(\d[\d,]*)(?:\.(\d{2}))?(?!\s*(?:million|billion|trillion|thousand))/gi,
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
