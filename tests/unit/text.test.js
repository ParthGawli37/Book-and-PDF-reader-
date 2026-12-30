import { layoutPage } from '../../src/docs/pdf-layout.js';
import { cut, SAMPLE_RATE } from '../../src/narration/story/audio.js';
import { split } from '../../src/narration/story/speaker.js';
import { nextTake } from '../../src/narration/story/takes.js';
import { prepare, tokens, toSounds } from '../../src/narration/story/phonemes.js';
import { otherLanguage } from '../../src/narration/voices.js';
import { describe, expect, test } from 'vitest';
import { splitSentences } from '../../src/text/sentences.js';
import { toSpeech } from '../../src/text/speech.js';
import { looksLikeVerse, unitsFromBlocks } from '../../src/text/units.js';
import { paginate } from '../../src/docs/flow.js';
import { blocksFromText, decodeText } from '../../src/docs/text.js';
import { blocksFromHtml } from '../../src/docs/html-blocks.js';
import { splitForVoice } from '../../src/narration/browser-voice.js';

describe('toSpeech', () => {
  test.each([
    ['The café in Zürich was naïve.', 'The café in Zürich was naïve.'],
    ['नमस्ते दुनिया', 'नमस्ते दुनिया'],
    ['He paused — then ran… away.', 'He paused — then ran… away.'],
    ['Dr. Smith met Mrs. Lee on Main St.', 'Doctor Smith met Missus Lee on Main St.'],
    ['It cost $5.50, not $1.', 'It cost 5 dollars and 50 cents, not 1 dollar.'],
    ['A $3 million deal', 'A 3 million dollars deal'],
    ['We met at 5 p.m.', 'We met at 5 PM.'],
    ['At 5:30 pm we ate.', 'At 5:30 PM we ate.'],
    ['Fruit, e.g. apples', 'Fruit, for example, apples'],
    ['pages 10–12', 'pages 10 to 12'],
    ['It weighs 3 kg.', 'It weighs 3 kilograms.'],
    ['• Milk', 'Milk'],
    ['I am sure.', 'I am sure.'],
  ])('%s', (text, said) => expect(toSpeech(text)).toBe(said));
});

describe('splitSentences', () => {
  test.each([
    ['Dr. Smith left. He ran.', ['Dr. Smith left.', 'He ran.']],
    ['J. K. Rowling wrote it. I read it.', ['J. K. Rowling wrote it.', 'I read it.']],
    ['See Fig. 3 for more. Then stop.', ['See Fig. 3 for more.', 'Then stop.']],
    ['“Run!” she cried. “Now!”', ['“Run!” she cried.', '“Now!”']],
    ['“Stop!” Tom shouted. They stopped.', ['“Stop!” Tom shouted.', 'They stopped.']],
    ['Version 3.14 works. Wait… what? Yes.', ['Version 3.14 works.', 'Wait… what?', 'Yes.']],
    ['Values x1, . . . , xn are given. Good.', ['Values x1, . . . , xn are given.', 'Good.']],
    ['It was he and I. Then we left.', ['It was he and I.', 'Then we left.']],
    ['सूरज निकला। दिन हुआ।', ['सूरज निकला।', 'दिन हुआ।']],
    ['* * *', []],
  ])('%s', (text, expected) => {
    const found = splitSentences(text);
    expect(found.map((s) => s.text)).toEqual(expected);
    for (const s of found) expect(text.slice(s.start, s.end)).toBe(s.text);
  });
});

const POEM = ['Tyger Tyger, burning bright,', 'In the forests of the night;', 'What immortal hand or eye,', 'Could frame thy fearful symmetry?'];

test('a poem is told apart from wrapped prose', () => {
  expect(looksLikeVerse(POEM)).toBe(true);
  expect(looksLikeVerse(['The old man walked down the long road', 'Toward the sea and he did not look back', 'Because there was nothing left for him', 'There.'])).toBe(false);
});

test('poems are read line by line, running on where the thought does', () => {
  const units = unitsFromBlocks([{ type: 'verse', text: POEM.join('\n'), lines: POEM }]);
  expect(units.map((u) => u.text)).toEqual(POEM);
  expect(units[1].pause).toBeGreaterThan(units[0].pause);
});

test('a sentence cut off by the end of a page has almost no pause', () => {
  const [cut, whole] = unitsFromBlocks([{ type: 'paragraph', text: 'He opened the' }, { type: 'paragraph', text: 'door.' }]);
  expect(cut.pause).toBeLessThan(100);
  expect(whole.pause).toBeGreaterThan(300);
});

test('plain text keeps chapters, paragraphs, verse and lists apart', () => {
  const blocks = blocksFromText(`CHAPTER I\n\nIt was a dark night,\nand rain fell.\n\n${POEM.join('\n')}\n\n- one\n- two\n`);
  expect(blocks.map((b) => b.type)).toEqual(['heading', 'paragraph', 'verse', 'list', 'list']);
});

