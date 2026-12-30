import { expect, test } from '@playwright/test';
import { docxFile, epubFile, file, pdfFile, spokenText, storyPdf, useTestVoice } from './fixtures.js';

const problems = new WeakMap();
const allowed = new WeakSet(); // tests that ask for a download on purpose

test.beforeEach(({ page }) => {
  const seen = [];
  problems.set(page, seen);
  page.on('pageerror', (error) => seen.push(error.message));
  page.on('request', (request) => {
    if (!/^(?:http:\/\/localhost|data:|blob:)/.test(request.url()) && !allowed.has(page)) seen.push(`outside request: ${request.url()}`);
  });
});
test.afterEach(({ page }) => expect(problems.get(page)).toEqual([]));

async function open(page, upload, options) {
  await useTestVoice(page, options);
  await page.goto('/');
  await page.setInputFiles('#file', upload);
  await expect(page.locator('#page')).toBeVisible();
}

async function keepLibrary(page) {
  await page.goto('/');
  await page.getByLabel('Keep my library on this device').check();
  await expect(page.locator('#keep')).toBeEnabled();
}

const stored = (page) => page.evaluate(async () => ({
  local: Object.keys(localStorage), session: Object.keys(sessionStorage), cookies: document.cookie,
  databases: (await indexedDB.databases()).map((d) => d.name), caches: await caches.keys(),
}));
const NOTHING = { local: [], session: [], cookies: '', databases: [], caches: [] };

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

test('has the decoders some PDF pictures need', async ({ request }) => {
  for (const name of ['jbig2', 'openjpeg', 'qcms_bg']) expect((await request.get(`/pdf/${name}.wasm`)).ok()).toBe(true);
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
  await keepLibrary(page);
  await open(page, epubFile());
  await page.locator('#voice').selectOption('ben');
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

// The storyteller voice: the real code, with a tiny stand-in for the big model.

async function serveVoice(page) {
  allowed.add(page);
  const requests = [];
  await page.route('https://huggingface.co/**', (route) => {
    requests.push(route.request().url());
    const headers = { 'access-control-allow-origin': '*' };
    if (route.request().url().endsWith('.onnx')) return route.fulfill({ path: 'tests/app/voice/tiny-voice.onnx', headers });
    return route.fulfill({ body: Buffer.alloc(510 * 256 * 4), headers });
  });
  await page.addInitScript(() => {
    window.played = [];
    const { start } = AudioBufferSourceNode.prototype;
    AudioBufferSourceNode.prototype.start = function play(...args) {
      window.played.push(this.buffer.duration);
      return start.apply(this, args);
    };
  });
  return requests;
}

const say = 'Ann ran. Bob sat.\n\nCat hid.';

test('with the library kept, the storyteller voice downloads once and reads to the end', async ({ page }) => {
  const requests = await serveVoice(page);
  await keepLibrary(page);
  await open(page, file('Three.txt', say));
  expect(requests).toEqual([]);
  await page.getByRole('button', { name: 'Get the voice' }).click();
  await expect(page.locator('#notice')).toBeHidden();
  await expect(page.locator('#voice')).toHaveValue('story:af_bella');
  await play(page);
  await expect.poll(() => page.evaluate(() => window.played.length)).toBe(3);
  await finished(page);
  expect(await spokenText(page)).toEqual([]);
  expect((await page.evaluate(() => window.played)).every((seconds) => seconds > 0.1)).toBe(true);

  const before = requests.length;
  await page.reload();
  await page.getByRole('button', { name: 'Three', exact: true }).click();
  await play(page);
  await expect.poll(() => page.evaluate(() => window.played.length)).toBe(3);
  expect(requests).toHaveLength(before);
  await expect(page.locator('#offer')).toBeHidden();
});

test('the browser voice reads while the storyteller downloads', async ({ page }) => {
  await serveVoice(page);
  let release;
  const held = new Promise((resolve) => { release = resolve; });
  await page.route('**/*.onnx', async (route) => { await held; await route.fallback(); });
  await open(page, file('Long.txt', 'One two three. '.repeat(60)), { pace: 60 });
  await page.getByRole('button', { name: 'Get the voice' }).click();
  await play(page);
  await expect.poll(() => spokenText(page).then((s) => s.length)).toBeGreaterThan(2);
  release();
  await expect.poll(() => page.evaluate(() => window.played.length)).toBeGreaterThan(1);
});

test('a failed voice download is explained and reading still works', async ({ page }) => {
  allowed.add(page);
  await page.route('https://huggingface.co/**', (route) => route.abort());
  await open(page, file('Three.txt', say));
  await page.getByRole('button', { name: 'Get the voice' }).click();
  await expect(page.getByRole('alert')).toContainText('could not be downloaded');
  await play(page);
  await finished(page);
  expect(await spokenText(page)).toHaveLength(3);
});

test('text in another script goes to a browser voice', async ({ page }) => {
  await serveVoice(page);
  await open(page, file('Mixed.txt', 'Hello there.\n\nसूरज निकला।'));
  await page.getByRole('button', { name: 'Get the voice' }).click();
  await expect(page.locator('#notice')).toBeHidden();
  await play(page);
  await expect(page.getByRole('alert')).toContainText('no voice for this language');
  expect(await page.evaluate(() => window.played.length)).toBe(1);
});

// The library

test('books are kept when asked, with the place reached, and can be removed', async ({ page }) => {
  await keepLibrary(page);
  await open(page, epubFile(), { pace: 5000 });
  await page.getByRole('button', { name: 'Next page' }).click();
  await page.locator('[data-unit="1"]').first().click();
  await expect.poll(() => page.evaluate(() => new Promise((done) => {
    indexedDB.open('book-reader').onsuccess = ({ target: { result: db } }) => {
      db.transaction('books').objectStore('books').getAll().onsuccess = ({ target }) => { db.close(); done(target.result[0].index); };
    };
  }))).toBe(1);
  await page.reload();
  await expect(page.locator('#shelf')).toContainText('Page 2 of 2');
  await page.getByRole('button', { name: 'Two Tales', exact: true }).click();
  await expect(page.locator('#number')).toHaveValue('2');
  await expect(page.locator('.lit')).toHaveCount(1);
  await page.getByRole('button', { name: 'Library' }).click();
  await page.getByRole('button', { name: 'Remove Two Tales' }).click();
  await expect(page.locator('#shelf')).not.toContainText('Two Tales');
  await page.reload();
  await expect(page.locator('#shelf')).toContainText('The Nature of Code');
  await expect(page.locator('#shelf')).not.toContainText('Two Tales');
});

test('an included book is fetched when opened, credited and then kept', async ({ page }) => {
  allowed.add(page);
  const pdf = await storyPdf();
  let fetched = 0;
  await page.route('https://raw.githubusercontent.com/**', (route) => {
    fetched += 1;
    return route.fulfill({ body: pdf.buffer, headers: { 'access-control-allow-origin': '*' } });
  });
  await useTestVoice(page);
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'CC BY-NC 3.0' })).toHaveAttribute('href', /creativecommons\.org\/licenses\/by-nc\/3\.0/);
  await expect(page.locator('#shelf')).toContainText('Aston Zhang');
  expect(fetched).toBe(0);
  await page.getByRole('button', { name: 'The Nature of Code' }).click();
  await expect(page.locator('#count')).toHaveText('of 3');
  await page.getByRole('button', { name: 'Library' }).click();
  await expect(page.locator('#shelf li')).toHaveCount(2);
  await expect(page.locator('#shelf')).toContainText('Daniel Shiffman');
  await page.locator('.cover').first().click();
  await expect(page.locator('#count')).toHaveText('of 3');
  expect(fetched).toBe(1);
});

