import { expect, test } from '@playwright/test';
import { docxFile, epubFile, file, pdfFile, spokenText, storyPdf, useTestVoice } from './fixtures.js';

const problems = new WeakMap();

test.beforeEach(({ page }) => {
  const seen = [];
  problems.set(page, seen);
  page.on('pageerror', (error) => seen.push(error.message));
  page.on('request', (request) => {
    if (!/^(?:http:\/\/localhost|data:|blob:)/.test(request.url())) seen.push(`outside request: ${request.url()}`);
  });
});
test.afterEach(({ page }) => expect(problems.get(page)).toEqual([]));

async function open(page, upload, options) {
  await useTestVoice(page, options);
  await page.goto('/');
  await page.setInputFiles('#file', upload);
  await expect(page.locator('#page')).toBeVisible();
}

const play = (page) => page.getByRole('button', { name: 'Read aloud' }).click();
const finished = (page) => expect(page.getByRole('button', { name: 'Read aloud' })).toBeVisible({ timeout: 15_000 });

for (const voicesReady of [true, false]) {
  test(`reads a PDF to the end when voices arrive ${voicesReady ? 'at once' : 'late'}`, async ({ page }) => {
    await open(page, await storyPdf(), { voicesReady });
    await play(page);
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
    await finished(page);
    // No running header, no page numbers, and the blank page is passed over.
    expect(await spokenText(page)).toEqual([
      'Chapter 1',
      'Doctor Smith opened the door.',
      'The hall was dark, and somewhere above him a clock was ticking.',
      '“Who is there?” he asked.',
      'Nobody answered.',
    ]);
    await expect(page.locator('#number')).toHaveValue('3');
  });
}

test('lights the sentence being read, over its words', async ({ page }) => {
  await open(page, await storyPdf(), { pace: 5000 });
  await page.locator('[data-unit="2"]').first().click();
  expect(await spokenText(page)).toEqual(['The hall was dark, and somewhere above him a clock was ticking.']);
  const lit = page.locator('.lit');
  await expect(lit).toHaveCount(2); // the sentence covers two lines
  const paper = await page.locator('#page').boundingBox();
  const box = await lit.nth(1).boundingBox();
  const scale = paper.width / 612;
  expect(Math.abs(box.x - paper.x - 72 * scale)).toBeLessThan(3);
  expect(Math.abs(box.y + box.height - paper.y - (792 - 634) * scale)).toBeLessThan(8 * scale);
});

test('reads two columns one after the other', async ({ page }) => {
  const column = (x, name) => Array.from({ length: 8 }, (_, i) => ({ x, y: 640 - i * 16, text: `The ${name} column has line number ${i + 1} here${i === 7 ? '.' : ''}` }));
  await open(page, await pdfFile([[{ text: 'A title that crosses the middle of the page', x: 120, y: 700, size: 18 }, ...column(60, 'left'), ...column(330, 'right')]]));
  await play(page);
  await finished(page);
  const said = await spokenText(page);
  expect(said).toHaveLength(3);
  expect(said[1]).not.toContain('right');
  expect(said[2]).not.toContain('left');
});

const others = {
  EPUB: [epubFile, 'Two Tales', ['The Fox', 'A fox saw some ripe grapes.', 'The Hare', 'A hare laughed at a tortoise.']],
  Word: [docxFile, 'letter', ['A letter home', 'Dear Asha, the café is open.']],
  text: [() => file('note.txt', 'One line of text\nthat wraps.\n\nसूरज निकला। Then day came.'), 'note', ['One line of text that wraps.', 'सूरज निकला।', 'Then day came.']],
  Markdown: [() => file('list.md', '# Shopping\n\n- **Milk**\n- Bread'), 'list', ['Shopping', 'Milk', 'Bread']],
  'web page': [() => file('saved.html', '<title>News</title><nav>Menu</nav><h1>Rain today</h1><p>Take a coat.</p><script>window.hacked = 1</script><img src=x onerror="window.hacked = 1">'), 'News', ['Rain today', 'Take a coat.']],
};

for (const [type, [make, title, words]] of Object.entries(others)) {
  test(`opens and reads a ${type} file`, async ({ page }) => {
    await open(page, make());
    await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
    await play(page);
    await finished(page);
    expect(await spokenText(page)).toEqual(words);
    expect(await page.evaluate(() => window.hacked)).toBeUndefined();
  });
}

test('turning the page while reading carries on from the new page', async ({ page }) => {
  await open(page, epubFile(), { pace: 400 });
  await play(page);
  await page.getByRole('button', { name: 'Next page' }).click();
  await finished(page);
  const said = await spokenText(page);
  expect(said.slice(-2)).toEqual(['The Hare', 'A hare laughed at a tortoise.']);
  expect(said).not.toContain('A fox saw some ripe grapes.');
});

test('pausing stops, and playing again repeats the same sentence', async ({ page }) => {
  await open(page, epubFile(), { pace: 300 });
  await play(page);
  await page.getByRole('button', { name: 'Pause' }).click();
  await page.waitForTimeout(500);
  expect(await spokenText(page)).toEqual(['The Fox']);
  await play(page);
  expect(await spokenText(page)).toEqual(['The Fox', 'The Fox']);
});

test('voice, speed and size are kept after a reload', async ({ page }) => {
  await open(page, epubFile());
  await page.getByLabel('Voice').selectOption('ben');
  await page.getByLabel('Speed').selectOption('1.3');
  await page.getByRole('button', { name: 'Larger' }).click();
  await page.reload();
  await page.setInputFiles('#file', epubFile());
  await expect(page.locator('#page')).toHaveAttribute('style', /1\.15em/);
  await play(page);
  expect((await page.evaluate(() => window.spoken))[0]).toMatchObject({ voice: 'Ben', rate: 1.3 });
});

test('a voice failure stops with a message instead of racing through the book', async ({ page }) => {
  await open(page, epubFile(), { error: 'synthesis-failed' });
  await play(page);
  await expect(page.getByRole('alert')).toContainText('The voice stopped');
  expect(await spokenText(page)).toHaveLength(1);
});

test('explains files it cannot open and keeps the current one', async ({ page }) => {
  await open(page, epubFile());
  for (const [upload, words] of [
    [file('song.mp3', 'x'), 'not supported yet'],
    [file('old.doc', 'x'), 'older Word file'],
    [file('empty.txt', ''), 'empty'],
    [file('broken.pdf', '%PDF-1.4 nonsense'), 'could not be opened'],
    [file('broken.epub', 'nonsense'), 'could not be opened'],
    [file('broken.docx', 'nonsense'), 'could not be opened'],
  ]) {
    await page.setInputFiles('#file', upload);
    await expect(page.getByRole('alert')).toContainText(words);
  }
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Two Tales');
});

test('says so when a PDF has no text to read', async ({ page }) => {
  await open(page, await pdfFile([[], []]));
  await expect(page.getByRole('alert')).toContainText('no readable text');
});

test('fits a phone screen', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await open(page, file('Poem.txt', 'One line here.'));
  const { wide, inside } = await page.evaluate(() => ({
    wide: document.documentElement.scrollWidth,
    inside: [...document.querySelectorAll('button, select, input:not([type=file])')]
      .filter((el) => el.offsetParent).every((el) => el.getBoundingClientRect().right <= innerWidth && el.getBoundingClientRect().left >= 0),
  }));
  expect(wide).toBeLessThanOrEqual(360);
  expect(inside).toBe(true);
});