test('text in older encodings opens', () => {
  expect(decodeText(new Uint8Array([0x63, 0x61, 0x66, 0xe9]))).toBe('café');
  expect(decodeText(new Uint8Array([0xff, 0xfe, 0x68, 0, 0x69, 0]))).toBe('hi');
});

test('web pages give their article, without menus', () => {
  const long = 'This is the story. '.repeat(30);
  const blocks = blocksFromHtml(`<div>Subscribe now</div><article><h2>Title</h2><p>${long}</p></article><footer>Links</footer>`);
  expect(blocks.map((b) => b.text)).toEqual(['Title', long.trim()]);
});

test('pages start at chapters and never strand a heading', () => {
  const p = (n) => ({ type: 'paragraph', text: 'x'.repeat(n) });
  const h = { type: 'heading', level: 3, text: 'Heading' };
  const pages = paginate([p(500), p(400), h, p(300), { ...h, chapterStart: true }, p(10)], 1000);
  expect(pages.map((page) => page.length)).toEqual([2, 2, 2]);
});

test('long sentences are split for online voices only', () => {
  const text = `${'word '.repeat(30)}end, ${'more '.repeat(30)}done.`;
  const parts = splitForVoice(text, { localService: false });
  expect(parts.length).toBeGreaterThan(1);
  expect(parts.every((p) => p.length <= 180)).toBe(true);
  expect(parts.join(' ')).toBe(text);
  expect(splitForVoice(text, { localService: true })).toEqual([text]);
});

const pdfLine = (text, x, y, size = 15) => ({ text, x, y, size, width: text.length * size * 0.45 });
const layout = (items) => layoutPage({ items, width: 612, height: 792 }).map((b) => [b.type, b.text]);

test('short lines of dialogue are people talking, not a poem', () => {
  expect(layout([
    pdfLine('She poured two cups of tea and sat down by the window', 77, 418),
    pdfLine('without a word.', 77, 400),
    pdfLine('“Is it still raining?”', 99, 382),
    pdfLine('“A little,” Tom said.', 99, 364),
    pdfLine('“Then we will wait,” she told him.', 99, 346),
    pdfLine('They watched the drops run down the glass for a while', 77, 328),
  ]).map(([type]) => type)).not.toContain('verse');
});

test('a slightly larger line standing apart is a heading', () => {
  expect(layout([
    pdfLine('The first part ends with this line of ordinary text here.', 77, 400),
    pdfLine('Waiting for the Rain', 77, 355, 17.4),
    pdfLine('You had better start packing for the trip now, before a three-', 77, 331),
    pdfLine('week holiday makes you for-', 77, 313),
    pdfLine('get what you learned.', 77, 295),
  ])).toEqual([
    ['paragraph', 'The first part ends with this line of ordinary text here.'],
    ['heading', 'Waiting for the Rain'],
    ['paragraph', 'You had better start packing for the trip now, before a three-week holiday makes you forget what you learned.'],
  ]);
});

describe('storyteller voice', () => {
  test('cuts between sentences, even very short ones', () => {
    const second = SAMPLE_RATE;
    const sound = new Float32Array(second);
    const loud = (from, to) => sound.fill(0.3, from * second, to * second);
    loud(0.02, 0.18); loud(0.22, 0.38); loud(0.42, 0.98);
    const clips = cut(sound, [0.2 * second, 0.4 * second, second]);
    expect(clips.map((clip) => clip.length > 0.1 * second)).toEqual([true, true, true]);
    expect(clips[0].length).toBeLessThan(0.25 * second);
  });

  test('says little at first and more once speech is waiting', () => {
    const units = Array.from({ length: 8 }, (_, index) => ({ index, blockIndex: 0, type: 'paragraph', speech: 'x'.repeat(50) }));
    expect(nextTake(units, () => false, 0, 0.5)).toHaveLength(1);
    expect(nextTake(units, () => false, 5, 0.5)).toHaveLength(3);
    expect(nextTake(units, () => false, 60, 0.5)).toHaveLength(4);
    expect(nextTake(units, (unit) => unit.index < 2, 60, 0.5)[0]).toBe(units[2]);
    units[1].blockIndex = 1;
    expect(nextTake(units, () => false, 60, 0.5)).toHaveLength(1);
  });

  test('writes numbers and marks the way they are said', () => {
    expect(prepare('In 1994, 1,200 people paid 3.14 at 5:05 – “Yes...”')).toBe('In 19 94, 1200 people paid 3 point 1 4 at 5 oh 5—“Yes…”');
    expect(prepare('The 1800s and 1905')).toBe('The 18 hundreds and 19 oh 5');
  });

  test('keeps the marks that shape the tone', async () => {
    const sounds = await toSounds('“Run!” he said, softly…', false, async (words) => [words]);
    expect(sounds).toBe('“Run!” he said, softly…');
    expect(tokens('a!')).toEqual([43, 5]);
  });

  test('splits a sentence that is too long without losing any of it', () => {
    const long = Array.from({ length: 1300 }, (_, i) => (i % 90 === 89 ? 3 : 50));
    const pieces = split(long);
    expect(pieces.flat()).toEqual(long);
    expect(Math.max(...pieces.map((piece) => piece.length))).toBeLessThanOrEqual(500);
  });

  test('knows text that needs another language', () => {
    expect(otherLanguage('सूरज निकला।')).toBe('hi');
    expect(otherLanguage('Он ушёл.')).toBe('ru');
    expect(otherLanguage('The café in α Centauri')).toBeNull();
  });
});