test('nothing is stored on the device unless asked', async ({ page }) => {
  await serveVoice(page);
  await open(page, epubFile());
  await page.getByRole('button', { name: 'Get the voice' }).click();
  await expect(page.locator('#notice')).toBeHidden();
  await page.getByRole('button', { name: 'Larger' }).click();
  await play(page);
  await finished(page);
  expect(await stored(page)).toEqual(NOTHING);
  await expect(page).toHaveTitle('Book Reader'); // tab names end up in the history
  // The shelf still works during the visit.
  await page.getByRole('button', { name: 'Library' }).click();
  await expect(page.locator('#shelf')).toContainText('Page 2 of 2');
  await page.getByRole('button', { name: 'Two Tales', exact: true }).click();
  await expect(page.locator('#number')).toHaveValue('2');
  await page.reload();
  await expect(page.locator('#shelf')).not.toContainText('Two Tales');
});

test('turning keeping off clears the device at once', async ({ page }) => {
  await serveVoice(page);
  await keepLibrary(page);
  await open(page, epubFile());
  await page.getByRole('button', { name: 'Get the voice' }).click();
  await expect(page.locator('#notice')).toBeHidden();
  expect(await stored(page)).not.toEqual(NOTHING);
  await page.reload();
  await page.getByLabel('Keep my library on this device').uncheck();
  await expect(page.locator('#keep')).toBeEnabled();
  expect(await stored(page)).toEqual(NOTHING);
  await page.getByRole('button', { name: 'Two Tales', exact: true }).click();
  await expect(page.locator('#count')).toHaveText('of 2');
  await page.reload();
  await expect(page.locator('#shelf')).not.toContainText('Two Tales');
});

test('voices are alphabetical, and a chosen one stays until it is changed', async ({ page }) => {
  await serveVoice(page);
  await keepLibrary(page);
  await open(page, epubFile());
  const names = await page.locator('#voice optgroup[label="Storyteller"] option').allTextContents();
  expect(names).toEqual([...names].sort());
  await page.getByRole('button', { name: 'Get the voice' }).click();
  await expect(page.locator('#notice')).toBeHidden();
  await expect(page.locator('#voice')).toHaveValue('story:af_bella');
  await page.locator('#voice').selectOption('story:bm_george');
  await page.locator('#rate').selectOption('1.15');
  await page.getByRole('button', { name: 'Library' }).click();
  await page.setInputFiles('#file', file('Three.txt', say));
  await expect(page.getByRole('heading', { level: 1, name: 'Three' })).toBeVisible();
  await expect(page.locator('#voice')).toHaveValue('story:bm_george');
  await page.reload();
  await page.getByRole('button', { name: 'Three', exact: true }).click();
  await expect(page.locator('#voice')).toHaveValue('story:bm_george');
  await expect(page.locator('#rate')).toHaveValue('1.15');
});
