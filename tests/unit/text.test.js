import { layoutPage } from '../../src/docs/pdf-layout.js';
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
    pdfLine('He handed Mike and me the treats and sat down at the table', 77, 418),
    pdfLine('without a word.', 77, 400),
    pdfLine('“How is it going, boys?”', 99, 382),
    pdfLine('“Okay,” Mike said.', 99, 364),
    pdfLine('“Learn anything yet?” rich dad asked.', 99, 346),
    pdfLine('We looked at each other and thought about it for a while', 77, 328),
  ]).map(([type]) => type)).not.toContain('verse');
});

test('a slightly larger line standing apart is a heading', () => {
  expect(layout([
    pdfLine('The first part ends with this line of ordinary text here.', 77, 400),
    pdfLine('Avoiding the Biggest Trap', 77, 355, 17.4),
    pdfLine('You had better start thinking about it now, before a three-', 77, 331),
    pdfLine('week holiday makes you for-', 77, 313),
    pdfLine('get what you learned.', 77, 295),
  ])).toEqual([
    ['paragraph', 'The first part ends with this line of ordinary text here.'],
    ['heading', 'Avoiding the Biggest Trap'],
    ['paragraph', 'You had better start thinking about it now, before a three-week holiday makes you forget what you learned.'],
  ]);
});