test('code and formulas are announced instead of spelled out', () => {
  const line = (text, x, y, extra) => ({ ...pdfLine(text, x, y, 10), ...extra });
  const blocks = layoutPage({ width: 612, height: 792, items: [
    line('We add the numbers and print the result like this:', 72, 600),
    line('x = 1', 72, 580, { mono: true }), line('print(x)', 72, 566, { mono: true }),
    line('The value of the loss is given by the sum of all errors:', 72, 540),
    line('L = ∑ (y - p)', 200, 515), line('i=1', 215, 505),
    line('This is called the squared error of the whole model.', 72, 480),
  ] });
  expect(blocks.map((b) => b.type)).toEqual(['paragraph', 'code', 'paragraph', 'formula', 'paragraph']);
  expect(unitsFromBlocks(blocks).map((u) => u.speech)[1]).toBe('There is some code here.');
});

test('notes printed beside code are read after it', () => {
  const line = (text, x, y, extra) => ({ ...pdfLine(text, x, y, 10), ...extra });
  const blocks = layoutPage({ width: 612, height: 792, items: [
    line('Each force is added in turn, as the next lines show.', 72, 600),
    line('void apply() {', 80, 570, { mono: true }),
    line('total.add(force);', 90, 555, { mono: true }), line('Add each force to the', 350, 555),
    line('total, one at a time.', 350, 543),
    line('}', 80, 540, { mono: true }),
    line('Now we are ready to move the object.', 72, 505),
  ] });
  expect(blocks.map((b) => b.type)).toEqual(['paragraph', 'code', 'paragraph', 'paragraph']);
  expect(blocks[2].text).toBe('Add each force to the total, one at a time.');
});

describe('different kinds of writing', () => {
  const kinds = (text) => blocksFromText(text).map((b) => b.type);
  const said = (text) => blocksFromText(text).flatMap((b) => unitsFromBlocks([b])).map((u) => u.speech);

  test('reads a play as speakers, lines and stage directions', () => {
    const play = 'ACT I. SCENE II.\n\n[Enter ROMEO]\n\nROMEO.\nBut soft, what light through yonder window breaks?\nIt is the east, and Juliet is the sun.\n\nJULIET. O Romeo, Romeo!';
    expect(kinds(play)).toEqual(['heading', 'direction', 'speaker', 'verse', 'speaker', 'paragraph']);
    expect(said(play)).toContain('JULIET');
  });

  test('does not take capitals in an article for a play', () => {
    expect(kinds('NASA: the agency said it will fly.\n\nThe launch is set for May.\n\nWARNING. Keep clear of the pad.\n\nCrowds are expected.')).toEqual(Array(4).fill('paragraph'));
  });

  test('keeps the lines of a poem without capitals or rhyme', () => {
    expect(kinds('so much depends\nupon\n\na red wheel\nbarrow\n\nglazed with rain\nwater')).toEqual(['verse', 'verse', 'verse']);
  });

  test('says recipe amounts, temperatures and step numbers naturally', () => {
    expect(said('1. Heat the oven to 180°C.')).toEqual(['1. Heat the oven to 180 degrees Celsius.']);
    expect(said('Add 1/2 cup and 1 ½ spoons.')).toEqual(['Add half a cup and 1 and a half spoons.']);
    expect(said('It is open 24/7 since 3/4/2020.')).toEqual(['It is open 24/7 since 3/4/2020.']);
  });

  test('says large sums whole and leaves note numbers out', () => {
    expect(said('Repairs cost £3.2 million.[1] See Eq. 3 and x².')).toEqual(['Repairs cost 3.2 million pounds.', 'See Equation 3 and x squared.']);
  });

  test('sets out a play in an e-book', () => {
    const play = ['[Enter ROMEO]', 'ROMEO. It is the east.', 'JULIET. Romeo!', 'ROMEO. My dear?', 'JULIET. At what hour?'].map((l) => `<p>${l}</p>`).join('');
    expect(blocksFromHtml(play).map((b) => b.type)).toEqual(['direction', ...Array(4).fill(['speaker', 'paragraph']).flat()]);
  });

  test('reads a table row by row', () => {
    expect(blocksFromHtml('<table><tr><th>Year</th><th>Income</th></tr><tr><td>1</td><td>$1,000</td></tr></table>').map((b) => b.text)).toEqual(['Year, Income.', '1, $1,000.']);
  });
});
