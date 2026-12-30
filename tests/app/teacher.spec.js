// The teacher: the real app, the real DocIntel and the real model runner, with a
// tiny stand-in for the two models. It writes nonsense, so these check what it
// was given and what the reader sees, not how good the answers are.

import { expect, test } from '@playwright/test';
import { file, useTestVoice } from './fixtures.js';

test.setTimeout(60_000);

const more = ' The days went by slowly, one much like another, and the sea kept its own time below the windows.'.repeat(4);
const BOOK = [
  '# The lighthouse',
  'Mara kept the lighthouse alone after her brother left for the mainland, and she wrote to him every week about the ships, the gulls and the long grey winter evenings by the stove.' + more,
  '# The storm',
  'When the great storm came, the lamp went out, so Mara burned her own furniture on the gallery to warn the ships away from the rocks until the morning came at last.' + more,
  '# The letter',
  'In spring a letter arrived from the harbour master, thanking her for saving forty sailors, and asking whether she would like a new table and two new chairs in return.' + more,
].join('\n\n');

async function start(page, { fail = false } = {}) {
  await useTestVoice(page);
  await page.route('https://huggingface.co/**', (route) => (fail ? route.abort()
    : route.fulfill({ path: 'tests/app/teacher/tiny-model.gguf', headers: { 'access-control-allow-origin': '*' } })));
  await page.goto('/');
  await page.setInputFiles('#file', file('Mara.md', BOOK));
  await page.getByRole('button', { name: 'Ask the teacher' }).click();
}
async function ready(page) {
  await start(page);
  await page.getByRole('button', { name: 'Get the teacher' }).click();
  await expect(page.getByLabel('Your question about this book')).toBeFocused({ timeout: 30_000 });
}
async function ask(page, question) {
  await page.getByLabel('Your question about this book').fill(question);
  await page.getByRole('button', { name: 'Ask', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Ask', exact: true })).toBeVisible({ timeout: 40_000 });
}

test('finds the right page, quotes it and turns to it', async ({ page }) => {
  await ready(page);
  await ask(page, 'What furniture did Mara burn in the storm?');
  const first = page.locator('.quotes li').first();
  await expect(first).toContainText('Mara burned her own furniture');
  await first.getByRole('button', { name: 'Page 2' }).click();
  await expect(page.locator('#number')).toHaveValue('2');
  await expect(page.locator('#page .lit')).toContainText('burned her own furniture');
});

test('explains the open page, can be stopped, and pauses the reading', async ({ page }) => {
  await ready(page);
  await page.getByRole('button', { name: 'Read aloud' }).click();
  await page.getByRole('button', { name: 'Explain this page' }).click();
  await expect(page.getByRole('button', { name: 'Read aloud' })).toBeVisible();
  await expect(page.locator('.asked')).toHaveText(/^Explain page \d$/);
  await page.getByRole('button', { name: 'Stop' }).click();
  await expect(page.getByRole('button', { name: 'Ask', exact: true })).toBeVisible();
});

test('nothing about the teacher is stored', async ({ page }) => {
  await ready(page);
  await ask(page, 'What furniture did Mara burn in the storm?');
  expect(await page.evaluate(async () => {
    const files = [];
    for await (const name of (await navigator.storage.getDirectory()).keys()) files.push(name);
    return [...Object.keys(localStorage), ...await caches.keys(), ...(await indexedDB.databases()).map((d) => d.name), ...files];
  })).toEqual([]);
});

test('a failed download is explained and can be tried again', async ({ page }) => {
  await start(page, { fail: true });
  await page.getByRole('button', { name: 'Get the teacher' }).click();
  await expect(page.locator('#teacher-status')).toContainText('could not be started');
  await expect(page.getByRole('button', { name: 'Get the teacher' })).toBeEnabled();
});

test('fits a phone screen', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await ready(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  await expect(page.getByRole('button', { name: 'Ask', exact: true })).toBeInViewport();
});
